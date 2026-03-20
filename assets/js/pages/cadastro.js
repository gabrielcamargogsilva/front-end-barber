// assets/js/pages/cadastro.js
// Página: pages/auth/cadastro.html
//
// Uso: cadastro.html?barbearia=1
// Cada barbearia compartilha seu link de cadastro com os clientes.
// Se não vier o parâmetro, tenta pegar do localStorage (salvo após visitar a página da barbearia).

document.addEventListener('DOMContentLoaded', () => {
    // Lê barbearia_id da URL (?barbearia=1) ou do localStorage
    const params       = new URLSearchParams(window.location.search);
    const barbeariaId  = params.get('barbearia') || localStorage.getItem('barbearia_publica_id');

    if (barbeariaId) {
        localStorage.setItem('barbearia_publica_id', barbeariaId);
    }

    // Mostra aviso se não tiver barbearia
    const aviso = document.getElementById('aviso-sem-barbearia');
    const form  = document.getElementById('form-register');
    if (!barbeariaId) {
        if (aviso) aviso.classList.remove('hidden');
        if (form)  form.classList.add('opacity-50', 'pointer-events-none');
    }

    form?.addEventListener('submit', (e) => handleRegister(e, barbeariaId));
});

async function handleRegister(e, barbeariaId) {
    e.preventDefault();
    const btn  = e.target.querySelector('button[type="submit"]');
    const orig = btn.innerHTML;

    const nome  = e.target.querySelector('input[type="text"]').value.trim();
    const email = e.target.querySelector('input[type="email"]').value.trim().toLowerCase();
    const senha = e.target.querySelector('input[type="password"]').value;

    if (!nome || !email || !senha) {
        showToast('Preencha todos os campos.', 'error');
        return;
    }

    if (!barbeariaId) {
        showToast('Link de cadastro inválido. Solicite um novo link à sua barbearia.', 'error');
        return;
    }

    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Criando conta...';

    try {
        const res  = await fetch(API_BASE_URL + '/cadastro', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ nome, email, senha, barbearia_id: parseInt(barbeariaId) })
        });
        const data = await res.json();

        if (res.ok) {
            showToast('Conta criada! Redirecionando para o login...');
            setTimeout(() => {
                window.location.href = 'login.html?barbearia=' + barbeariaId;
            }, 1500);
        } else {
            showToast(data.erro || 'Erro ao criar conta.', 'error');
            btn.disabled = false;
            btn.innerHTML = orig;
        }
    } catch (_) {
        showToast('Não foi possível conectar ao servidor.', 'error');
        btn.disabled = false;
        btn.innerHTML = orig;
    }
}
