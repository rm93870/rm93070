/* ============================================================
 *  ADICIONADO: app/middlewares/auth.js
 *  Middleware de proteção de rotas por sessão
 * ============================================================ */
'use strict';

/**
 * Exige sessão ativa. Sem sessão → redireciona para /login.
 * Use em qualquer rota que exija autenticação.
 */
function exigeLogin(req, res, next) {
  if (req.session?.usuario) return next();
  return res.redirect('/login');
}

/**
 * Exige papel admin. Sem permissão → redireciona para /perfil.
 * Deve ser usado APÓS exigeLogin.
 */
function exigeAdmin(req, res, next) {
  if (req.session?.usuario?.papel === 'admin') return next();
  return res.redirect('/perfil');
}

/**
 * Redireciona usuários já logados tentando acessar /login ou /cadastro.
 * Evita que usuário logado fique na tela de login.
 */
function somenteLogado(req, res, next) {
  if (req.session?.usuario) return res.redirect('/perfil');
  return next();
}

module.exports = { exigeLogin, exigeAdmin, somenteLogado };
