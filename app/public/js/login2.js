/* ================================================================
   login2.js — Floria
   Autenticação real via API do servidor (express-session)
   + Validação em tempo real por campo
================================================================ */

/* ── Alternar painéis ─────────────────────────────────────── */
document.querySelectorAll('.js-signup').forEach(btn => {
  btn.addEventListener('click', () => {
    document.body.className = 'sign-up-js';
    setTimeout(() => document.getElementById('cad-nome')?.focus(), 400);
  });
});
document.querySelectorAll('.js-signin').forEach(btn => {
  btn.addEventListener('click', () => {
    document.body.className = 'sign-in-js';
    setTimeout(() => document.getElementById('login-email')?.focus(), 400);
  });
});

/* ── Toggle visibilidade de senha ────────────────────────── */
document.querySelectorAll('.toggle-senha').forEach(btn => {
  btn.addEventListener('click', () => {
    const alvo  = document.getElementById(btn.dataset.alvo);
    const icone = btn.querySelector('i');
    if (!alvo) return;
    if (alvo.type === 'password') {
      alvo.type = 'text';
      icone?.classList.replace('fa-eye', 'fa-eye-slash');
    } else {
      alvo.type = 'password';
      icone?.classList.replace('fa-eye-slash', 'fa-eye');
    }
  });
});

/* ── Utilitários de mensagem geral ───────────────────────── */
function setMsg(elId, texto, cor) {
  const el = document.getElementById(elId);
  if (!el) return;
  el.textContent = texto;
  el.style.color = cor || '#b94040';
}
function limparMsg(elId) {
  const el = document.getElementById(elId);
  if (el) el.textContent = '';
}
function setBtnLoading(btnId, carregando) {
  const btn = document.getElementById(btnId);
  if (!btn) return;
  btn.disabled = carregando;
  btn.setAttribute('aria-busy', String(carregando));
}

/* ── Helper de validação por campo ──────────────────────── */
function isEmailValido(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/**
 * Aplica estado visual (erro / ok / neutro) a um campo.
 * @param {string} inputId  - ID do input
 * @param {string} erroId   - ID do span de erro
 * @param {string} msg      - Mensagem de erro (vazio = sem erro)
 */
function setCampoEstado(inputId, erroId, msg) {
  const input  = document.getElementById(inputId);
  if (!input) return;
  const grupo  = input.closest('.campo-grupo');
  const erroEl = document.getElementById(erroId);
  const status = input.closest('label')?.querySelector('.campo-status');
  const temValor = input.type === 'password' ? !!input.value : !!input.value.trim();

  if (msg) {
    grupo?.classList.remove('estado-ok', 'estado-digitando');
    grupo?.classList.add('estado-erro');
    if (erroEl) erroEl.textContent = msg;
    if (status) status.textContent = '✕';
  } else if (temValor) {
    grupo?.classList.remove('estado-erro', 'estado-digitando');
    grupo?.classList.add('estado-ok');
    if (erroEl) erroEl.textContent = '';
    if (status) status.textContent = '✓';
  } else {
    grupo?.classList.remove('estado-erro', 'estado-ok', 'estado-digitando');
    if (erroEl) erroEl.textContent = '';
    if (status) status.textContent = '';
  }
}

/* ── Indicador de força da senha ─────────────────────────── */
function atualizarForca(senha) {
  const grupo   = document.getElementById('cad-senha')?.closest('.campo-grupo');
  const forcaEl = document.getElementById('cad-forca-desc');
  const labelEl = document.getElementById('forca-label-texto');
  if (!forcaEl || !labelEl) return;

  if (senha) {
    grupo?.classList.add('estado-digitando');
  } else {
    grupo?.classList.remove('estado-digitando');
  }

  let pts = 0;
  if (senha.length >= 8)           pts++;
  if (/[A-Z]/.test(senha))         pts++;
  if (/[0-9]/.test(senha))         pts++;
  if (/[^a-zA-Z0-9]/.test(senha))  pts++;
  pts = Math.min(pts, 3);

  forcaEl.className = 'forca-senha forca-nivel-' + pts;
  labelEl.textContent = ['Muito fraca', 'Fraca', 'Moderada', 'Forte'][pts];
}

/* ── Validação completa antes de submeter ────────────────── */
function validarCamposLogin() {
  let ok = true;
  const email = document.getElementById('login-email')?.value.trim() || '';
  const senha = document.getElementById('login-senha')?.value || '';

  if (!email) {
    setCampoEstado('login-email', 'login-email-erro', 'O e-mail é obrigatório.');
    ok = false;
  } else if (!isEmailValido(email)) {
    setCampoEstado('login-email', 'login-email-erro', 'Digite um e-mail válido.');
    ok = false;
  } else {
    setCampoEstado('login-email', 'login-email-erro', '');
  }

  if (!senha) {
    setCampoEstado('login-senha', 'login-senha-erro', 'A senha é obrigatória.');
    ok = false;
  } else if (senha.length < 6) {
    setCampoEstado('login-senha', 'login-senha-erro', 'A senha deve ter pelo menos 6 caracteres.');
    ok = false;
  } else {
    setCampoEstado('login-senha', 'login-senha-erro', '');
  }

  return ok;
}

function validarCamposCadastro() {
  let ok = true;
  const nome      = document.getElementById('cad-nome')?.value.trim()     || '';
  const email     = document.getElementById('cad-email')?.value.trim()    || '';
  const senha     = document.getElementById('cad-senha')?.value           || '';
  const confirmar = document.getElementById('cad-confirmar')?.value       || '';

  if (!nome) {
    setCampoEstado('cad-nome', 'cad-nome-erro', 'O nome é obrigatório.');
    ok = false;
  } else if (nome.length < 2) {
    setCampoEstado('cad-nome', 'cad-nome-erro', 'O nome deve ter ao menos 2 caracteres.');
    ok = false;
  } else {
    setCampoEstado('cad-nome', 'cad-nome-erro', '');
  }

  if (!email) {
    setCampoEstado('cad-email', 'cad-email-erro', 'O e-mail é obrigatório.');
    ok = false;
  } else if (!isEmailValido(email)) {
    setCampoEstado('cad-email', 'cad-email-erro', 'Digite um e-mail válido.');
    ok = false;
  } else {
    setCampoEstado('cad-email', 'cad-email-erro', '');
  }

  if (!senha) {
    setCampoEstado('cad-senha', 'cad-senha-erro', 'A senha é obrigatória.');
    ok = false;
  } else if (senha.length < 8) {
    setCampoEstado('cad-senha', 'cad-senha-erro', 'A senha deve ter pelo menos 8 caracteres.');
    ok = false;
  } else if (!/\d/.test(senha)) {
    setCampoEstado('cad-senha', 'cad-senha-erro', 'A senha deve conter ao menos um número.');
    ok = false;
  } else {
    setCampoEstado('cad-senha', 'cad-senha-erro', '');
  }

  if (!confirmar) {
    setCampoEstado('cad-confirmar', 'cad-confirmar-erro', 'Confirme a sua senha.');
    ok = false;
  } else if (confirmar !== senha) {
    setCampoEstado('cad-confirmar', 'cad-confirmar-erro', 'As senhas não conferem.');
    ok = false;
  } else {
    setCampoEstado('cad-confirmar', 'cad-confirmar-erro', '');
  }

  return ok;
}

/* ================================================================
   VALIDAÇÃO EM TEMPO REAL — LOGIN
================================================================ */

document.getElementById('login-email')?.addEventListener('blur', function () {
  const v = this.value.trim();
  if (!v)                setCampoEstado('login-email', 'login-email-erro', 'O e-mail é obrigatório.');
  else if (!isEmailValido(v)) setCampoEstado('login-email', 'login-email-erro', 'Digite um e-mail válido.');
  else                   setCampoEstado('login-email', 'login-email-erro', '');
});

document.getElementById('login-email')?.addEventListener('input', function () {
  if (!this.closest('.campo-grupo')?.classList.contains('estado-erro')) return;
  const v = this.value.trim();
  if (!v)            setCampoEstado('login-email', 'login-email-erro', 'O e-mail é obrigatório.');
  else if (isEmailValido(v)) setCampoEstado('login-email', 'login-email-erro', '');
  else               setCampoEstado('login-email', 'login-email-erro', 'Digite um e-mail válido.');
});

document.getElementById('login-senha')?.addEventListener('blur', function () {
  if (!this.value)              setCampoEstado('login-senha', 'login-senha-erro', 'A senha é obrigatória.');
  else if (this.value.length < 6) setCampoEstado('login-senha', 'login-senha-erro', 'A senha deve ter pelo menos 6 caracteres.');
  else                          setCampoEstado('login-senha', 'login-senha-erro', '');
});

document.getElementById('login-senha')?.addEventListener('input', function () {
  if (this.closest('.campo-grupo')?.classList.contains('estado-erro') && this.value.length >= 6) {
    setCampoEstado('login-senha', 'login-senha-erro', '');
  }
});

/* ================================================================
   VALIDAÇÃO EM TEMPO REAL — CADASTRO
================================================================ */

document.getElementById('cad-nome')?.addEventListener('blur', function () {
  const v = this.value.trim();
  if (!v)           setCampoEstado('cad-nome', 'cad-nome-erro', 'O nome é obrigatório.');
  else if (v.length < 2) setCampoEstado('cad-nome', 'cad-nome-erro', 'O nome deve ter ao menos 2 caracteres.');
  else              setCampoEstado('cad-nome', 'cad-nome-erro', '');
});

document.getElementById('cad-nome')?.addEventListener('input', function () {
  if (this.closest('.campo-grupo')?.classList.contains('estado-erro') && this.value.trim().length >= 2) {
    setCampoEstado('cad-nome', 'cad-nome-erro', '');
  }
});

document.getElementById('cad-email')?.addEventListener('blur', function () {
  const v = this.value.trim();
  if (!v)                setCampoEstado('cad-email', 'cad-email-erro', 'O e-mail é obrigatório.');
  else if (!isEmailValido(v)) setCampoEstado('cad-email', 'cad-email-erro', 'Digite um e-mail válido.');
  else                   setCampoEstado('cad-email', 'cad-email-erro', '');
});

document.getElementById('cad-email')?.addEventListener('input', function () {
  if (!this.closest('.campo-grupo')?.classList.contains('estado-erro')) return;
  const v = this.value.trim();
  if (!v)            setCampoEstado('cad-email', 'cad-email-erro', 'O e-mail é obrigatório.');
  else if (isEmailValido(v)) setCampoEstado('cad-email', 'cad-email-erro', '');
  else               setCampoEstado('cad-email', 'cad-email-erro', 'Digite um e-mail válido.');
});

document.getElementById('cad-senha')?.addEventListener('input', function () {
  atualizarForca(this.value);

  const grupo = this.closest('.campo-grupo');
  if (grupo?.classList.contains('estado-erro')) {
    if (!this.value) {
      setCampoEstado('cad-senha', 'cad-senha-erro', 'A senha é obrigatória.');
    } else if (this.value.length >= 8 && /\d/.test(this.value)) {
      setCampoEstado('cad-senha', 'cad-senha-erro', '');
    }
  }

  /* Re-valida confirmação em tempo real se já foi preenchida com erro */
  const confirmar = document.getElementById('cad-confirmar');
  const confGrupo = confirmar?.closest('.campo-grupo');
  if (confirmar?.value && confGrupo?.classList.contains('estado-erro') && confirmar.value === this.value) {
    setCampoEstado('cad-confirmar', 'cad-confirmar-erro', '');
  }
});

document.getElementById('cad-senha')?.addEventListener('blur', function () {
  const v = this.value;
  if (!v)              setCampoEstado('cad-senha', 'cad-senha-erro', 'A senha é obrigatória.');
  else if (v.length < 8)    setCampoEstado('cad-senha', 'cad-senha-erro', 'A senha deve ter pelo menos 8 caracteres.');
  else if (!/\d/.test(v))   setCampoEstado('cad-senha', 'cad-senha-erro', 'A senha deve conter ao menos um número.');
  else                 setCampoEstado('cad-senha', 'cad-senha-erro', '');

  /* Atualiza confirmação se já foi preenchida */
  const confirmar = document.getElementById('cad-confirmar');
  if (confirmar?.value) {
    if (confirmar.value !== v) setCampoEstado('cad-confirmar', 'cad-confirmar-erro', 'As senhas não conferem.');
    else                       setCampoEstado('cad-confirmar', 'cad-confirmar-erro', '');
  }
});

document.getElementById('cad-confirmar')?.addEventListener('input', function () {
  const senha = document.getElementById('cad-senha')?.value || '';
  if (!this.value) {
    const grupo = this.closest('.campo-grupo');
    grupo?.classList.remove('estado-erro', 'estado-ok');
    const erroEl = document.getElementById('cad-confirmar-erro');
    if (erroEl) erroEl.textContent = '';
    return;
  }
  if (this.value !== senha) {
    setCampoEstado('cad-confirmar', 'cad-confirmar-erro', 'As senhas não conferem.');
  } else {
    setCampoEstado('cad-confirmar', 'cad-confirmar-erro', '');
  }
});

document.getElementById('cad-confirmar')?.addEventListener('blur', function () {
  const senha = document.getElementById('cad-senha')?.value || '';
  if (!this.value)          setCampoEstado('cad-confirmar', 'cad-confirmar-erro', 'Confirme a sua senha.');
  else if (this.value !== senha) setCampoEstado('cad-confirmar', 'cad-confirmar-erro', 'As senhas não conferem.');
  else                      setCampoEstado('cad-confirmar', 'cad-confirmar-erro', '');
});

/* ================================================================
   LOGIN — via API real
================================================================ */
document.getElementById('btn-login')?.addEventListener('click', async () => {
  limparMsg('login-msg-geral');

  if (!validarCamposLogin()) {
    document.querySelector('#login-form-wrapper .campo-grupo.estado-erro input')?.focus();
    return;
  }

  const email = document.getElementById('login-email').value.trim();
  const senha = document.getElementById('login-senha').value;
  const csrf  = document.getElementById('csrf-login')?.value;

  setBtnLoading('btn-login', true);
  try {
    const resp = await fetch('/api/login', {
      method:  'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': csrf || '',
      },
      body: JSON.stringify({ email, senha }),
    });
    const data = await resp.json();

    if (data.ok) {
      setMsg('login-msg-geral', 'Login realizado! Redirecionando…', '#2e7d32');
      setTimeout(() => { window.location.href = data.redirect || '/perfil'; }, 800);
    } else {
      /* Mapeia mensagem do servidor para o campo correto */
      const msg = data.message || 'Erro ao fazer login.';
      if (resp.status === 401) {
        const msgMin = msg.toLowerCase();
        if (msgMin.includes('e-mail') || msgMin.includes('email') || msgMin.includes('usuário')) {
          setCampoEstado('login-email', 'login-email-erro', msg);
          document.getElementById('login-email')?.focus();
        } else if (msgMin.includes('senha')) {
          setCampoEstado('login-senha', 'login-senha-erro', msg);
          document.getElementById('login-senha')?.select();
        } else {
          setMsg('login-msg-geral', msg);
        }
      } else {
        setMsg('login-msg-geral', msg);
      }
      setBtnLoading('btn-login', false);
    }
  } catch {
    setMsg('login-msg-geral', 'Erro de conexão. Tente novamente.');
    setBtnLoading('btn-login', false);
  }
});

/* ================================================================
   CADASTRO — via API real
================================================================ */
document.getElementById('btn-cadastro')?.addEventListener('click', async () => {
  limparMsg('cadastro-msg-geral');

  if (!validarCamposCadastro()) {
    document.querySelector('#cadastro-form-wrapper .campo-grupo.estado-erro input')?.focus();
    return;
  }

  const nome      = document.getElementById('cad-nome').value.trim();
  const email     = document.getElementById('cad-email').value.trim();
  const senha     = document.getElementById('cad-senha').value;
  const confirmar = document.getElementById('cad-confirmar').value;
  const csrf      = document.getElementById('csrf-cadastro')?.value;

  setBtnLoading('btn-cadastro', true);
  try {
    const resp = await fetch('/api/cadastro', {
      method:  'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': csrf || '',
      },
      body: JSON.stringify({ nome, email, senha, confirmar }),
    });
    const data = await resp.json();

    if (data.ok) {
      setMsg('cadastro-msg-geral', 'Conta criada! Redirecionando…', '#2e7d32');
      setTimeout(() => { window.location.href = data.redirect || '/perfil'; }, 800);
    } else {
      const msg = data.message || 'Erro ao criar conta.';
      /* 409 Conflict = e-mail já cadastrado → mostra no campo de e-mail */
      if (resp.status === 409 || msg.toLowerCase().includes('e-mail') || msg.toLowerCase().includes('email')) {
        setCampoEstado('cad-email', 'cad-email-erro', msg);
        document.getElementById('cad-email')?.focus();
      } else {
        setMsg('cadastro-msg-geral', msg);
      }
      setBtnLoading('btn-cadastro', false);
    }
  } catch {
    setMsg('cadastro-msg-geral', 'Erro de conexão. Tente novamente.');
    setBtnLoading('btn-cadastro', false);
  }
});

/* ── Modal recuperar senha ───────────────────────────────── */
const modalSenha = document.getElementById('modal-senha');
document.getElementById('abrir-modal-senha')?.addEventListener('click', e => {
  e.preventDefault();
  modalSenha?.showModal();
  setTimeout(() => document.getElementById('rec-email')?.focus(), 50);
});
document.getElementById('fechar-modal')?.addEventListener('click', () => modalSenha?.close());
modalSenha?.addEventListener('click', e => {
  const r = modalSenha.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
    modalSenha.close();
});
