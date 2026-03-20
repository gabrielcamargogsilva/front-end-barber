// assets/js/core/auth.js
// Responsabilidade única: gerenciar sessão, guards de rota e helpers de plano

// ─── Guardar sessão ───────────────────────────────────────────────────────────

function salvarSessao(data, isAdmin = false, isMaster = false) {
    localStorage.setItem('token',        data.token);
    localStorage.setItem('user_nome',    data.nome);
    localStorage.setItem('is_admin',     isAdmin);
    localStorage.setItem('is_master',    isMaster);
    if (data.plano)        localStorage.setItem('plano',        data.plano);
    if (data.barbearia_id) localStorage.setItem('barbearia_id', data.barbearia_id);
}

function limparSessao() {
    localStorage.clear();
}

function getNome()      { return localStorage.getItem('user_nome') || 'Usuário'; }
function getToken()     { return localStorage.getItem('token'); }
function getPlano()     { return localStorage.getItem('plano') || 'free'; }
function isLogado()     { return !!getToken(); }
function isAdmin()      { return localStorage.getItem('is_admin') === 'true'; }
function isMaster()     { return localStorage.getItem('is_master') === 'true'; }
function isPremium()    { return getPlano() === 'premium'; }
function isBasic()      { return ['basic', 'premium'].includes(getPlano()); }

// ─── Guards de rota ───────────────────────────────────────────────────────────
// Chame no topo de cada page script para proteger a rota

function requireLogin(redirectTo = '../../index.html') {
    if (!isLogado()) { window.location.href = redirectTo; return false; }
    return true;
}

function requireAdmin(redirectTo = '../auth/login.html') {
    if (!isLogado() || !isAdmin()) { window.location.href = redirectTo; return false; }
    return true;
}

function requireMaster(redirectTo = '../auth/login.html') {
    if (!isLogado() || !isMaster()) { window.location.href = redirectTo; return false; }
    return true;
}

// Redireciona admin para o painel do plano correto
function redirectAdminToPainel() {
    const plano = getPlano();
    const validos = ['basic', 'premium', 'plus'];
    const p = validos.includes(plano) ? plano : 'basic';
    window.location.href = '../admin/painel_' + p + '.html';
}

// ─── Utilitários de UI ────────────────────────────────────────────────────────

function applyPhoneMask(input) {
    let v = input.value.replace(/\D/g, '').substring(0, 11);
    if (v.length > 10)     v = v.replace(/^(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
    else if (v.length > 6) v = v.replace(/^(\d{2})(\d{4})(\d{0,4})/, '($1) $2-$3');
    else if (v.length > 2) v = v.replace(/^(\d{2})(\d{0,5})/, '($1) $2');
    else if (v.length > 0) v = v.replace(/^(\d*)/, '($1');
    input.value = v;
}

function togglePasswordVisibility(btn) {
    const input  = btn.closest('.password-wrapper').querySelector('input');
    const icon   = btn.querySelector('i');
    const hidden = input.type === 'password';
    input.type = hidden ? 'text' : 'password';
    icon.classList.toggle('fa-eye-slash', !hidden);
    icon.classList.toggle('fa-eye', hidden);
}

function setLoadingBtn(btn, loading, originalHTML) {
    btn.disabled  = loading;
    btn.innerHTML = loading
        ? '<i class="fa-solid fa-circle-notch fa-spin"></i> Aguarde...'
        : originalHTML;
}

// ─── Init utilitários globais ─────────────────────────────────────────────────

function replaceBarberName() {
    const nome = localStorage.getItem('barbearia_publica_nome') || 'Barbearia';
    
    // Substitui no título da página
    if (document.title.includes('Gois Barber')) {
        document.title = document.title.replace('Gois Barber', nome);
    } else if (document.title.includes('{nome_barbearia}')) {
        document.title = document.title.replace('{nome_barbearia}', nome);
    }

    // Substitui em todos os nós de texto do body
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
    let node;
    while(node = walk.nextNode()) {
        if (node.textContent.includes('{nome_barbearia}')) {
            node.textContent = node.textContent.replace(/{nome_barbearia}/g, nome);
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    // Substitui nomes dinâmicos
    replaceBarberName();

    document.querySelectorAll('.input-phone').forEach(input => {
        input.addEventListener('input', () => applyPhoneMask(input));
    });
    document.querySelectorAll('.password-toggle').forEach(btn => {
        btn.addEventListener('click', () => togglePasswordVisibility(btn));
    });
    document.querySelectorAll('[data-logout]').forEach(btn => {
        btn.addEventListener('click', () => { limparSessao(); window.location.href = btn.dataset.logout; });
    });
});
