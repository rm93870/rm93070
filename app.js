/* ============================================================
 *  FLORIA — app.js
 *  Configurado para Railway: suporta DATABASE_URL, PORT dinâmica,
 *  sessão MySQL, helmet, CSRF, rate-limit, multer, bcrypt
 * ============================================================ */
require('dotenv').config();
const express = require('express');
const path    = require('path');
const fs      = require('fs');
const app     = express();

// PORT: Railway injeta automaticamente; fallback 3000 para dev local
const port = process.env.PORT || 3000;

/* Dependências de segurança e sessão */
const session    = require('express-session');
const MySQLStore = require('express-mysql-session')(session);
const helmet     = require('helmet');
const csrf       = require('csurf');
const rateLimit  = require('express-rate-limit');
const multer     = require('multer');
const bcrypt     = require('bcrypt');

// Pool de conexões (lê DATABASE_URL ou DB_* automaticamente)
const db = require('./config/db');

/* ────────────────────────────────────────────────────────────
 * Diretório de uploads
 * ──────────────────────────────────────────────────────────── */
const uploadDir = path.join(
  __dirname,
  process.env.UPLOAD_DIR || 'app/public/uploads/perfil'
);
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

/* ────────────────────────────────────────────────────────────
 * Helmet — cabeçalhos HTTP de segurança
 * ──────────────────────────────────────────────────────────── */
app.use(helmet({
  contentSecurityPolicy: false,
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc:  ["'self'", "'unsafe-inline'", "https://kit.fontawesome.com"],
      styleSrc:   ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com",
                   "https://use.fontawesome.com"],
      fontSrc:    ["'self'", "data:", "https://fonts.gstatic.com",
                   "https://use.fontawesome.com", "https://ka-f.fontawesome.com"],
      imgSrc:     ["'self'", "data:", "blob:"],
      connectSrc: ["'self'", "https://ka-f.fontawesome.com"],
    },
  },
}));

/* ────────────────────────────────────────────────────────────
 * Trust proxy — necessário no Railway (roda atrás de proxy)
 * Habilita req.ip correto e cookies secure em HTTPS
 * ──────────────────────────────────────────────────────────── */
app.set('trust proxy', 1);

/* ────────────────────────────────────────────────────────────
 * Configuração da store de sessão MySQL
 * Suporta DATABASE_URL (Railway) ou variáveis individuais
 * ──────────────────────────────────────────────────────────── */
function montarConfigSessao() {
  if (process.env.DATABASE_URL) {
    const url = new URL(process.env.DATABASE_URL);
    return {
      host:     url.hostname,
      port:     Number(url.port) || 3306,
      user:     url.username,
      password: url.password,
      database: url.pathname.replace(/^\//, ''),
    };
  }
  return {
    host:     process.env.DB_HOST     || 'localhost',
    port:     Number(process.env.DB_PORT) || 3306,
    user:     process.env.DB_USER     || 'root',
    password: process.env.DB_PASSWORD || process.env.DB_PASS || '',
    database: process.env.DB_NAME     || 'floria',
  };
}

const sessionStore = new MySQLStore({
  ...montarConfigSessao(),
  createDatabaseTable: true,
  schema: {
    tableName:   'sessions',
    columnNames: { session_id: 'session_id', expires: 'expires', data: 'data' },
  },
  // Mantém sessões limpas automaticamente
  clearExpired:        true,
  checkExpirationInterval: 15 * 60 * 1000, // limpa a cada 15 min
  expiration: parseInt(process.env.SESSION_MAX_AGE_DIAS || '7', 10) * 24 * 60 * 60 * 1000,
});

sessionStore.on('error', (err) => {
  console.error('⚠️   Erro na store de sessão:', err.message);
});

const SETE_DIAS = parseInt(process.env.SESSION_MAX_AGE_DIAS || '7', 10) * 24 * 60 * 60 * 1000;
const isProducao = process.env.NODE_ENV === 'production';

if (!process.env.SESSION_SECRET) {
  console.warn('⚠️   SESSION_SECRET não definida! Defina no Railway → Variables.');
}

app.use(session({
  secret:            process.env.SESSION_SECRET || 'floria-dev-secret-TROQUE-em-producao',
  resave:            false,
  saveUninitialized: false,
  store:             sessionStore,
  name:              'floria.sid',
  rolling:           true,
  cookie: {
    httpOnly: true,
    secure:   isProducao,    // HTTPS obrigatório em produção (Railway)
    sameSite: 'strict',
    maxAge:   SETE_DIAS,
  },
}));

/* ────────────────────────────────────────────────────────────
 * Multer — upload de foto de perfil
 * ──────────────────────────────────────────────────────────── */
const TIPOS_PERMITIDOS = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES        = parseInt(process.env.UPLOAD_MAX_MB || '2', 10) * 1024 * 1024;

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename:    (req, file, cb) => {
    const ext  = path.extname(file.originalname).toLowerCase();
    const nome = `user_${req.session?.usuario?.id || 'tmp'}_${Date.now()}${ext}`;
    cb(null, nome);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_BYTES },
  fileFilter: (_req, file, cb) => {
    if (TIPOS_PERMITIDOS.includes(file.mimetype)) return cb(null, true);
    cb(new Error('Tipo de arquivo não permitido. Use JPEG, PNG ou WebP.'));
  },
});
app.locals.upload = upload;

/* ────────────────────────────────────────────────────────────
 * Middlewares de parsing
 * ──────────────────────────────────────────────────────────── */
app.use(express.static('app/public'));
app.set('view engine', 'ejs');
app.set('views', './app/views');
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

/* ────────────────────────────────────────────────────────────
 * CSRF — protege POST/PUT/DELETE
 * ──────────────────────────────────────────────────────────── */
const csrfProtection = csrf({ cookie: false });
app.use(csrfProtection);
app.use((req, res, next) => {
  res.locals.csrfToken = req.csrfToken();
  next();
});

/* ────────────────────────────────────────────────────────────
 * Rate limiting — /api/login
 * ──────────────────────────────────────────────────────────── */
const loginLimiter = rateLimit({
  windowMs: parseInt(process.env.LOGIN_JANELA_MINUTOS || '15', 10) * 60 * 1000,
  max:      parseInt(process.env.LOGIN_MAX_TENTATIVAS || '5', 10),
  standardHeaders: true,
  legacyHeaders:   false,
  message: { ok: false, message: 'Muitas tentativas. Tente novamente em 15 minutos.' },
  skipSuccessfulRequests: true,
});
app.use('/api/login', loginLimiter);

/* ────────────────────────────────────────────────────────────
 * Disponibiliza usuário logado para todas as views EJS
 * ──────────────────────────────────────────────────────────── */
app.use((req, res, next) => {
  res.locals.usuario = req.session?.usuario || null;
  next();
});

/* ────────────────────────────────────────────────────────────
 * Rotas
 * ──────────────────────────────────────────────────────────── */
const rotas = require('./app/routes/router');
app.use('/', rotas);

/* ────────────────────────────────────────────────────────────
 * 404
 * ──────────────────────────────────────────────────────────── */
app.use((req, res) => {
  res.status(404).render('pages/Home');
});

/* ────────────────────────────────────────────────────────────
 * Tratamento global de erros
 * ──────────────────────────────────────────────────────────── */
app.use((err, req, res, next) => {
  if (err.code === 'EBADCSRFTOKEN') {
    return res.status(403).json({
      ok: false,
      message: 'Token de segurança inválido. Recarregue a página.',
    });
  }
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({
      ok: false,
      message: `Arquivo muito grande. Máximo: ${process.env.UPLOAD_MAX_MB || 2} MB.`,
    });
  }
  console.error('[Erro]', err.message);
  if (req.xhr || req.headers.accept?.includes('application/json')) {
    return res.status(500).json({ ok: false, message: err.message });
  }
  res.status(500).render('pages/Home');
});

/* ────────────────────────────────────────────────────────────
 * Start — escuta em 0.0.0.0 para funcionar no Railway
 * ──────────────────────────────────────────────────────────── */
app.listen(port, '0.0.0.0', () => {
  console.log(`\n🌿  Floria rodando na porta ${port}`);
  console.log(`    Ambiente: ${process.env.NODE_ENV || 'development'}`);
  console.log(
    `    Banco: ${process.env.DATABASE_URL ? 'DATABASE_URL (Railway)' : 'variáveis DB_*'}\n`
  );
});
