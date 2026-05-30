/* ============================================================
 *  app/models/Usuario.js — CRUD de usuários
 *  ADICIONADO: foto_perfil, ultimo_acesso, papel automático (admin)
 *              updateUltimoAcesso, updateFoto, updateSenha,
 *              contarTodos para lógica de primeiro usuário = admin
 * ============================================================ */
'use strict';

const db = require('../../config/db');

class Usuario {

  // ── Listagem ──────────────────────────────────────────────

  static async findAll({ limite = 50, offset = 0 } = {}) {
    const [rows] = await db.query(
      `SELECT id, nome, email, telefone, foto_perfil, papel, ativo, criado_em, ultimo_acesso
         FROM usuarios
        ORDER BY criado_em DESC
        LIMIT ? OFFSET ?`,
      [limite, offset]
    );
    return rows;
  }

  // ── Buscas unitárias ──────────────────────────────────────

  static async findById(id) {
    const [rows] = await db.query(
      `SELECT id, nome, email, telefone, foto_perfil, papel, ativo, criado_em, ultimo_acesso
         FROM usuarios
        WHERE id = ?`,
      [id]
    );
    return rows[0] ?? null;
  }

  /** Retorna o registro completo (inclui senha_hash) para autenticação. */
  static async findByEmail(email) {
    const [rows] = await db.query(
      'SELECT * FROM usuarios WHERE email = ?',
      [email]
    );
    return rows[0] ?? null;
  }

  /* ADICIONADO: Conta total de usuários — usado para detectar 1.º cadastro */
  static async contarTodos() {
    const [[{ total }]] = await db.query('SELECT COUNT(*) AS total FROM usuarios');
    return Number(total);
  }

  // ── Criação ───────────────────────────────────────────────

  /**
   * ADICIONADO: Insere novo usuário.
   * - Se for o 1.º usuário, recebe papel='admin' automaticamente.
   * @returns {Promise<number>} ID inserido
   */
  static async create({ nome, email, senha_hash, telefone, foto_perfil = null }) {
    /* ADICIONADO: Primeiro usuário vira admin */
    const totalExistentes = await Usuario.contarTodos();
    const papel = totalExistentes === 0 ? 'admin' : 'cliente';

    const [result] = await db.query(
      `INSERT INTO usuarios (nome, email, senha_hash, telefone, foto_perfil, papel)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [nome, email, senha_hash, telefone ?? null, foto_perfil, papel]
    );
    return result.insertId;
  }

  // ── Atualização ───────────────────────────────────────────

  static async update(id, campos) {
    const permitidos = ['nome', 'email', 'telefone', 'papel', 'ativo'];
    const sets   = [];
    const values = [];

    for (const [k, v] of Object.entries(campos)) {
      if (permitidos.includes(k)) {
        sets.push(`${k} = ?`);
        values.push(v);
      }
    }
    if (!sets.length) return 0;
    values.push(id);
    const [result] = await db.query(
      `UPDATE usuarios SET ${sets.join(', ')} WHERE id = ?`,
      values
    );
    return result.affectedRows;
  }

  /* ADICIONADO: Atualiza apenas o hash da senha */
  static async updateSenha(id, senha_hash) {
    const [result] = await db.query(
      'UPDATE usuarios SET senha_hash = ? WHERE id = ?',
      [senha_hash, id]
    );
    return result.affectedRows;
  }

  /* ADICIONADO: Registra o último acesso com timestamp atual */
  static async updateUltimoAcesso(id) {
    await db.query(
      'UPDATE usuarios SET ultimo_acesso = NOW() WHERE id = ?',
      [id]
    );
  }

  /* ADICIONADO: Atualiza foto de perfil */
  static async updateFoto(id, foto_perfil) {
    const [result] = await db.query(
      'UPDATE usuarios SET foto_perfil = ? WHERE id = ?',
      [foto_perfil, id]
    );
    return result.affectedRows;
  }

  // ── Remoção (soft-delete) ─────────────────────────────────

  static async delete(id) {
    const [result] = await db.query(
      'UPDATE usuarios SET ativo = 0 WHERE id = ?',
      [id]
    );
    return result.affectedRows;
  }
}

module.exports = Usuario;
