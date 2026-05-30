/* ============================================================
 *  app/routes/router.js
 *  ADICIONADO: rotas de login, cadastro, logout, perfil protegido,
 *              troca de senha, upload de foto, painel admin
 * ============================================================ */
const express  = require('express');
const path     = require('path');
const fs       = require('fs');
const router   = express.Router();
const bcrypt   = require('bcrypt');

// Models
const Produto     = require('../models/Produto');
const Usuario     = require('../models/Usuario');
const Pedido      = require('../models/Pedido');
const Categoria   = require('../models/Categoria');
const Comentario  = require('../models/Comentario');

// Validadores
const {
  validarLogin,
  validarCadastro,
  validarProduto,
  validarParamId,
  validarStatusPedido,
  validarListagem,
  validarAlterarSenha,
  validarFinalizarPedido,
  validarComentario,
} = require('../validators');

/* ADICIONADO: Middlewares de autenticação */
const { exigeLogin, exigeAdmin, somenteLogado } = require('../middlewares/auth');

/* ═══════════════════════════════════════════════
   PÁGINAS PÚBLICAS
═══════════════════════════════════════════════ */
router.get('/', (req, res) => res.render('pages/Home'));

/* ── Página de resultados de busca ── */
router.get('/busca', async (req, res) => {
  const q = String(req.query.q || '').trim().slice(0, 100);
  try {
    const produtos = q ? await Produto.search(q, 40) : [];
    res.render('pages/busca', { q, produtos });
  } catch (err) {
    res.render('pages/busca', { q, produtos: [] });
  }
});
router.get('/pedidos', (req, res) => res.render('pages/Pedidos'));

/* ADICIONADO: /admin e /estoque protegidos por papel admin */
router.get('/admin',   exigeLogin, exigeAdmin, (req, res) => res.render('pages/index-adm'));
router.get('/estoque', exigeLogin, exigeAdmin, (req, res) => res.render('pages/estoque'));

router.get('/maisvendidos', (req, res) => res.render('pages/MaisVendidos'));
router.get('/sobre-nos',    (req, res) => res.render('pages/sobre-nos'));
router.get('/presentear',   (req, res) => res.render('pages/Presentear'));
router.get('/carrinho',     (req, res) => res.render('pages/Carrinho'));
router.get('/pagamento',    exigeLogin, (req, res) => res.render('pages/Pagamento'));
router.get('/detalhes',     (req, res) => res.render('pages/Detalhes'));
router.get('/detalhesv',    (req, res) => res.render('pages/DetalhesV'));

/* ADICIONADO: /login e /cadastro redirecionam para /perfil se já logado */
router.get('/login',    somenteLogado, (req, res) => res.render('pages/login2'));
router.get('/cadastro', somenteLogado, (req, res) => res.render('pages/cadastro'));
/* CORRIGIDO: /login2 redirecionado para /login — header.ejs apontava para /login2 que não existia */
router.get('/login2',   (req, res) => res.redirect(301, '/login'));

/* ADICIONADO: /perfil protegido por sessão */
router.get('/perfil', exigeLogin, async (req, res) => {
  try {
    const usuario = await Usuario.findById(req.session.usuario.id);
    if (!usuario) { req.session.destroy(); return res.redirect('/login'); }

    /* ADICIONADO: Admin vê lista de usuários */
    let usuarios = [];
    if (usuario.papel === 'admin') {
      usuarios = await Usuario.findAll();
    }
    res.render('pages/perfil', { usuario, usuarios });
  } catch (err) {
    console.error('[perfil]', err.message);
    res.status(500).render('pages/Home');
  }
});

/* ── Plantas ─── */
router.get('/plantas', async (req, res) => {
  try {
    const produtos = await Produto.findByCategoria('plantas');
    res.render('pages/plantas', { produtos });
  } catch (err) {
    res.render('pages/plantas', { produtos: [] });
  }
});

/* ── Vasos ─── */
router.get('/vasos', async (req, res) => {
  try {
    const produtos = await Produto.findByCategoria('vasos');
    res.render('pages/Vasos', { produtos });
  } catch (err) {
    res.render('pages/Vasos', { produtos: [] });
  }
});

/* ── Páginas de produto individuais — Plantas ─── */
const paginasProduto = [
  'orquidea', 'alecrim', 'babosa',     'cacto',      'costeladeadao',
  'espadadesaojorge',    'hortela',    'jasmim',     'lavanda',
  'manjericao',          'samambaia',  'singonio',   'zamioculca',
  'philodendron'
];
paginasProduto.forEach(slug => {
  router.get(`/${slug}`, (req, res) => res.render(`pages/${slug}`));
});

router.get('/Samambaia', (req, res) => res.render('pages/Samambaia'));

/* ── Páginas de produto individuais — Vasos ─── */
const paginasVaso = [
  'vaso-ceramica-rosa', 'vaso-cimento-rustico', 'vaso-suspenso-macrame',
  'vaso-vidro-transparente', 'vaso-concreto-geometrico', 'vaso-ceramica-azul',
  'vaso-barro-tradicional', 'vaso-barro-artesanal', 'vaso-esmaltado',
  'vaso-ceramica-decorado', 'vaso-geometrico', 'vaso-minimalista',
  'vaso-autoirrigavel-transparente'
];
paginasVaso.forEach(slug => {
  router.get(`/${slug}`, (req, res) => res.render(`pages/${slug}`));
});

/* ═══════════════════════════════════════════════
   API — BUSCA (dropdown em tempo real)
═══════════════════════════════════════════════ */
router.get('/api/busca', async (req, res) => {
  const q      = String(req.query.q || '').trim().slice(0, 100);
  const limite = Math.min(parseInt(req.query.limite) || 6, 12);
  if (!q || q.length < 2) {
    return res.json({ ok: true, data: [], total: 0 });
  }
  try {
    const data = await Produto.search(q, limite);
    res.json({ ok: true, data, total: data.length });
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
});

/* ═══════════════════════════════════════════════
   API — PRODUTOS
═══════════════════════════════════════════════ */

router.get('/api/produtos', validarListagem, async (req, res) => {
  try {
    const { categoria, limite = 50, pagina = 1 } = req.query;
    const offset = (pagina - 1) * limite;
    const produtos = categoria
      ? await Produto.findByCategoria(categoria, { limite: +limite, offset })
      : await Produto.findAll({ limite: +limite, offset });
    res.json({ ok: true, data: produtos });
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
});

router.get('/api/produtos/destaque', async (req, res) => {
  try {
    const produtos = await Produto.findDestaque(req.query.limite || 12);
    res.json({ ok: true, data: produtos });
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
});

router.get('/api/produtos/:id', validarParamId, async (req, res) => {
  try {
    const produto = await Produto.findById(req.params.id);
    if (!produto) return res.status(404).json({ ok: false, message: 'Produto não encontrado.' });
    res.json({ ok: true, data: produto });
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
});

/* ADICIONADO: rotas de produto requerem admin */
router.post('/api/produtos', exigeLogin, exigeAdmin, validarProduto, async (req, res) => {
  try {
    const slug = req.body.slug || req.body.nome.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    const id = await Produto.create({ ...req.body, slug });
    res.status(201).json({ ok: true, id });
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
});

router.put('/api/produtos/:id', exigeLogin, exigeAdmin, validarParamId, validarProduto, async (req, res) => {
  try {
    const rows = await Produto.update(req.params.id, req.body);
    if (!rows) return res.status(404).json({ ok: false, message: 'Produto não encontrado.' });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
});

router.delete('/api/produtos/:id', exigeLogin, exigeAdmin, validarParamId, async (req, res) => {
  try {
    await Produto.delete(req.params.id);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
});

/* ═══════════════════════════════════════════════
   ADICIONADO: AUTH — LOGIN / CADASTRO / LOGOUT
═══════════════════════════════════════════════ */

/* ADICIONADO: POST /api/login
 * - Busca usuário por email
 * - Compara senha com bcrypt
 * - Cria sessão com dados do usuário
 * - Atualiza ultimo_acesso
 * - Feedback específico: email não encontrado vs senha incorreta
 */
router.post('/api/login', validarLogin, async (req, res) => {
  try {
    const usuario = await Usuario.findByEmail(req.body.email);

    /* ADICIONADO: Feedback específico sem vazar se email existe
     * (mensagem diferente apenas para UX de TCC — em produção use
     *  mensagem genérica para não enumerar usuários) */
    if (!usuario) {
      return res.status(401).json({ ok: false, message: 'E-mail não encontrado.' });
    }

    const senhaCorreta = await bcrypt.compare(req.body.senha, usuario.senha_hash);
    if (!senhaCorreta) {
      return res.status(401).json({ ok: false, message: 'Senha incorreta.' });
    }

    /* ADICIONADO: Regenera sessão para evitar session fixation */
    req.session.regenerate(async (err) => {
      if (err) return res.status(500).json({ ok: false, message: 'Erro ao criar sessão.' });

      /* ADICIONADO: Armazena dados na sessão (sem senha_hash) */
      req.session.usuario = {
        id:          usuario.id,
        nome:        usuario.nome,
        email:       usuario.email,
        foto_perfil: usuario.foto_perfil,
        papel:       usuario.papel,
      };

      /* ADICIONADO: Atualiza ultimo_acesso */
      await Usuario.updateUltimoAcesso(usuario.id);

      res.json({ ok: true, message: 'Login realizado com sucesso!', redirect: '/perfil' });
    });

  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
});

/* ADICIONADO: POST /api/cadastro
 * - Valida email, senha forte
 * - Verifica duplicidade
 * - Hash bcrypt custo 12
 * - Cria sessão e redireciona para /perfil
 * - 1.º usuário vira admin (lógica no model)
 */
router.post('/api/cadastro', validarCadastro, async (req, res) => {
  try {
    const existe = await Usuario.findByEmail(req.body.email);
    if (existe) {
      return res.status(409).json({ ok: false, message: 'E-mail já cadastrado.' });
    }

    /* ADICIONADO: bcrypt com custo 12 conforme requisito */
    const senha_hash = await bcrypt.hash(req.body.senha, 12);

    const id = await Usuario.create({
      nome:        req.body.nome,
      email:       req.body.email,
      senha_hash,
      telefone:    req.body.telefone || null,
      foto_perfil: null,
    });

    /* ADICIONADO: Busca o usuário criado para obter o papel (admin ou cliente) */
    const novoUsuario = await Usuario.findById(id);

    req.session.regenerate((err) => {
      if (err) return res.status(500).json({ ok: false, message: 'Erro ao criar sessão.' });

      req.session.usuario = {
        id:          novoUsuario.id,
        nome:        novoUsuario.nome,
        email:       novoUsuario.email,
        foto_perfil: novoUsuario.foto_perfil,
        papel:       novoUsuario.papel,
      };

      res.status(201).json({
        ok: true,
        message: 'Cadastro realizado com sucesso!',
        redirect: '/perfil',
      });
    });

  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
});

/* ADICIONADO: POST /api/logout
 * - Destrói sessão no servidor
 * - Limpa cookie
 * - Redireciona para /
 */
router.post('/api/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) console.error('[logout] erro ao destruir sessão:', err.message);
    res.clearCookie('floria.sid');
    res.json({ ok: true, redirect: '/' });
  });
});

/* ADICIONADO: GET /api/logout (compatibilidade com links simples) */
router.get('/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('floria.sid');
    res.redirect('/');
  });
});

/* ═══════════════════════════════════════════════
   ADICIONADO: API — PERFIL (rotas protegidas)
═══════════════════════════════════════════════ */

/* ADICIONADO: GET /api/perfil — retorna dados do usuário logado */
router.get('/api/perfil', exigeLogin, async (req, res) => {
  try {
    const usuario = await Usuario.findById(req.session.usuario.id);
    if (!usuario) return res.status(404).json({ ok: false, message: 'Usuário não encontrado.' });
    res.json({ ok: true, data: usuario });
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
});

/* ADICIONADO: POST /api/perfil/foto — upload de foto de perfil
 * Valida tipo (jpeg/png/webp) e tamanho (máx 2 MB) via multer
 */
router.post('/api/perfil/foto', exigeLogin, (req, res, next) => {
  const upload = req.app.locals.upload;
  upload.single('foto')(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ ok: false, message: err.message });
    }
    if (!req.file) {
      return res.status(400).json({ ok: false, message: 'Nenhum arquivo enviado.' });
    }
    try {
      const userId   = req.session.usuario.id;
      const urlFoto  = `/uploads/perfil/${req.file.filename}`;

      /* ADICIONADO: Remove foto antiga se não for a padrão */
      const usuarioAtual = await Usuario.findById(userId);
      if (usuarioAtual?.foto_perfil && !usuarioAtual.foto_perfil.includes('default')) {
        const caminhoAntigo = path.join(__dirname, '../../app/public', usuarioAtual.foto_perfil);
        if (fs.existsSync(caminhoAntigo)) fs.unlinkSync(caminhoAntigo);
      }

      await Usuario.updateFoto(userId, urlFoto);

      /* ADICIONADO: Atualiza sessão com nova foto */
      req.session.usuario.foto_perfil = urlFoto;

      res.json({ ok: true, foto_perfil: urlFoto });
    } catch (e) {
      res.status(500).json({ ok: false, message: e.message });
    }
  });
});

/* ADICIONADO: POST /api/perfil/senha — altera senha
 * Exige senha atual, valida com bcrypt, nova senha ≠ atual
 */
router.post('/api/perfil/senha', exigeLogin, validarAlterarSenha, async (req, res) => {
  try {
    const { senha_atual, nova_senha } = req.body;

    /* Busca usuario com senha_hash para verificação */
    const usuario = await Usuario.findByEmail(req.session.usuario.email);
    if (!usuario) return res.status(404).json({ ok: false, message: 'Usuário não encontrado.' });

    /* ADICIONADO: Verifica senha atual */
    const senhaAtualCorreta = await bcrypt.compare(senha_atual, usuario.senha_hash);
    if (!senhaAtualCorreta) {
      return res.status(401).json({ ok: false, message: 'Senha atual incorreta.' });
    }

    /* ADICIONADO: Nova senha não pode ser igual à atual */
    const mesmaSenha = await bcrypt.compare(nova_senha, usuario.senha_hash);
    if (mesmaSenha) {
      return res.status(400).json({ ok: false, message: 'A nova senha não pode ser igual à atual.' });
    }

    /* ADICIONADO: Hash da nova senha com custo 12 */
    const novoHash = await bcrypt.hash(nova_senha, 12);
    await Usuario.updateSenha(usuario.id, novoHash);

    res.json({ ok: true, message: 'Senha alterada com sucesso!' });
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
});

/* ═══════════════════════════════════════════════
   API — USUÁRIOS (admin protegido)
═══════════════════════════════════════════════ */

/* ADICIONADO: Protegido por sessão + papel admin */
router.get('/api/usuarios', exigeLogin, exigeAdmin, async (req, res) => {
  try {
    const usuarios = await Usuario.findAll();
    res.json({ ok: true, data: usuarios });
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
});

/* ═══════════════════════════════════════════════
   API — PEDIDOS
═══════════════════════════════════════════════ */

router.get('/api/pedidos', exigeLogin, exigeAdmin, async (req, res) => {
  try {
    const pedidos = await Pedido.findAll();
    res.json({ ok: true, data: pedidos });
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
});

router.get('/api/pedidos/:id', exigeLogin, validarParamId, async (req, res) => {
  try {
    const pedido = await Pedido.findById(req.params.id);
    if (!pedido) return res.status(404).json({ ok: false, message: 'Pedido não encontrado.' });

    const isAdmin = req.session.usuario.papel === 'admin';
    const isOwner = pedido.usuario_id === req.session.usuario.id;
    if (!isAdmin && !isOwner) {
      return res.status(403).json({ ok: false, message: 'Acesso negado.' });
    }

    const itens = await Pedido.itensDoPedido(req.params.id);
    res.json({ ok: true, data: { ...pedido, itens } });
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
});

router.patch('/api/pedidos/:id/status', exigeLogin, exigeAdmin, validarParamId, validarStatusPedido, async (req, res) => {
  try {
    await Pedido.atualizarStatus(req.params.id, req.body.status);
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ ok: false, message: err.message });
  }
});

/* ═══════════════════════════════════════════════
   API — CATEGORIAS
═══════════════════════════════════════════════ */

router.get('/api/categorias', async (req, res) => {
  try {
    const categorias = await Categoria.findAll();
    res.json({ ok: true, data: categorias });
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
});

// Aliases case-insensitive
router.get('/Plantas',      (req, res) => res.redirect('/plantas'));
router.get('/Vasos',        (req, res) => res.redirect('/vasos'));
router.get('/MaisVendidos', (req, res) => res.redirect('/maisvendidos'));


/* ═══════════════════════════════════════════════
   API — FINALIZAR PEDIDO (carrinho → banco)
   Recebe itens do localStorage, tenta vincular ao
   produto_id pelo nome; se não achar, insere sem FK
   (produtos avulsos do localStorage não têm ID)
═══════════════════════════════════════════════ */
router.post('/api/pedidos/finalizar', exigeLogin, validarFinalizarPedido, async (req, res) => {
  try {
    const { itens, total, forma_pagto } = req.body;
    const usuario_id = req.session.usuario.id;

    /* Busca produto_id pelo nome para manter FK */
    const itensBanco = [];
    for (const item of itens) {
      const preco_unit = parseFloat(item.preco) || 0;
      const quantidade = parseInt(item.quantidade) || 1;

      /* Tenta achar o produto no banco pelo nome */
      const [rows] = await require('../../config/db').query(
        'SELECT id FROM produtos WHERE nome = ? LIMIT 1',
        [item.nome]
      );
      const produto_id = rows[0]?.id || null;

      if (produto_id) {
        itensBanco.push({ produto_id, quantidade, preco_unit });
      }
    }

    /* Mesmo que nenhum produto seja encontrado no banco,
       cria o pedido com total correto — itens externos ficam de fora da FK */
    if (itensBanco.length === 0) {
      /* Fallback: cria pedido sem itens vinculados (apenas o total) */
      const db = require('../../config/db');
      const [result] = await db.query(
        'INSERT INTO pedidos (usuario_id, total, forma_pagto) VALUES (?, ?, ?)',
        [usuario_id, total, forma_pagto || null]
      );
      return res.status(201).json({ ok: true, pedido_id: result.insertId });
    }

    const pedido_id = await Pedido.create(
      { usuario_id, total, forma_pagto: forma_pagto || null },
      itensBanco
    );

    res.status(201).json({ ok: true, pedido_id });
  } catch (err) {
    console.error('[finalizar pedido]', err.message);
    res.status(500).json({ ok: false, message: err.message });
  }
});

/* ═══════════════════════════════════════════════
   API — COMENTÁRIOS DE PRODUTO
═══════════════════════════════════════════════ */

/* GET /api/comentarios/:slug — lista comentários (público) */
router.get('/api/comentarios/:slug', async (req, res) => {
  try {
    const slug = req.params.slug;
    const [comentarios, { media, total }] = await Promise.all([
      Comentario.findByProduto(slug),
      Comentario.mediaAvaliacao(slug),
    ]);
    res.json({ ok: true, comentarios, media, total });
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
});

/* POST /api/comentarios/:slug — cria comentário (requer login) */
router.post('/api/comentarios/:slug', exigeLogin, validarComentario, async (req, res) => {
  try {
    const { avaliacao, comentario } = req.body;
    const usuario = req.session.usuario;

    const id = await Comentario.create({
      produto_slug: req.params.slug,
      usuario_id:   usuario.id,
      usuario_nome: usuario.nome,
      avaliacao,
      comentario,
    });

    res.status(201).json({ ok: true, id });
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
});

/* ═══════════════════════════════════════════════
   API — PEDIDOS DO USUÁRIO LOGADO
═══════════════════════════════════════════════ */
router.get('/api/meus-pedidos', exigeLogin, async (req, res) => {
  try {
    const pedidos = await Pedido.findByUsuario(req.session.usuario.id);

    /* Para cada pedido, busca os itens */
    const pedidosComItens = await Promise.all(
      pedidos.map(async (p) => {
        const itens = await Pedido.itensDoPedido(p.id);
        return { ...p, itens };
      })
    );

    res.json({ ok: true, data: pedidosComItens });
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
});

module.exports = router;
