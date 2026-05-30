/* ================================================================
   comentarios.js — Floria
   Carrega, exibe e envia avaliações de produtos em tempo real.
================================================================ */
(function () {
  'use strict';

  var secao = document.getElementById('comentarios');
  if (!secao) return;

  /* Slug do produto: extraído da URL (ex: /jasmim → "jasmim") */
  var slug    = window.location.pathname.replace(/^\/+/, '') || 'produto';
  var csrf    = (document.getElementById('csrf-token') || {}).value || '';

  var starGroup  = document.getElementById('star-group');
  var form       = document.getElementById('review-form');
  var textarea   = document.getElementById('review-texto');
  var msgEl      = document.getElementById('review-msg');
  var listaEl    = document.getElementById('lista-comentarios');
  var mediaEl    = document.getElementById('media-avaliacoes');
  var btnEnviar  = document.getElementById('btn-enviar-review');

  var avaliacaoSelecionada = 0;

  /* ── Helpers ──────────────────────────────────────────────── */
  function escHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatarData(str) {
    try {
      return new Date(str).toLocaleDateString('pt-BR', {
        day: '2-digit', month: 'long', year: 'numeric',
      });
    } catch (_) { return str; }
  }

  function renderEstrelas(nota, tamanho) {
    var html = '';
    for (var i = 1; i <= 5; i++) {
      html += '<span class="' + (i <= nota ? 'estrela-cheia' : 'estrela-vazia') +
              '" aria-hidden="true">★</span>';
    }
    return html;
  }

  /* ── Estrelas interativas (formulário) ───────────────────── */
  if (starGroup) {
    var botoes = starGroup.querySelectorAll('button');

    botoes.forEach(function (btn) {
      btn.addEventListener('mouseenter', function () {
        iluminarAte(Number(btn.dataset.valor));
      });
      btn.addEventListener('click', function () {
        avaliacaoSelecionada = Number(btn.dataset.valor);
        iluminarAte(avaliacaoSelecionada);
      });
    });

    starGroup.addEventListener('mouseleave', function () {
      iluminarAte(avaliacaoSelecionada);
    });

    function iluminarAte(n) {
      botoes.forEach(function (b, i) {
        b.classList.toggle('ativo', i < n);
      });
    }
  }

  /* ── Renderizar média no cabeçalho ───────────────────────── */
  function renderizarMedia(media, total) {
    if (!mediaEl) return;
    if (total === 0) { mediaEl.innerHTML = ''; return; }
    mediaEl.innerHTML =
      '<span class="media-numero">' + Number(media).toFixed(1) + '</span>' +
      '<span class="media-estrelas">' + renderEstrelas(Math.round(media)) + '</span>' +
      '<span class="media-total">(' + total +
        (total === 1 ? ' avaliação' : ' avaliações') + ')</span>';
  }

  /* ── Renderizar lista de comentários ─────────────────────── */
  function renderizarLista(lista) {
    if (!listaEl) return;
    if (!lista || lista.length === 0) {
      listaEl.innerHTML =
        '<p class="sem-comentario">Nenhum comentário ainda. Seja o primeiro a avaliar!</p>';
      return;
    }

    var html = lista.map(function (c) {
      var nome     = escHtml(c.usuario_nome || 'Usuário');
      var iniciais = nome.replace(/&\w+;/g, '?')
        .split(/\s+/).slice(0, 2)
        .map(function (p) { return p[0] || ''; })
        .join('').toUpperCase() || '?';

      return (
        '<article class="comentario-item">' +
          '<div class="comentario-header">' +
            '<div class="comentario-avatar" aria-hidden="true">' + iniciais + '</div>' +
            '<div class="comentario-meta">' +
              '<strong class="comentario-autor">' + nome + '</strong>' +
              '<span class="comentario-data">' + formatarData(c.criado_em) + '</span>' +
            '</div>' +
            '<div class="comentario-stars"' +
              ' aria-label="Avaliação: ' + c.avaliacao + ' de 5 estrelas">' +
              renderEstrelas(c.avaliacao) +
            '</div>' +
          '</div>' +
          '<p class="comentario-texto">' + escHtml(c.comentario) + '</p>' +
        '</article>'
      );
    }).join('');

    listaEl.innerHTML = html;
  }

  /* ── Carregar comentários do servidor ────────────────────── */
  function carregarComentarios() {
    fetch('/api/comentarios/' + encodeURIComponent(slug))
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (!data.ok) return;
        renderizarLista(data.comentarios);
        renderizarMedia(data.media, data.total);
      })
      .catch(function () {});
  }

  /* ── Enviar avaliação ────────────────────────────────────── */
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();

      if (avaliacaoSelecionada === 0) {
        mostrarMsg('Selecione uma nota em estrelas antes de publicar.', 'erro');
        return;
      }
      var texto = textarea ? textarea.value.trim() : '';
      if (!texto) {
        mostrarMsg('O comentário não pode estar vazio.', 'erro');
        return;
      }

      if (btnEnviar) {
        btnEnviar.disabled = true;
        btnEnviar.textContent = 'Publicando…';
      }

      fetch('/api/comentarios/' + encodeURIComponent(slug), {
        method:  'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrf,
        },
        body: JSON.stringify({
          avaliacao:   avaliacaoSelecionada,
          comentario:  texto,
        }),
      })
        .then(function (r) { return r.json(); })
        .then(function (data) {
          if (data.ok) {
            mostrarMsg('Avaliação publicada com sucesso!', 'ok');
            if (textarea) textarea.value = '';
            avaliacaoSelecionada = 0;
            if (starGroup) {
              starGroup.querySelectorAll('button').forEach(function (b) {
                b.classList.remove('ativo');
              });
            }
            carregarComentarios();
          } else {
            mostrarMsg(data.message || 'Erro ao publicar avaliação.', 'erro');
          }
        })
        .catch(function () {
          mostrarMsg('Erro de conexão. Tente novamente.', 'erro');
        })
        .finally(function () {
          if (btnEnviar) {
            btnEnviar.disabled = false;
            btnEnviar.textContent = 'Publicar avaliação';
          }
        });
    });
  }

  function mostrarMsg(txt, tipo) {
    if (!msgEl) return;
    msgEl.textContent = txt;
    msgEl.className   = tipo === 'ok' ? 'review-msg-ok' : 'review-msg-erro';
    clearTimeout(msgEl._timer);
    msgEl._timer = setTimeout(function () {
      msgEl.textContent = '';
      msgEl.className   = '';
    }, 4500);
  }

  /* ── Inicialização ───────────────────────────────────────── */
  carregarComentarios();
})();
