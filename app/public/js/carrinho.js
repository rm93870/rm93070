/* ================================================================
   carrinho.js — Floria
   Gerencia o carrinho na página /carrinho (Carrinho.ejs)
================================================================ */

document.addEventListener('DOMContentLoaded', () => {

  const lista        = document.getElementById('produtos-lista');
  const elSubtotal   = document.getElementById('subtotal');
  const elTotal      = document.getElementById('total');
  const elCount      = document.getElementById('item-count');
  const btnFinalizar = document.getElementById('btn-finalizar');

  if (!lista) return;

  /* ── Formatação ── */
  function fmt(valor) {
    return 'R$ ' + Number(valor).toFixed(2).replace('.', ',');
  }
  function precoNum(v) {
    return parseFloat(String(v).replace('R$', '').replace(/\./g, '').replace(',', '.').trim()) || 0;
  }

  /* ── LocalStorage ── */
  function lerCarrinho() {
    try { return JSON.parse(localStorage.getItem('carrinho')) || []; }
    catch { return []; }
  }
  function salvarCarrinho(c) {
    localStorage.setItem('carrinho', JSON.stringify(c));
  }

  /* ── SVG: ícone de lixeira ── */
  const svgTrash = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <polyline points="3 6 5 6 21 6"/>
    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
    <path d="M10 11v6M14 11v6"/>
    <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
  </svg>`;

  /* ── Cria elemento de produto (sem innerHTML para dados do usuário) ── */
  function criarProdutoEl(item, index) {
    const preco    = precoNum(item.preco);
    const subtotal = preco * item.quantidade;

    const artigo = document.createElement('article');
    artigo.className = 'produto-item';
    artigo.setAttribute('aria-label', item.nome);

    /* Imagem */
    const imgWrap = document.createElement('div');
    imgWrap.className = 'produto-img-wrap';
    const img = document.createElement('img');
    img.className = 'produto-img';
    img.src = item.imagem || '/imagens/image.png';
    img.alt = item.nome;
    img.loading = 'lazy';
    imgWrap.appendChild(img);

    /* Info */
    const info = document.createElement('div');
    info.className = 'produto-info';

    const nome = document.createElement('h3');
    nome.className = 'produto-nome';
    nome.textContent = item.nome;

    const precoEl = document.createElement('p');
    precoEl.className = 'produto-preco-unit';
    precoEl.textContent = fmt(preco);
    const small = document.createElement('small');
    small.textContent = ' / unidade';
    precoEl.appendChild(small);

    const btnRemover = document.createElement('button');
    btnRemover.className = 'btn-remover';
    btnRemover.dataset.index = index;
    btnRemover.setAttribute('aria-label', 'Remover ' + item.nome);
    btnRemover.innerHTML = svgTrash + ' Remover';

    info.append(nome, precoEl, btnRemover);

    /* Lado direito: qty + subtotal */
    const ladoDireito = document.createElement('div');
    ladoDireito.className = 'produto-lado-direito';

    const qtyWrap = document.createElement('div');
    qtyWrap.className = 'qty-wrapper';

    const btnMenos = document.createElement('button');
    btnMenos.className = 'btn-menos';
    btnMenos.dataset.index = index;
    btnMenos.setAttribute('aria-label', 'Diminuir quantidade');
    btnMenos.textContent = '−';

    const qtyNum = document.createElement('output');
    qtyNum.className = 'qty-num';
    qtyNum.textContent = item.quantidade;

    const btnMais = document.createElement('button');
    btnMais.className = 'btn-mais';
    btnMais.dataset.index = index;
    btnMais.setAttribute('aria-label', 'Aumentar quantidade');
    btnMais.textContent = '+';

    qtyWrap.append(btnMenos, qtyNum, btnMais);

    const itemSubtotal = document.createElement('p');
    itemSubtotal.className = 'item-subtotal';
    itemSubtotal.textContent = fmt(subtotal);

    ladoDireito.append(qtyWrap, itemSubtotal);
    artigo.append(imgWrap, info, ladoDireito);

    return { artigo, preco, subtotal };
  }

  /* ── Renderiza lista ── */
  function renderizar() {
    const carrinho = lerCarrinho();
    lista.innerHTML = '';

    const totalItens = carrinho.reduce((s, i) => s + i.quantidade, 0);
    if (elCount) {
      elCount.textContent = totalItens > 0
        ? `${totalItens} ${totalItens === 1 ? 'item' : 'itens'}`
        : '';
    }

    if (carrinho.length === 0) {
      lista.innerHTML = `
        <div class="estado-vazio">
          <div class="vazio-icone">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/>
              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
            </svg>
          </div>
          <h3>Seu carrinho está vazio</h3>
          <p>Explore nossos produtos e encontre algo especial para você</p>
          <a href="/" class="btn-explorar">Ver produtos</a>
        </div>`;
      atualizarTotais(0);
      return;
    }

    let totalGeral = 0;

    carrinho.forEach((item, index) => {
      const { artigo, subtotal } = criarProdutoEl(item, index);
      totalGeral += subtotal;
      lista.appendChild(artigo);
    });

    atualizarTotais(totalGeral);
    vincularEventos();
  }

  function atualizarTotais(total) {
    if (elSubtotal) elSubtotal.textContent = fmt(total);
    if (elTotal)    elTotal.textContent    = fmt(total);
  }

  /* ── Eventos de quantidade e remoção ── */
  function vincularEventos() {
    lista.querySelectorAll('.btn-remover').forEach(btn =>
      btn.addEventListener('click', () => {
        const c = lerCarrinho();
        c.splice(Number(btn.dataset.index), 1);
        salvarCarrinho(c);
        renderizar();
      })
    );

    lista.querySelectorAll('.btn-mais').forEach(btn =>
      btn.addEventListener('click', () => {
        const c = lerCarrinho();
        c[Number(btn.dataset.index)].quantidade++;
        salvarCarrinho(c);
        renderizar();
      })
    );

    lista.querySelectorAll('.btn-menos').forEach(btn =>
      btn.addEventListener('click', () => {
        const c = lerCarrinho();
        const i = Number(btn.dataset.index);
        if (c[i].quantidade > 1) {
          c[i].quantidade--;
        } else {
          c.splice(i, 1);
        }
        salvarCarrinho(c);
        renderizar();
      })
    );
  }

  /* ── Finalizar compra ── */
  if (btnFinalizar) {
    btnFinalizar.addEventListener('click', (e) => {
      e.preventDefault();

      if (!window.__logado) {
        if (typeof window.showAuthModal === 'function') window.showAuthModal();
        return;
      }

      const carrinho = lerCarrinho();
      if (carrinho.length === 0) {
        alert('Seu carrinho está vazio.');
        return;
      }
      sessionStorage.setItem('carrinho_checkout', JSON.stringify(carrinho));
      window.location.href = '/pagamento';
    });
  }

  renderizar();
});
