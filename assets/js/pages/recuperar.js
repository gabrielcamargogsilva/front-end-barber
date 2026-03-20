// assets/js/pages/recuperar.js
// Páginas: pages/auth/esqueci_senha.html e pages/auth/redefinir_senha.html

document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('form-forgot-password')?.addEventListener('submit', handleForgotSend);
    document.getElementById('form-reset-password')?.addEventListener('submit', handleResetSubmit);
});

async function handleForgotSend(e) {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    const originalHTML = btn.innerHTML;
    const email = document.getElementById('email').value.trim().toLowerCase();

    if (!email) { showToast('Informe seu e-mail.', 'error'); return; }

    setLoadingBtn(btn, true, originalHTML);

    try {
        await apiFetch('/recuperar-senha', { method: 'POST', body: JSON.stringify({ email }) });
        showToast('Se o e-mail existir, você receberá o código em breve.');
        setTimeout(() => window.location.href = 'redefinir_senha.html', 2000);
    } catch (err) {
        showToast(err.message, 'error');
        setLoadingBtn(btn, false, originalHTML);
    }
}

async function handleResetSubmit(e) {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    const originalHTML = btn.innerHTML;

    const email      = document.getElementById('reset-email').value.trim().toLowerCase();
    const codigo     = document.getElementById('reset-code').value.trim();
    const nova_senha = document.getElementById('reset-new-password').value;
    const confirma   = document.getElementById('reset-confirm-password').value;

    if (nova_senha !== confirma) { showToast('As senhas não coincidem!', 'error'); return; }
    if (codigo.length < 6)       { showToast('O código deve ter 6 dígitos!', 'error'); return; }

    setLoadingBtn(btn, true, originalHTML);

    try {
        await apiFetch('/redefinir-senha', { method: 'POST', body: JSON.stringify({ email, codigo, nova_senha }) });
        showToast('Senha redefinida! Faça login.');
        setTimeout(() => window.location.href = 'login.html', 1500);
    } catch (err) {
        showToast(err.message, 'error');
        setLoadingBtn(btn, false, originalHTML);
    }
}
