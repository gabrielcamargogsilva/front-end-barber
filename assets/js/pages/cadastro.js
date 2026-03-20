// assets/js/pages/cadastro.js

document.addEventListener('DOMContentLoaded', () => {
    const params = new URLSearchParams(window.location.search);
    const slug   = params.get('barbearia') || localStorage.getItem('barbearia_publica_slug');
    if (slug) localStorage.setItem('barbearia_publica_slug', slug);

    const barbeariaId = localStorage.getItem('barbearia_publica_id');

    const aviso = document.getElementById('aviso-sem-barbearia');
    const form  = document.getElementById('form-register');
    if (!barbeariaId) {
        if (aviso) aviso.classList.remove('hidden');
        if (form)  form.classList.add('opacity-50', 'pointer-events-none');
    }

    const telInput = form?.querySelector('input[name="telefone"]');
    if (telInput) telInput.addEventListener('input', () => applyPhoneMask(telInput));

    form?.addEventListener('submit', (e) => handleRegister(e, barbeariaId));
});

async function handleRegister(e, barbeariaId) {
    e.preventDefault();
    const btn  = e.target.querySelector('button[type="submit"]');
    const orig = btn.innerHTML;

    const nome     = e.target.querySelector('input[name="nome"]').value.trim();
    const email    = e.target.querySelector('input[name="email"]').value.trim().toLowerCase();
    const telefone = e.target.querySelector('input[name="telefone"]').value.trim();
    const senha    = e.target.querySelector('input[name="senha"]').value;

    if (!nome || !email || !telefone || !senha) { showToast('Preencha todos os campos.', 'error'); return; }
    if (!barbeariaId) { showToast('Link de cadastro inválido.', 'error'); return; }

    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Criando conta...';

    try {
        const res  = await fetch(API_BASE_URL + '/cadastro', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ nome, email, telefone, senha, barbearia_id: parseInt(barbeariaId) })
        });
        const data = await res.json();
        if (res.ok) {
            showToast('Conta criada! Redirecionando para o login...');
            const slug = localStorage.getItem('barbearia_publica_slug') || '';
            setTimeout(() => { window.location.href = 'login.html' + (slug ? `?barbearia=${slug}` : ''); }, 1500);
        } else {
            showToast(data.erro || 'Erro ao criar conta.', 'error');
            btn.disabled = false; btn.innerHTML = orig;
        }
    } catch (_) {
        showToast('Não foi possível conectar ao servidor.', 'error');
        btn.disabled = false; btn.innerHTML = orig;
    }
}
