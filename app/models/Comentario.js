// app/models/Comentario.js — CRUD de comentários de produtos
'use strict';

const db = require('../../config/db');

class Comentario {
  /** Todos os comentários de um produto, do mais recente ao mais antigo. */
  static async findByProduto(slug) {
    const [rows] = await db.query(
      `SELECT id, produto_slug, usuario_id, usuario_nome,
              avaliacao, comentario, criado_em
         FROM comentarios
        WHERE produto_slug = ?
        ORDER BY criado_em DESC
        LIMIT 200`,
      [slug]
    );
    return rows;
  }

  /** Média de avaliação e total de comentários de um produto. */
  static async mediaAvaliacao(slug) {
    const [rows] = await db.query(
      `SELECT ROUND(AVG(avaliacao), 1) AS media, COUNT(*) AS total
         FROM comentarios
        WHERE produto_slug = ?`,
      [slug]
    );
    return {
      media: Number(rows[0]?.media) || 0,
      total: Number(rows[0]?.total) || 0,
    };
  }

  /** Cria um novo comentário. Retorna o ID inserido. */
  static async create({ produto_slug, usuario_id, usuario_nome, avaliacao, comentario }) {
    const [result] = await db.query(
      `INSERT INTO comentarios
         (produto_slug, usuario_id, usuario_nome, avaliacao, comentario)
       VALUES (?, ?, ?, ?, ?)`,
      [produto_slug, usuario_id, usuario_nome, Number(avaliacao), comentario]
    );
    return result.insertId;
  }
}

module.exports = Comentario;
