// config/db.js — Pool de conexões MySQL com suporte a DATABASE_URL (Railway)
'use strict';

require('dotenv').config();
const mysql = require('mysql2/promise');

// ──────────────────────────────────────────────────────────
//  Validação de variáveis obrigatórias
// ──────────────────────────────────────────────────────────
function validarVariaveis() {
  const erros = [];

  const temUrl = !!process.env.DATABASE_URL;
  const temIndividuais =
    process.env.DB_HOST && process.env.DB_USER && process.env.DB_NAME;

  if (!temUrl && !temIndividuais) {
    erros.push(
      'Configure DATABASE_URL  OU  as variáveis DB_HOST, DB_USER, DB_NAME no painel do Railway.'
    );
  }

  if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) {
    console.warn(
      '⚠️   SESSION_SECRET não definida ou muito curta. ' +
      'Defina uma string longa e aleatória no Railway.'
    );
  }

  if (erros.length) {
    erros.forEach(e => console.error('❌  ' + e));
    // Não derruba o processo; o proxy vai recusar queries
  }
}

// ──────────────────────────────────────────────────────────
//  Monta configuração a partir de DATABASE_URL ou variáveis individuais
// ──────────────────────────────────────────────────────────
function montarConfig() {
  // Railway injeta DATABASE_URL automaticamente ao provisionar MySQL
  if (process.env.DATABASE_URL) {
    const url = new URL(process.env.DATABASE_URL);
    return {
      host:     url.hostname,
      port:     Number(url.port) || 3306,
      user:     url.username,
      password: url.password,
      database: url.pathname.replace(/^\//, ''),
      ssl:      process.env.NODE_ENV === 'production'
                  ? { rejectUnauthorized: false }   // Railway usa certificados self-signed
                  : false,
    };
  }

  // Variáveis individuais (desenvolvimento local ou Railway manual)
  return {
    host:     process.env.DB_HOST     || 'localhost',
    port:     Number(process.env.DB_PORT) || 3306,
    user:     process.env.DB_USER     || 'root',
    password: process.env.DB_PASSWORD || process.env.DB_PASS || '',
    database: process.env.DB_NAME     || 'floria',
    ssl:      process.env.DB_SSL === 'true'
                ? { rejectUnauthorized: false }
                : false,
  };
}

// ──────────────────────────────────────────────────────────
//  Configuração do pool
// ──────────────────────────────────────────────────────────
function criarPoolConfig() {
  const base = montarConfig();
  return {
    ...base,
    charset:            'utf8mb4',
    connectionLimit:    Number(process.env.DB_POOL_LIMIT)      || 10,
    queueLimit:         Number(process.env.DB_POOL_QUEUE)      || 0,
    waitForConnections: true,
    enableKeepAlive:       true,
    keepAliveInitialDelay: 30_000,
    connectTimeout: Number(process.env.DB_CONNECT_TIMEOUT) || 10_000,
    dateStrings:       false,
    supportBigNumbers: true,
    bigNumberStrings:  false,
  };
}

// ──────────────────────────────────────────────────────────
//  Instância do pool (singleton) + reconexão automática
// ──────────────────────────────────────────────────────────
let pool = null;
let tentativas = 0;
const MAX_TENTATIVAS  = 5;
const DELAY_INICIAL   = 2_000;  // ms

async function inicializar() {
  validarVariaveis();

  const config = criarPoolConfig();

  while (tentativas < MAX_TENTATIVAS) {
    try {
      pool = mysql.createPool(config);

      const conn = await pool.getConnection();
      const destino = process.env.DATABASE_URL
        ? `DATABASE_URL → ${config.host}:${config.port}/${config.database}`
        : `${config.database}@${config.host}:${config.port}`;

      console.log(`✅  Banco conectado — ${destino}`);
      console.log(`    Pool: ${config.connectionLimit} conexões máx., SSL: ${!!config.ssl}`);
      conn.release();

      // Monitora erros do pool após conexão bem-sucedida
      pool.on('error', (err) => {
        console.error('⚠️   Erro no pool MySQL:', err.message);
        if (err.code === 'PROTOCOL_CONNECTION_LOST' ||
            err.code === 'ECONNRESET' ||
            err.code === 'ETIMEDOUT') {
          console.warn('     Tentando reconectar ao banco...');
          pool = null;
          tentativas = 0;
          setTimeout(inicializar, DELAY_INICIAL);
        }
      });

      return; // sucesso

    } catch (err) {
      tentativas++;
      pool = null;
      const delay = DELAY_INICIAL * tentativas;
      console.warn(
        `\n⚠️   Banco indisponível (tentativa ${tentativas}/${MAX_TENTATIVAS}): ${err.message}`
      );

      if (tentativas < MAX_TENTATIVAS) {
        console.warn(`     Retentando em ${delay / 1000}s...`);
        await new Promise(r => setTimeout(r, delay));
      } else {
        console.error(
          '❌  Não foi possível conectar ao banco após várias tentativas.\n' +
          '     Verifique DATABASE_URL ou as variáveis DB_* no Railway.\n' +
          '     O servidor vai funcionar sem banco até a próxima reconexão.\n'
        );
      }
    }
  }
}

inicializar();

// ──────────────────────────────────────────────────────────
//  Proxy: encaminha chamadas ao pool; rejeita se não conectado
// ──────────────────────────────────────────────────────────
const semBanco = (..._args) =>
  Promise.reject(
    new Error(
      'Banco de dados não conectado. ' +
      'Verifique DATABASE_URL ou as variáveis DB_* no Railway e reinicie o serviço.'
    )
  );

const poolProxy = new Proxy({}, {
  get(_, prop) {
    if (!pool) return semBanco;
    const val = pool[prop];
    return typeof val === 'function' ? val.bind(pool) : val;
  },
});

module.exports = poolProxy;
