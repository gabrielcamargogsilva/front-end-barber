// assets/js/pages/login.js
// Página: pages/auth/login.html

const BASE = 'http://127.0.0.1:5000'; // URL fixa — não depende de api.js

document.addEventListener('DOMContentLoaded', () => {
    // Lê o slug da URL (?barbearia=gois-barber) ou do localStorage
    // O index.html já resolveu slug→id e salvou barbearia_publica_id no localStorage
    const params = new URLSearchParams(window.location.search);
    const slug   = params.get('barbearia') || localStorage.getItem('barbearia_publica_slug');

    if (slug) {
        localStorage.setItem('barbearia_publica_slug', slug);

        // Atualiza o link "Criar conta" mantendo o slug visível na URL
        const linkCadastro = document.getElementById('link-cadastro');
        if (linkCadastro) {
            linkCadastro.href = `cadastro.html?barbearia=${slug}`;
        }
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
        const plano = localStorage.getItem('plano') || 'free';
        window.location.href = '../admin/painel_' + plano + '.html';
    } else {
        window.location.href = '../cliente/agendamento.html';
    }
}

async function _post(rota, corpo) {
    const res  = await fetch(BASE + rota, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(corpo)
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
            localStorage.setItem('token',     data.token);
            localStorage.setItem('user_nome', data.nome);
            localStorage.setItem('is_master', 'true');
            localStorage.setItem('is_admin',  'false');
            window.location.href = '../master/painel_master.html';
            return;
        }
    } catch (_) {}

    // 2. Admin de barbearia
    try {
        const { ok, data } = await _post('/login-admin', { email, senha });
        if (ok && data.token) {
            const plano = data.plano || 'basic';
            const planoValido = ['basic', 'premium', 'plus'].includes(plano) ? plano : 'basic';
            localStorage.setItem('token',        data.token);
            localStorage.setItem('user_nome',    data.nome);
            localStorage.setItem('is_admin',     'true');
            localStorage.setItem('is_master',    'false');
            localStorage.setItem('plano',        planoValido);
            localStorage.setItem('barbearia_id', data.barbearia_id || '');
            window.location.href = '../admin/painel_' + planoValido + '.html';
            return;
        }
    } catch (_) {}

    // 3. Cliente
    try {
        const { ok, data } = await _post('/login', { email, senha });
        if (ok && data.token) {
            localStorage.setItem('token',     data.token);
            localStorage.setItem('user_nome', data.nome);
            localStorage.setItem('is_admin',  'false');
            localStorage.setItem('is_master', 'false');
            window.location.href = '../cliente/agendamento.html';
            return;
        }
        showToast(data.erro || 'Credenciais inválidas.', 'error');
    } catch (_) {
        showToast('Não foi possível conectar ao servidor.', 'error');
    }

    btn.disabled = false;
    btn.innerHTML = orig;
}

async function handleGoogleLogin() {
    showToast('Login com Google em breve!', 'info');
}
