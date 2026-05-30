/* ================================================================
   auth-modal.js — Floria
   Exibe modal pedindo login quando o usuário tenta comprar sem conta.
   Expõe window.showAuthModal() para uso em itens.js e carrinho.js.
================================================================ */
(function () {
  /* ── CSS injetado ─────────────────────────────────────────── */
  var style = document.createElement('style');
  style.textContent = [
    '.floria-auth-overlay{',
      'position:fixed;inset:0;z-index:99999;',
      'background:rgba(10,30,18,0.68);',
      'display:flex;align-items:center;justify-content:center;',
      'padding:1.5rem;',
      'opacity:0;transition:opacity 0.26s ease;',
      'pointer-events:none;',
    '}',
    '.floria-auth-overlay.show{opacity:1;pointer-events:all;}',

    '.floria-auth-modal{',
      'background:#fff;',
      'border-radius:22px;',
      'padding:2.8rem 2.4rem 2.4rem;',
      'max-width:430px;width:100%;',
      'position:relative;',
      'box-shadow:0 28px 70px rgba(10,30,18,0.24);',
      'text-align:center;',
      'border-top:4px solid #b8945f;',
      'transform:translateY(22px);transition:transform 0.26s ease;',
    '}',
    '.floria-auth-overlay.show .floria-auth-modal{transform:translateY(0);}',

    '.floria-auth-close{',
      'position:absolute;top:1.1rem;right:1.3rem;',
      'background:none;border:none;cursor:pointer;',
      'font-size:1.5rem;color:#aaa;line-height:1;',
      'transition:color 0.15s;padding:0;',
    '}',
    '.floria-auth-close:hover{color:#1a3d2b;}',

    '.floria-auth-icon{',
      'width:70px;height:70px;margin:0 auto 1.5rem;',
      'background:#f0ebe3;border-radius:50%;',
      'display:flex;align-items:center;justify-content:center;',
    '}',

    '.floria-auth-modal h2{',
      'font-family:"Cormorant Garamond",Georgia,serif;',
      'font-size:1.8rem;font-weight:700;',
      'color:#1a3d2b;margin:0 0 0.8rem;line-height:1.2;',
    '}',

    '.floria-auth-modal p{',
      'font-family:"Lato",Arial,sans-serif;',
      'color:#666;font-size:0.95rem;line-height:1.65;',
      'margin:0 0 1.9rem;',
    '}',

    '.floria-auth-actions{',
      'display:flex;gap:0.75rem;flex-wrap:wrap;',
      'justify-content:center;align-items:center;',
    '}',

    '.floria-auth-btn-login{',
      'background:#1a3d2b;color:#fff;',
      'border:2px solid #1a3d2b;',
      'padding:0.72rem 1.8rem;border-radius:10px;',
      'font-family:"Lato",Arial,sans-serif;font-size:0.95rem;font-weight:700;',
      'cursor:pointer;text-decoration:none;display:inline-block;',
      'transition:background 0.18s,border-color 0.18s;',
    '}',
    '.floria-auth-btn-login:hover{background:#245c3f;border-color:#245c3f;color:#fff;}',

    '.floria-auth-btn-cadastro{',
      'background:transparent;color:#1a3d2b;',
      'border:2px solid #1a3d2b;',
      'padding:0.72rem 1.8rem;border-radius:10px;',
      'font-family:"Lato",Arial,sans-serif;font-size:0.95rem;font-weight:700;',
      'cursor:pointer;text-decoration:none;display:inline-block;',
      'transition:background 0.18s,color 0.18s;',
    '}',
    '.floria-auth-btn-cadastro:hover{background:#1a3d2b;color:#fff;}',

    '.floria-auth-ou{',
      'font-family:"Lato",Arial,sans-serif;',
      'font-size:0.82rem;color:#bbb;',
    '}',
  ].join('');
  (document.head || document.body).appendChild(style);

  /* ── Estrutura HTML do modal ──────────────────────────────── */
  var overlay = document.createElement('div');
  overlay.className = 'floria-auth-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-labelledby', 'floria-auth-titulo');

  /* SVG: ícone de usuário com cadeado */
  var svgIcon = [
    '<svg width="36" height="36" viewBox="0 0 24 24" fill="none"',
    ' stroke="#1a3d2b" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"',
    ' aria-hidden="true">',
    '<circle cx="12" cy="7" r="4"/>',
    '<path d="M5.5 21a8.38 8.38 0 0 1 13 0"/>',
    '<rect x="14" y="13" width="6" height="5" rx="1"/>',
    '<path d="M17 13v-1a2 2 0 0 0-4 0v1"/>',
    '</svg>',
  ].join('');

  overlay.innerHTML =
    '<div class="floria-auth-modal">' +
      '<button class="floria-auth-close" aria-label="Fechar">&times;</button>' +
      '<div class="floria-auth-icon">' + svgIcon + '</div>' +
      '<h2 id="floria-auth-titulo">Acesso necessário</h2>' +
      '<p>' +
        'Para adicionar produtos ao carrinho e realizar compras,' +
        ' você precisa estar logado na sua conta Floria.' +
      '</p>' +
      '<div class="floria-auth-actions">' +
        '<a href="/login" class="floria-auth-btn-login">Fazer Login</a>' +
        '<span class="floria-auth-ou">ou</span>' +
        '<a href="/cadastro" class="floria-auth-btn-cadastro">Criar Conta</a>' +
      '</div>' +
    '</div>';

  /* ── Eventos de fechamento ────────────────────────────────── */
  function fechar() {
    overlay.classList.remove('show');
  }

  overlay.querySelector('.floria-auth-close').addEventListener('click', fechar);
  overlay.addEventListener('click', function (e) {
    if (e.target === overlay) fechar();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && overlay.classList.contains('show')) fechar();
  });

  document.body.appendChild(overlay);

  /* ── API pública ──────────────────────────────────────────── */
  window.showAuthModal = function () {
    overlay.classList.add('show');
  };
})();
