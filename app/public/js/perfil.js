    /* ============================================================
       MÓDULO: TABS — alterna painéis de conteúdo
    ============================================================ */
    const ABAS = [
      { btn: 0, painel: 'painel-carrinho'  },
      { btn: 1, painel: 'painel-pedidos'   },
      { btn: 2, painel: 'painel-favoritos' },
      { btn: 3, painel: 'painel-conta'     },
    ];

    const botoesTabs = document.querySelectorAll('nav[aria-label="abas"] button');

    botoesTabs.forEach((btn, idx) => {
      btn.addEventListener('click', () => {
        // Remove ativo de todos os botões e painéis
        botoesTabs.forEach(b => {
          b.classList.remove('ativo');
          b.removeAttribute('aria-current');
        });
        document.querySelectorAll('.painel-conteudo').forEach(p => {
          p.classList.remove('ativo');
        });

        // Ativa o botão e painel correspondente
        btn.classList.add('ativo');
        btn.setAttribute('aria-current', 'page');
        const alvo = document.getElementById(ABAS[idx].painel);
        if (alvo) alvo.classList.add('ativo');
      });
    });

    /* ============================================================
       MÓDULO: TOAST — notificações visuais
    ============================================================ */
    function mostrarToast(msg) {
      const el = document.getElementById('perfil-toast');
      if (!el) return;
      el.textContent = msg;
      el.classList.add('visivel');
      clearTimeout(el._t);
      el._t = setTimeout(() => el.classList.remove('visivel'), 2800);
    }

    /* ============================================================
       MÓDULO: UTILITÁRIOS DE FORMATAÇÃO
    ============================================================ */
    function formatarBRL(valor) {
      return valor.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }

    /* ============================================================
       MÓDULO: TOTAIS — recalcula subtotal, desconto e total
    ============================================================ */
    const DESCONTO_CUPONS = 50.00;
    const FRETE_GRATIS_ITEM = 1; // 1 item com frete grátis

    function calcularTotais() {
      const artigos = document.querySelectorAll('#lista-carrinho article:not(.removido)');
      let subtotal = 0;
      let qtdItens = 0;

      artigos.forEach(art => {
        const preco = parseFloat(art.dataset.preco) || 0;
        const qtd   = parseInt(art.querySelector('.qtd-item')?.textContent) || 1;
        subtotal += preco * qtd;
        qtdItens += qtd;
      });

      // Calcula frete (simplificado: grátis se houver pelo menos 1 item)
      const temFrete  = qtdItens > FRETE_GRATIS_ITEM;
      const frete     = temFrete ? 19.90 * Math.max(0, qtdItens - FRETE_GRATIS_ITEM) : 0;
      const desconto  = artigos.length > 0 ? DESCONTO_CUPONS : 0;
      const total     = Math.max(0, subtotal - desconto + frete);

      // Atualiza DOM do checkout
      atualizarResumo(subtotal, desconto, frete, total, qtdItens);
    }

    function atualizarResumo(subtotal, desconto, frete, total, qtdItens) {
      const dts = document.querySelectorAll('dl.subtotais dt');

      if (dts[0]) {
        dts[0].innerHTML = `Subtotal (${qtdItens} ${qtdItens === 1 ? 'item' : 'itens'})
          <dd>R$&thinsp;${formatarBRL(subtotal)}</dd>`;
      }
      if (dts[1]) {
        dts[1].innerHTML = `Desconto cupons
          <dd style="color:var(--verde-medio)">− R$&thinsp;${formatarBRL(desconto)}</dd>`;
      }
      if (dts[2]) {
        dts[2].innerHTML = frete === 0
          ? `Frete <dd style="color:var(--verde-medio)">Grátis (1 item)</dd>`
          : `Frete <dd>R$&thinsp;${formatarBRL(frete)}</dd>`;
      }
      if (dts[3]) {
        dts[3].innerHTML = frete > 0
          ? `Frete restante <dd>R$&thinsp;${formatarBRL(frete)}</dd>`
          : `Frete restante <dd style="color:var(--verde-medio)">Incluído</dd>`;
      }

      // Total
      const ddTotal = document.querySelector('section#checkout footer dl dd');
      if (ddTotal) ddTotal.innerHTML = `R$&thinsp;${formatarBRL(total)}`;
    }

    /* ============================================================
       MÓDULO: QUANTIDADE — botões + e −
    ============================================================ */
    document.getElementById('lista-carrinho')?.addEventListener('click', e => {
      const art = e.target.closest('article');
      if (!art) return;

      /* ── Aumentar ── */
      if (e.target.closest('.btn-aumentar')) {
        const saida = art.querySelector('.qtd-item');
        const preco = parseFloat(art.dataset.preco) || 0;
        const parcelas = parseInt(art.dataset.parcelas) || 1;
        let qtd = parseInt(saida.textContent) + 1;
        saida.textContent = qtd;

        // Pulso visual
        saida.classList.remove('pulso');
        void saida.offsetWidth; // reflow
        saida.classList.add('pulso');

        // Atualiza preço e parcelas exibidos
        art.querySelector('.preco-item').innerHTML =
          `R$&thinsp;${formatarBRL(preco * qtd)}`;
        const valorParcela = (preco * qtd) / parcelas;
        art.querySelector('.parcelas-item').textContent =
          `${parcelas}x de R$\u2009${formatarBRL(valorParcela)}`;

        calcularTotais();
      }

      /* ── Diminuir ── */
      if (e.target.closest('.btn-diminuir')) {
        const saida = art.querySelector('.qtd-item');
        const preco = parseFloat(art.dataset.preco) || 0;
        const parcelas = parseInt(art.dataset.parcelas) || 1;
        let qtd = parseInt(saida.textContent);
        if (qtd <= 1) return; // não deixa ir abaixo de 1
        qtd--;
        saida.textContent = qtd;

        saida.classList.remove('pulso');
        void saida.offsetWidth;
        saida.classList.add('pulso');

        art.querySelector('.preco-item').innerHTML =
          `R$&thinsp;${formatarBRL(preco * qtd)}`;
        const valorParcela = (preco * qtd) / parcelas;
        art.querySelector('.parcelas-item').textContent =
          `${parcelas}x de R$\u2009${formatarBRL(valorParcela)}`;

        calcularTotais();
      }

      /* ── Excluir ── */
      if (e.target.closest('.excluir')) {
        const nome = art.dataset.nome || 'Item';
        art.style.transition = 'opacity .3s ease, transform .3s ease, max-height .35s ease';
        art.style.opacity = '0';
        art.style.transform = 'translateX(18px)';
        art.style.maxHeight = art.offsetHeight + 'px';
        art.style.overflow = 'hidden';

        setTimeout(() => {
          art.style.maxHeight = '0';
          art.style.padding   = '0';
          art.style.margin    = '0';
        }, 280);

        setTimeout(() => {
          art.remove();
          calcularTotais();
          verificarCarrinhoVazio();
          mostrarToast(`"${nome}" removido do carrinho`);
        }, 600);
      }
    });

    /* ============================================================
       MÓDULO: CARRINHO VAZIO — exibe mensagem quando não há itens
    ============================================================ */
    function verificarCarrinhoVazio() {
      const lista   = document.getElementById('lista-carrinho');
      const artigos = lista?.querySelectorAll('article');
      const painel  = document.getElementById('painel-carrinho');

      if (!artigos || artigos.length > 0) return;

      // Remove label e main, insere estado vazio
      painel.querySelector('label[for="sel-todas"]')?.remove();
      lista?.remove();

      const vazio = document.createElement('section');
      vazio.className = 'carrinho-vazio';
      vazio.innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2"
             stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/>
          <line x1="3" y1="6" x2="21" y2="6"/>
          <path d="M16 10a4 4 0 0 1-8 0"/>
        </svg>
        <p>Seu carrinho está vazio</p>
        <small>Adicione plantas e vasos para continuar</small>
      `;
      painel.insertBefore(vazio, painel.querySelector('section#checkout'));
    }

    /* ============================================================
       MÓDULO: SELECIONAR TODAS — checkbox mestre
    ============================================================ */
    document.getElementById('sel-todas')?.addEventListener('change', function () {
      const checks  = document.querySelectorAll('#lista-carrinho .item-check');
      const artigos = document.querySelectorAll('#lista-carrinho article');
      checks.forEach((c, i) => {
        c.checked = this.checked;
        artigos[i]?.classList.toggle('selecionado', this.checked);
      });
    });

    // Sincroniza o checkbox mestre quando itens individuais mudam
    document.getElementById('lista-carrinho')?.addEventListener('change', e => {
      if (!e.target.classList.contains('item-check')) return;
      const art = e.target.closest('article');
      art?.classList.toggle('selecionado', e.target.checked);

      const todos  = document.querySelectorAll('#lista-carrinho .item-check');
      const mestre = document.getElementById('sel-todas');
      if (mestre) {
        mestre.checked       = [...todos].every(c => c.checked);
        mestre.indeterminate = !mestre.checked && [...todos].some(c => c.checked);
      }
    });

    /* ============================================================
       MÓDULO: BOTÃO FINALIZAR COMPRA
    ============================================================ */
    document.querySelector('section#checkout footer button')
      ?.addEventListener('click', () => {
        const artigos = document.querySelectorAll('#lista-carrinho article');
        if (artigos.length === 0) {
          mostrarToast('Seu carrinho está vazio');
          return;
        }
        mostrarToast('Redirecionando para o pagamento…');
        // Redireciona após o toast aparecer
        setTimeout(() => {
          window.location.href = '/pagamento';
        }, 1200);
      });

    /* ============================================================
       MÓDULO: HAMBURGER — menu mobile
    ============================================================ */
    document.querySelector('button.menu-btn')?.addEventListener('click', function () {
      const navMobile = document.querySelector('nav.nav-mobile');
      const expandido = this.getAttribute('aria-expanded') === 'true';
      this.setAttribute('aria-expanded', String(!expandido));
      if (navMobile) {
        navMobile.style.display = expandido ? 'none' : 'flex';
      }
    });

    /* ============================================================
       INICIALIZAÇÃO — calcula totais ao carregar
    ============================================================ */
    calcularTotais();

