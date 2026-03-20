// assets/js/pages/login.js

const BASE = 'http://127.0.0.1:5000';

document.addEventListener('DOMContentLoaded', () => {
    const params = new URLSearchParams(window.location.search);
    const slug   = params.get('barbearia') || localStorage.getItem('barbearia_publica_slug');

    if (slug) {
        localStorage.setItem('barbearia_publica_slug', slug);
        const linkCadastro = document.getElementById('link-cadastro');
        if (linkCadastro) linkCadastro.href = `cadastro.html?barbearia=${slug}`;
    }

    if (localStorage.getItem('token')) {
        _redirecionarUsuarioLogado();
        return;
    }
    document.getElementById('form-login')?.addEventListener('submit', handleLogin);
    document.getElementById('btn-google')?.addEventListener('click', handleGoogleLogin);
});

function _redirecionarUsuarioLogado() {
    if (localStorage.getItem('is_master') === 'true') {
        window.location.href = '../master/painel_master.html';
    } else if (localStorage.getItem('is_admin') === 'true') {
        const plano = localStorage.getItem('plano') || 'basic';
        window.location.href = '../admin/painel_' + plano + '.html';
    } else {
        window.location.href = '../cliente/agendamento.html';
    }
}

async function _post(rota, corpo) {
    const res  = await fetch(BASE + rota, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo)
    });
    const data = await res.json();
    return { ok: res.ok, data };
}

async function handleLogin(e) {
    e.preventDefault();
    const btn   = e.target.querySelector('button[type="submit"]');
    const orig  = btn.innerHTML;
    const email = e.target.querySelector('input[type="email"]').value.trim().toLowerCase();
    const senha = e.target.querySelector('input[type="password"]').value;

    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Entrando...';

    // 1. Master
    try {
        const { ok, data } = await _post('/master/login', { email, senha });
        if (ok && data.token) {
            localStorage.setItem('token', data.token); localStorage.setItem('user_nome', data.nome);
            localStorage.setItem('is_master', 'true'); localStorage.setItem('is_admin', 'false');
            window.location.href = '../master/painel_master.html'; return;
        }
    } catch (_) {}

    // 2. Admin
    try {
        const { ok, data } = await _post('/login-admin', { email, senha });
        if (ok && data.token) {
            const plano = ['basic','premium','plus'].includes(data.plano) ? data.plano : 'basic';
            localStorage.setItem('token', data.token);   localStorage.setItem('user_nome', data.nome);
            localStorage.setItem('is_admin', 'true');    localStorage.setItem('is_master', 'false');
            localStorage.setItem('plano', plano);        localStorage.setItem('barbearia_id', data.barbearia_id || '');
            window.location.href = '../admin/painel_' + plano + '.html'; return;
        }
    } catch (_) {}

    // 3. Cliente
    try {
        const { ok, data } = await _post('/login', { email, senha });
        if (ok && data.token) {
            localStorage.setItem('token', data.token); localStorage.setItem('user_nome', data.nome);
            localStorage.setItem('is_admin', 'false'); localStorage.setItem('is_master', 'false');
            window.location.href = '../cliente/agendamento.html'; return;
        }
        showToast(data.erro || 'Credenciais inválidas.', 'error');
    } catch (_) { showToast('Não foi possível conectar ao servidor.', 'error'); }

    btn.disabled = false; btn.innerHTML = orig;
}

async function handleGoogleLogin() { showToast('Login com Google em breve!', 'info'); }
