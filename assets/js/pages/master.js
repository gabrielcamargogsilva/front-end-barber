// assets/js/pages/master.js
// Página: pages/master/painel_master.html

document.addEventListener('DOMContentLoaded', () => {
    if (!requireMaster('../auth/login.html')) return;

    _initSidebarMaster();
    _renderNomeMaster();
    _carregarOverview();

    document.getElementById('form-nova-barbearia')?.addEventListener('submit', handleCriarBarbearia);
    document.getElementById('form-novo-admin')?.addEventListener('submit', handleCriarAdminBarbearia);
    document.getElementById('form-novo-plano')?.addEventListener('submit', handleCriarPlano);
});

// ─── Sidebar mobile ───────────────────────────────────────────────────────────

function _initSidebarMaster() {
    document.getElementById('btn-open-sidebar')?.addEventListener('click', () => {
        document.getElementById('sidebar')?.classList.remove('-translate-x-full');
        const ov = document.getElementById('sidebar-overlay');
        if (ov) { ov.classList.remove('opacity-0', 'pointer-events-none'); ov.classList.add('opacity-100'); }
    });
    document.getElementById('btn-close-sidebar')?.addEventListener('click', closeSidebarMaster);
    document.getElementById('sidebar-overlay')?.addEventListener('click', closeSidebarMaster);
    document.querySelectorAll('.master-tab-btn').forEach(btn => {
        btn.addEventListener('click', () => { if (window.innerWidth < 1024) closeSidebarMaster(); });
    });
}

function closeSidebarMaster() {
    document.getElementById('sidebar')?.classList.add('-translate-x-full');
    const ov = document.getElementById('sidebar-overlay');
    if (ov) { ov.classList.add('opacity-0', 'pointer-events-none'); ov.classList.remove('opacity-100'); }
}

function _renderNomeMaster() {
    const el = document.getElementById('master-user-name');
    if (el) el.textContent = getNome();
}

// ─── Tabs ─────────────────────────────────────────────────────────────────────

function switchMasterTab(tabId) {
    document.querySelectorAll('.master-tab-btn').forEach(btn => {
        btn.classList.remove('bg-brand-gold/10', 'text-brand-gold', 'border-brand-gold/20');
        btn.classList.add('text-gray-400', 'hover:bg-gray-800');
    });
    const activeBtn = document.getElementById(`tab-${tabId}`);
    if (activeBtn) {
        activeBtn.classList.remove('text-gray-400', 'hover:bg-gray-800');
        activeBtn.classList.add('bg-brand-gold/10', 'text-brand-gold', 'border-brand-gold/20');
    }
    document.querySelectorAll('.master-section').forEach(s => s.classList.add('hidden'));
    document.getElementById(`section-${tabId}`)?.classList.remove('hidden');

    if (tabId === 'overview')    _carregarOverview();
    if (tabId === 'barbearias')  _carregarBarbearias();
    if (tabId === 'planos')      _carregarPlanos();
}

// ─── Overview ─────────────────────────────────────────────────────────────────

async function _carregarOverview() {
    try {
        const data = await apiFetch('/master/overview');
        const el = id => document.getElementById(id);

        if (el('stat-total-barbearias'))   el('stat-total-barbearias').textContent   = data.total_barbearias;
        if (el('stat-barbearias-ativas'))  el('stat-barbearias-ativas').textContent  = data.barbearias_ativas;
        if (el('stat-barbearias-inativas'))el('stat-barbearias-inativas').textContent= data.barbearias_inativas;

        _renderDistribuicaoPlanos(data.distribuicao_planos);
    } catch (err) {
        showToast('Erro ao carregar overview: ' + err.message, 'error');
    }
}

function _renderDistribuicaoPlanos(dist) {
    const container = document.getElementById('distribuicao-planos');
    if (!container || !dist) return;
    const cores = { Free: 'bg-gray-500', Basic: 'bg-blue-500', Premium: 'bg-brand-gold' };
    container.innerHTML = dist.map(d => `
        <div class="flex items-center justify-between py-3 border-b border-gray-800/40 last:border-0">
            <div class="flex items-center gap-3">
                <div class="w-3 h-3 rounded-full ${cores[d.plano] || 'bg-gray-500'}"></div>
                <span class="text-sm text-white">${d.plano}</span>
            </div>
            <div class="flex items-center gap-3">
                <span class="text-2xl font-bold text-white">${d.total}</span>
                <span class="text-xs text-gray-500">barbearia${d.total !== 1 ? 's' : ''}</span>
            </div>
        </div>
    `).join('');
}

// ─── Barbearias ───────────────────────────────────────────────────────────────

async function _carregarBarbearias() {
    const tbody = document.getElementById('barbearias-list');
    if (!tbody) return;

    tbody.innerHTML = `<tr><td colspan="6" class="px-6 py-10 text-center text-gray-500">
        <i class="fa-solid fa-circle-notch fa-spin mr-2"></i>Carregando...
    </td></tr>`;

    try {
        const barbearias = await apiFetch('/master/barbearias');
        if (!barbearias.length) {
            tbody.innerHTML = `<tr><td colspan="6" class="px-6 py-10 text-center text-gray-500 italic">Nenhuma barbearia cadastrada.</td></tr>`;
            return;
        }
        tbody.innerHTML = barbearias.map(b => `
            <tr class="hover:bg-brand-dark/30 transition-colors border-b border-gray-800/30">
                <td class="px-4 md:px-6 py-3 text-sm" data-label="ID">
                    <span class="text-gray-400">#${b.id}</span>
                </td>
                <td class="px-4 md:px-6 py-3" data-label="Nome">
                    <div class="font-medium text-white text-sm">${b.nome}</div>
                    <div class="text-xs text-gray-500">/${b.slug}</div>
                </td>
                <td class="px-4 md:px-6 py-3 text-sm" data-label="Plano">
                    <span class="px-2 py-1 text-xs font-bold rounded-md bg-brand-gold/10 text-brand-gold">${b.plano}</span>
                </td>
                <td class="px-4 md:px-6 py-3 text-sm text-gray-400" data-label="Clientes">${b.total_clientes}</td>
                <td class="px-4 md:px-6 py-3 text-sm" data-label="Status">
                    <span class="px-2 py-1 text-xs font-bold rounded-md ${b.ativo ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'}">
                        ${b.ativo ? 'Ativa' : 'Inativa'}
                    </span>
                </td>
                <td class="px-4 md:px-6 py-3 text-right" data-label="Ações">
                    <div class="flex justify-end gap-2 flex-wrap">
                        <button onclick="abrirModalAdmin(${b.id}, '${b.nome}')"
                            class="px-3 py-1.5 rounded-lg bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 text-xs font-medium">
                            <i class="fa-solid fa-user-plus mr-1"></i>Admin
                        </button>
                        <button onclick="toggleBarbearia(${b.id}, ${!b.ativo})"
                            class="px-3 py-1.5 rounded-lg ${b.ativo ? 'bg-red-500/10 text-red-500 hover:bg-red-500/20' : 'bg-green-500/10 text-green-500 hover:bg-green-500/20'} text-xs font-medium">
                            ${b.ativo ? 'Desativar' : 'Ativar'}
                        </button>
                        <button onclick="abrirModalTrocarPlano(${b.id}, '${b.nome}', ${b.plano_id})"
                            class="px-3 py-1.5 rounded-lg bg-brand-gold/10 text-brand-gold hover:bg-brand-gold/20 text-xs font-medium">
                            Plano
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');

        // Popula select de barbearia no form de novo admin
        const select = document.getElementById('select-barbearia-admin');
        if (select) {
            select.innerHTML = `<option value="" disabled selected>Selecione a barbearia...</option>` +
                barbearias.map(b => `<option value="${b.id}">${b.nome}</option>`).join('');
        }
    } catch (err) {
        tbody.innerHTML = `<tr><td colspan="6" class="px-6 py-8 text-center text-red-400">${err.message}</td></tr>`;
    }
}

async function handleCriarBarbearia(e) {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    const originalHTML = btn.innerHTML;
    setLoadingBtn(btn, true, originalHTML);

    const nome     = document.getElementById('nova-barbearia-nome').value.trim();
    const slug     = document.getElementById('nova-barbearia-slug').value.trim().toLowerCase().replace(/\s+/g, '-');
    const plano_id = parseInt(document.getElementById('nova-barbearia-plano').value);

    try {
        await apiFetch('/master/barbearias', { method: 'POST', body: JSON.stringify({ nome, slug, plano_id }) });
        showToast(`Barbearia "${nome}" criada com sucesso!`);
        e.target.reset();
        _carregarBarbearias();
        fecharModal('modal-nova-barbearia');
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        setLoadingBtn(btn, false, originalHTML);
    }
}

async function toggleBarbearia(id, novoStatus) {
    const acao = novoStatus ? 'ativar' : 'desativar';
    if (!confirm(`Deseja ${acao} esta barbearia?`)) return;
    try {
        await apiFetch(`/master/barbearias/${id}`, { method: 'PUT', body: JSON.stringify({ ativo: novoStatus }) });
        showToast(`Barbearia ${novoStatus ? 'ativada' : 'desativada'}!`);
        _carregarBarbearias();
    } catch (err) { showToast(err.message, 'error'); }
}

// ─── Admins de barbearia ──────────────────────────────────────────────────────

let _barbeariaAdminAtual = null;

function abrirModalAdmin(barbeariaId, nome) {
    _barbeariaAdminAtual = barbeariaId;
    const label = document.getElementById('modal-admin-barbearia-nome');
    if (label) label.textContent = nome;
    _carregarAdminsDaBarbearia(barbeariaId);
    abrirModal('modal-novo-admin');
}

async function _carregarAdminsDaBarbearia(barbeariaId) {
    const lista = document.getElementById('admins-barbearia-list');
    if (!lista) return;
    lista.innerHTML = `<li class="text-gray-500 text-sm"><i class="fa-solid fa-circle-notch fa-spin mr-2"></i>Carregando...</li>`;
    try {
        const admins = await apiFetch(`/master/barbearias/${barbeariaId}/admins`);
        if (!admins.length) {
            lista.innerHTML = `<li class="text-gray-500 text-sm italic">Nenhum admin cadastrado.</li>`;
            return;
        }
        lista.innerHTML = admins.map(a => `
            <li class="flex items-center justify-between py-2 border-b border-gray-800/30 last:border-0">
                <div>
                    <div class="text-sm font-medium text-white">${a.nome}</div>
                    <div class="text-xs text-gray-500">${a.email}</div>
                </div>
                <button onclick="removerAdmin(${a.id})" class="p-1.5 rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500/20 text-xs">
                    <i class="fa-solid fa-trash-can"></i>
                </button>
            </li>
        `).join('');
    } catch (err) {
        lista.innerHTML = `<li class="text-red-400 text-sm">${err.message}</li>`;
    }
}

async function handleCriarAdminBarbearia(e) {
    e.preventDefault();
    if (!_barbeariaAdminAtual) return;
    const btn = e.target.querySelector('button[type="submit"]');
    const originalHTML = btn.innerHTML;
    setLoadingBtn(btn, true, originalHTML);

    const nome  = document.getElementById('novo-admin-nome').value.trim();
    const email = document.getElementById('novo-admin-email').value.trim().toLowerCase();
    const senha = document.getElementById('novo-admin-senha').value;

    try {
        await apiFetch(`/master/barbearias/${_barbeariaAdminAtual}/admins`, {
            method: 'POST',
            body: JSON.stringify({ nome, email, senha })
        });
        showToast(`Admin "${nome}" criado com sucesso!`);
        e.target.reset();
        _carregarAdminsDaBarbearia(_barbeariaAdminAtual);
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        setLoadingBtn(btn, false, originalHTML);
    }
}

async function removerAdmin(id) {
    if (!confirm('Remover este admin?')) return;
    try {
        await apiFetch(`/master/admins/${id}`, { method: 'DELETE' });
        showToast('Admin removido.');
        if (_barbeariaAdminAtual) _carregarAdminsDaBarbearia(_barbeariaAdminAtual);
    } catch (err) { showToast(err.message, 'error'); }
}

// ─── Troca de plano ───────────────────────────────────────────────────────────

let _barbeariaTrocarPlanoId = null;

async function abrirModalTrocarPlano(id, nome, planoAtualId) {
    _barbeariaTrocarPlanoId = id;
    const label = document.getElementById('modal-trocar-plano-nome');
    if (label) label.textContent = nome;

    // Popula select de planos
    const select = document.getElementById('select-novo-plano');
    if (select) {
        try {
            const planos = await apiFetch('/master/planos');
            select.innerHTML = planos.map(p =>
                `<option value="${p.id}" ${p.id === planoAtualId ? 'selected' : ''}>
                    ${p.nome} — R$ ${p.preco.toFixed(2).replace('.', ',')}
                </option>`
            ).join('');
        } catch (err) { showToast(err.message, 'error'); return; }
    }
    abrirModal('modal-trocar-plano');
}

async function confirmarTrocaPlano() {
    if (!_barbeariaTrocarPlanoId) return;
    const plano_id = parseInt(document.getElementById('select-novo-plano').value);
    try {
        await apiFetch(`/master/barbearias/${_barbeariaTrocarPlanoId}`, {
            method: 'PUT', body: JSON.stringify({ plano_id })
        });
        showToast('Plano atualizado!');
        fecharModal('modal-trocar-plano');
        _carregarBarbearias();
    } catch (err) { showToast(err.message, 'error'); }
}

// ─── Planos ───────────────────────────────────────────────────────────────────

async function _carregarPlanos() {
    const grid = document.getElementById('planos-grid');
    if (!grid) return;
    grid.innerHTML = `<div class="col-span-full py-10 text-center text-gray-500"><i class="fa-solid fa-circle-notch fa-spin mr-2"></i>Carregando...</div>`;
    try {
        const planos = await apiFetch('/master/planos');

        // Popula select de plano no form de nova barbearia
        const selectBarbearia = document.getElementById('nova-barbearia-plano');
        if (selectBarbearia) {
            selectBarbearia.innerHTML = `<option value="" disabled selected>Selecione o plano...</option>` +
                planos.map(p => `<option value="${p.id}">${p.nome} — R$ ${p.preco.toFixed(2).replace('.', ',')}</option>`).join('');
        }

        const icons = { free: 'fa-seedling', basic: 'fa-bolt', premium: 'fa-crown' };
        grid.innerHTML = planos.map(p => `
            <div class="glass-panel p-6 rounded-2xl border ${p.slug === 'premium' ? 'border-brand-gold/40' : 'border-gray-800/50'} flex flex-col gap-4">
                <div class="flex items-center justify-between">
                    <div class="flex items-center gap-3">
                        <div class="w-10 h-10 rounded-xl bg-brand-gold/10 text-brand-gold flex items-center justify-center">
                            <i class="fa-solid ${icons[p.slug] || 'fa-circle'} text-sm"></i>
                        </div>
                        <div>
                            <h3 class="font-bold text-white">${p.nome}</h3>
                            <p class="text-brand-gold text-sm font-medium">R$ ${p.preco.toFixed(2).replace('.', ',')} / mês</p>
                        </div>
                    </div>
                    <span class="text-xs px-2 py-1 rounded-full ${p.ativo ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'} font-semibold">
                        ${p.ativo ? 'Ativo' : 'Inativo'}
                    </span>
                </div>
                <ul class="space-y-1.5 text-sm">
                    ${_renderPermissaoItem('Agendamentos', p.permissoes.limite_agendamentos_mes ? `${p.permissoes.limite_agendamentos_mes}/mês` : 'Ilimitado', true)}
                    ${_renderPermissaoItem('Serviços', p.permissoes.limite_servicos ? `Até ${p.permissoes.limite_servicos}` : 'Ilimitado', true)}
                    ${_renderPermissaoItem('Histórico completo', '', p.permissoes.historico_agendamentos)}
                    ${_renderPermissaoItem('Dashboard de faturamento', '', p.permissoes.dashboard_faturamento)}
                    ${_renderPermissaoItem('Métricas de clientes', '', p.permissoes.dashboard_clientes)}
                    ${_renderPermissaoItem('Relatório de serviços', '', p.permissoes.relatorio_servicos)}
                </ul>
            </div>
        `).join('');
    } catch (err) {
        grid.innerHTML = `<div class="col-span-full text-center text-red-400 py-8">${err.message}</div>`;
    }
}

function _renderPermissaoItem(label, valor, ativo) {
    if (valor) {
        return `<li class="flex justify-between text-gray-400"><span>${label}</span><span class="text-white font-medium">${valor}</span></li>`;
    }
    return `<li class="flex items-center gap-2 ${ativo ? 'text-gray-300' : 'text-gray-600'}">
        <i class="fa-solid ${ativo ? 'fa-check text-green-500' : 'fa-xmark text-gray-700'} text-xs w-3"></i>
        ${label}
    </li>`;
}

async function handleCriarPlano(e) {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    const originalHTML = btn.innerHTML;
    setLoadingBtn(btn, true, originalHTML);

    const get     = id => document.getElementById(id);
    const checked = id => get(id)?.checked || false;
    const dados = {
        slug:                     get('plano-slug')?.value.trim().toLowerCase(),
        nome:                     get('plano-nome')?.value.trim(),
        preco:                    parseFloat(get('plano-preco')?.value || 0),
        limite_agendamentos_mes:  get('plano-limite-ag')?.value ? parseInt(get('plano-limite-ag').value) : null,
        limite_servicos:          get('plano-limite-srv')?.value ? parseInt(get('plano-limite-srv').value) : null,
        historico_agendamentos:   checked('plano-historico'),
        dashboard_faturamento:    checked('plano-faturamento'),
        dashboard_clientes:       checked('plano-clientes'),
        dashboard_metricas:       checked('plano-metricas'),
        relatorio_servicos:       checked('plano-relatorio'),
    };
    try {
        await apiFetch('/master/planos', { method: 'POST', body: JSON.stringify(dados) });
        showToast(`Plano "${dados.nome}" criado!`);
        e.target.reset();
        fecharModal('modal-novo-plano');
        _carregarPlanos();
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        setLoadingBtn(btn, false, originalHTML);
    }
}

// ─── Modais genéricos ─────────────────────────────────────────────────────────

function abrirModal(id) {
    const modal = document.getElementById(id);
    if (modal) { modal.classList.remove('hidden'); modal.classList.add('flex'); }
}

function fecharModal(id) {
    const modal = document.getElementById(id);
    if (modal) { modal.classList.add('hidden'); modal.classList.remove('flex'); }
}
