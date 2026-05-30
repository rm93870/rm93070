/**
 * itens.js — Floria v3 FINAL
 * Carrinho: adiciona produtos com quantidade correta.
 * Atualiza badge do carrinho em tempo real.
 */

/* ═══════════════════════════════════════════════════════════════
   alterarQtd — escopo GLOBAL (usada em onclick inline)
═══════════════════════════════════════════════════════════════ */
function alterarQtd(delta) {
  var input = document.getElementById('qtd');
  if (!input) return;
  var atual = parseInt(input.value, 10);
  if (isNaN(atual) || atual < 1) atual = 1;
  var novo = Math.max(1, atual + delta);
  input.value = String(novo);

  /* Feedback visual suave */
  input.style.transition = 'transform 0.12s ease';
  input.style.transform  = 'scale(1.15)';
  setTimeout(function () { input.style.transform = 'scale(1)'; }, 130);
}

/* ═══════════════════════════════════════════════════════════════
   Core do carrinho
═══════════════════════════════════════════════════════════════ */
(function () {

  /* ── Helpers localStorage ──────────────────────────── */
  function lerCarrinho() {
    try { return JSON.parse(localStorage.getItem('carrinho')) || []; }
    catch (e) { return []; }
  }
  function salvarCarrinho(c) {
    localStorage.setItem('carrinho', JSON.stringify(c));
  }

  /* ── Atualiza badge de quantidade no header ─────────── */
  function atualizarBadge() {
    var c = lerCarrinho();
    var total = c.reduce(function (s, p) { return s + (parseInt(p.quantidade, 10) || 0); }, 0);
    /* Tenta encontrar o badge pelo seletor mais comum */
    var badge = document.querySelector(
      '.cart-badge, .carrinho-badge, [data-badge], .badge-carrinho, #cart-count'
    );
    if (badge) {
      badge.textContent = total > 0 ? total : '';
      badge.style.display = total > 0 ? 'flex' : 'none';
    }
  }

  /* ── Toast ──────────────────────────────────────────── */
  function mostrarToast(msg, icone) {
    icone = icone || '✅';
    var el = document.getElementById('floria-toast');
    if (!el) {
      el = document.createElement('aside');
      el.id = 'floria-toast';
      Object.assign(el.style, {
        position: 'fixed', bottom: '28px', right: '28px', zIndex: '99999',
        background: '#1a3d2b', color: '#fff',
        padding: '13px 20px', borderRadius: '12px',
        fontFamily: "'Lato', sans-serif", fontSize: '14px',
        display: 'flex', alignItems: 'center', gap: '10px',
        boxShadow: '0 8px 32px rgba(0,0,0,0.22)',
        opacity: '0', transform: 'translateY(14px)',
        transition: 'opacity 0.28s ease, transform 0.28s ease',
        pointerEvents: 'none',
        borderLeft: '3px solid #b8945f',
        maxWidth: '320px'
      });
      document.body.appendChild(el);
    }
    el.innerHTML = '<span>' + icone + '</span><span>' + msg + '</span>';
    requestAnimationFrame(function () {
      el.style.opacity   = '1';
      el.style.transform = 'translateY(0)';
    });
    clearTimeout(el._t);
    el._t = setTimeout(function () {
      el.style.opacity   = '0';
      el.style.transform = 'translateY(14px)';
    }, 2800);
  }

  /* ── Adiciona ao carrinho ───────────────────────────── */
  function adicionarAoCarrinho(nome, preco, imagem, quantidade) {
    if (!window.__logado) {
      if (typeof window.showAuthModal === 'function') window.showAuthModal();
      return false;
    }

    quantidade = Math.max(1, parseInt(quantidade, 10) || 1);
    preco = parseFloat(preco) || 0;

    var c = lerCarrinho();
    var item = c.find(function (p) { return p.nome === nome; });

    if (item) {
      item.quantidade += quantidade;
    } else {
      c.push({ nome: nome, preco: preco, imagem: imagem, quantidade: quantidade });
    }

    salvarCarrinho(c);
    atualizarBadge();

    var label = quantidade > 1
      ? '"' + nome + '" ×' + quantidade + ' adicionado(s)!'
      : '"' + nome + '" adicionado ao carrinho!';
    mostrarToast(label);
  }

  /* ── Página de DETALHES ─────────────────────────────── */
  document.addEventListener('DOMContentLoaded', function () {
    atualizarBadge();

    var btnAdd = document.querySelector('.btn-add');
    if (!btnAdd) return;

    btnAdd.addEventListener('click', function () {
      /* Lê quantidade do input — garante leitura correta */
      var qtdInput = document.getElementById('qtd');
      var qtd = 1;
      if (qtdInput) {
        qtd = parseInt(qtdInput.value, 10);
        if (isNaN(qtd) || qtd < 1) qtd = 1;
      }

      var nome = '';
      var h1 = document.querySelector('h1');
      if (h1) nome = h1.innerText.trim();
      if (!nome) nome = 'Produto';

      var preco = 0;
      var precoEl = document.querySelector('.preco-novo');
      if (precoEl) {
        preco = parseFloat(
          precoEl.innerText.replace(/[^\d,]/g, '').replace(',', '.')
        ) || 0;
      }

      /* Imagem: pega a principal ou a primeira disponível */
      var imgEl = document.getElementById('imgPrincipal')
               || document.querySelector('.imagem-principal img')
               || document.querySelector('.galeria figure img');
      var imagem = imgEl ? imgEl.src : '';

      adicionarAoCarrinho(nome, preco, imagem, qtd);
    });
  });

  /* ── Cards de listagem (.btn-comprar) — delegação ───── */
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('.btn-comprar');
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();

    var card = btn.closest('.card');
    if (!card) return;

    var nome = '';
    var nEl = card.querySelector('h3, h4');
    if (nEl) nome = nEl.innerText.trim();
    if (!nome) nome = 'Produto';

    var preco = 0;
    var pEl = card.querySelector('.price');
    if (pEl) {
      preco = parseFloat(pEl.innerText.replace(/[^\d,]/g, '').replace(',', '.')) || 0;
    }

    var imagem = '';
    var iEl = card.querySelector('img');
    if (iEl) imagem = iEl.src;

    var adicionado = adicionarAoCarrinho(nome, preco, imagem, 1);
    if (adicionado === false) return;

    btn.textContent = '✓ Adicionado';
    btn.style.background = '#b8945f';
    setTimeout(function () {
      btn.textContent = 'Comprar';
      btn.style.background = '';
    }, 1600);
  });

})();
