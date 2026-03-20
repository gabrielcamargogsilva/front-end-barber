// assets/js/pages/admin.js
// Usado por: painel_free.html, painel_basic.html, painel_premium.html
// Cada painel inclui este script + ativa apenas as seções do seu plano

const CACHE_CLIENTES_KEY = 'cache_admin_clientes';
const CACHE_TOTAL_KEY    = 'cache_admin_clientes_total';

document.addEventListener('DOMContentLoaded', () => {
    if (!requireAdmin('../auth/login.html')) return;

    _initSidebar();
    _renderInfoSidebar();
    _initDataAtual();

    // Carrega dashboard inicial
    _carregarAgendamentos();

    // Forms
    document.getElementById('form-admin-config')?.addEventListener('submit', handleConfigSubmit);
    document.getElementById('form-service-modal')?.addEventListener('submit', handleServiceSubmit);
});

// ─── Sidebar mobile ───────────────────────────────────────────────────────────

function _initSidebar() {
    document.getElementById('btn-open-sidebar')?.addEventListener('click', () => {
        document.getElementById('sidebar').classList.remove('-translate-x-full');
        const ov = document.getElementById('sidebar-overlay');
        if (ov) { ov.classList.remove('opacity-0', 'pointer-events-none'); ov.classList.add('opacity-100'); }
    });
    document.getElementById('btn-close-sidebar')?.addEventListener('click', closeSidebar);
    document.getElementById('sidebar-overlay')?.addEventListener('click', closeSidebar);
    document.querySelectorAll('.admin-tab-btn').forEach(btn => {
        btn.addEventListener('click', () => { if (window.innerWidth < 1024) closeSidebar(); });
    });
}

function closeSidebar() {
    document.getElementById('sidebar')?.classList.add('-translate-x-full');
    const ov = document.getElementById('sidebar-overlay');
    if (ov) { ov.classList.add('opacity-0', 'pointer-events-none'); ov.classList.remove('opacity-100'); }
}

// ─── Info da sidebar ──────────────────────────────────────────────────────────

function _renderInfoSidebar() {
    const plano = getPlano();
    const nomes   = { free: 'FREE', basic: 'BASIC', premium: 'PREMIUM' };
    const classes = { free: 'plan-badge-free', basic: 'plan-badge-basic', premium: 'plan-badge-premium' };

    ['sidebar-plan-badge', 'topbar-plan-badge'].forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        el.textContent = nomes[plano] || plano.toUpperCase();
        el.className   = `plan-badge text-[10px] font-semibold px-2 py-0.5 rounded-full inline-block ${classes[plano] || ''}`;
    });

    const nameEl = document.getElementById('sidebar-user-name');
    if (nameEl) nameEl.textContent = getNome();

    // Mostra CTA de upgrade em planos menores
    const cta = document.getElementById('sidebar-upgrade-cta');
    if (cta && !isPremium()) cta.classList.remove('hidden');
}

function _initDataAtual() {
    const el = document.getElementById('current-date');
    if (el) el.textContent = new Date().toLocaleDateString('pt-BR');
}

// ─── Tabs ─────────────────────────────────────────────────────────────────────

function switchTab(tabId) {
    document.querySelectorAll('.admin-tab-btn').forEach(btn => {
        btn.classList.remove('bg-brand-gold/10', 'text-brand-gold', 'border-brand-gold/20');
        btn.classList.add('text-gray-400', 'hover:bg-gray-800');
    });
    const activeBtn = document.getElementById(`tab-${tabId}`);
    if (activeBtn) {
        activeBtn.classList.remove('text-gray-400', 'hover:bg-gray-800');
        activeBtn.classList.add('bg-brand-gold/10', 'text-brand-gold', 'border-brand-gold/20');
    }
    document.querySelectorAll('.admin-section').forEach(s => s.classList.add('hidden'));
    document.getElementById(`section-${tabId}`)?.classList.remove('hidden');

    if (tabId === 'agendamentos')  _carregarAgendamentos();
    if (tabId === 'servicos')      _carregarServicos();
    if (tabId === 'clientes')      carregarClientes();
    if (tabId === 'configuracoes') _carregarConfig();
    if (tabId === 'faturamento')   _carregarFaturamento();
    if (tabId === 'metricas')      _carregarMetricas();
}

// ─── Agendamentos ─────────────────────────────────────────────────────────────

async function _carregarAgendamentos() {
    const tbody = document.getElementById('admin-appointments-list');
    if (!tbody) return;

    tbody.innerHTML = `<tr><td colspan="5" class="px-6 py-10 text-center text-gray-500">
        <i class="fa-solid fa-circle-notch fa-spin mr-2"></i>Carregando...
    </td></tr>`;

    try {
        const agendamentos = await apiFetch('/admin/agendamentos');

        // Badge de plano free (só hoje)
        const badge = document.getElementById('historico-badge');
        if (badge && getPlano() === 'free') badge.classList.remove('hidden');

        // Stat básico: agendamentos hoje
        const hoje  = new Date().toLocaleDateString('pt-BR').split('/').join('-');
        const count = agendamentos.filter(a => a.data_hora.includes(hoje)).length;
        const statEl = document.getElementById('stat-appointments-today');
        if (statEl) statEl.textContent = count;

        if (!agendamentos.length) {
            tbody.innerHTML = `<tr><td colspan="5" class="px-6 py-10 text-center text-gray-500 italic">Nenhum agendamento.</td></tr>`;
            return;
        }

        const statusColors = {
            pendente:    'bg-brand-gold/10 text-brand-gold',
            confirmado:  'bg-blue-400/10 text-blue-400',
            cancelado:   'bg-red-500/10 text-red-500',
            'concluído': 'bg-green-500/10 text-green-500'
        };

        tbody.innerHTML = agendamentos.map(a => `
            <tr class="hover:bg-brand-dark/30 transition-colors border-b border-gray-800/30">
                <td class="px-4 md:px-6 py-3 md:py-4" data-label="Cliente">
                    <div class="font-medium text-white text-sm">${a.cliente}</div>
                    <div class="text-xs text-gray-500">${a.email}</div>
                </td>
                <td class="px-4 md:px-6 py-3 md:py-4 text-gray-300 text-sm" data-label="Serviço">${a.servico}</td>
                <td class="px-4 md:px-6 py-3 md:py-4 text-gray-300 text-sm" data-label="Horário">${a.data_hora}</td>
                <td class="px-4 md:px-6 py-3 md:py-4" data-label="Status">
                    <span class="px-2 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md ${statusColors[a.status] || 'bg-gray-800 text-gray-400'}">
                        ${a.status}
                    </span>
                </td>
                <td class="px-4 md:px-6 py-3 md:py-4 text-right" data-label="Ações">
                    <div class="flex justify-end gap-2">
                        ${a.status !== 'confirmado' && a.status !== 'cancelado' ? `
                            <button onclick="adminConfirmarAgendamento(${a.id})" class="p-2 rounded-lg bg-green-500/10 text-green-500 hover:bg-green-500/20" title="Confirmar">
                                <i class="fa-solid fa-check text-xs"></i>
                            </button>
                            <button onclick="adminCancelarAgendamento(${a.id})" class="p-2 rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500/20" title="Cancelar">
                                <i class="fa-solid fa-xmark text-xs"></i>
                            </button>` : ''}
                    </div>
                </td>
            </tr>
        `).join('');
    } catch (err) {
        tbody.innerHTML = `<tr><td colspan="5" class="px-6 py-8 text-center text-red-400">${err.message}</td></tr>`;
    }
}

async function adminConfirmarAgendamento(id) {
    try {
        await apiFetch('/admin/mudar-status', { method: 'PATCH', body: JSON.stringify({ agendamento_id: id, status: 'confirmado' }) });
        showToast('Agendamento confirmado!');
        _carregarAgendamentos();
    } catch (err) { showToast(err.message, 'error'); }
}

async function adminCancelarAgendamento(id) {
    if (!confirm('Cancelar este agendamento?')) return;
    try {
        await apiFetch('/admin/cancelar-agendamento', { method: 'PATCH', body: JSON.stringify({ agendamento_id: id }) });
        showToast('Agendamento cancelado!');
        _carregarAgendamentos();
    } catch (err) { showToast(err.message, 'error'); }
}

// ─── Serviços ─────────────────────────────────────────────────────────────────

async function _carregarServicos() {
    const grid = document.getElementById('admin-services-grid');
    if (!grid) return;
    grid.innerHTML = `<div class="col-span-full py-10 text-center text-gray-500"><i class="fa-solid fa-circle-notch fa-spin mr-2"></i>Carregando...</div>`;
    try {
        const services = await apiFetch('/servicos');
        if (!services.length) {
            grid.innerHTML = `<div class="col-span-full py-10 text-center text-gray-500 italic">Nenhum serviço cadastrado.</div>`;
            return;
        }
        grid.innerHTML = services.map(s => `
            <div class="glass-panel p-5 rounded-2xl border border-gray-800/50 flex flex-col justify-between">
                <div>
                    <h4 class="text-base font-bold text-white mb-1">${s.nome}</h4>
                    <p class="text-brand-gold font-medium">R$ ${Number(s.valor).toFixed(2).replace('.', ',')}</p>
                </div>
                <div class="flex gap-3 mt-5">
                    <button onclick="openServiceModal(${s.id}, '${s.nome}', ${s.valor})" class="flex-1 py-2 rounded-lg bg-gray-800 text-gray-300 hover:text-white text-sm font-medium">Editar</button>
                    <button onclick="deleteService(${s.id})" class="p-2 rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500/20">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </div>
            </div>
        `).join('');
    } catch (err) { showToast(err.message, 'error'); }
}

function openServiceModal(id = null, nome = '', valor = '') {
    document.getElementById('modal-service-title').textContent = id ? 'Editar Serviço' : 'Novo Serviço';
    document.getElementById('service-id').value    = id || '';
    document.getElementById('service-nome').value  = nome;
    document.getElementById('service-valor').value = valor;
    const modal = document.getElementById('service-modal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
}

function closeServiceModal() {
    const modal = document.getElementById('service-modal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

async function handleServiceSubmit(e) {
    e.preventDefault();
    const id    = document.getElementById('service-id').value;
    const nome  = document.getElementById('service-nome').value;
    const valor = parseFloat(document.getElementById('service-valor').value);
    try {
        if (id) {
            await apiFetch(`/admin/servicos/${id}`, { method: 'PUT', body: JSON.stringify({ nome, valor }) });
        } else {
            await apiFetch('/admin/servicos', { method: 'POST', body: JSON.stringify({ nome, valor }) });
        }
        closeServiceModal();
        _carregarServicos();
        showToast('Serviço salvo!');
    } catch (err) { showToast(err.message, 'error'); }
}

async function deleteService(id) {
    if (!confirm('Excluir este serviço?')) return;
    try {
        await apiFetch(`/admin/servicos/${id}`, { method: 'DELETE' });
        showToast('Serviço removido.');
        _carregarServicos();
    } catch (err) { showToast(err.message, 'error'); }
}

// ─── Clientes — cache inteligente ─────────────────────────────────────────────

async function carregarClientes() {
    const list = document.getElementById('admin-customers-list');
    if (!list) return;

    const cachedRaw   = localStorage.getItem(CACHE_CLIENTES_KEY);
    const cachedTotal = parseInt(localStorage.getItem(CACHE_TOTAL_KEY) ?? '-1', 10);

    if (cachedRaw) {
        _renderClientes(JSON.parse(cachedRaw));
    } else {
        list.innerHTML = `<tr><td colspan="3" class="px-6 py-10 text-center text-gray-500">
            <i class="fa-solid fa-circle-notch fa-spin mr-2"></i>Carregando...
        </td></tr>`;
    }

    try {
        const usuarios = await apiFetch('/admin/usuario');
        if (usuarios.length !== cachedTotal) {
            localStorage.setItem(CACHE_CLIENTES_KEY, JSON.stringify(usuarios));
            localStorage.setItem(CACHE_TOTAL_KEY, String(usuarios.length));
            _renderClientes(usuarios);
            if (cachedTotal >= 0) showToast('Lista de clientes atualizada!', 'info');
        }
    } catch (err) {
        if (!cachedRaw) showToast(err.message, 'error');
    }
}

function _renderClientes(lista) {
    const list = document.getElementById('admin-customers-list');
    if (!list) return;
    if (!lista.length) {
        list.innerHTML = `<tr><td colspan="3" class="px-6 py-10 text-center text-gray-500 italic">Nenhum cliente.</td></tr>`;
        return;
    }
    list.innerHTML = lista.map(c => `
        <tr class="hover:bg-brand-dark/20 transition-colors border-b border-gray-800/30">
            <td class="px-4 md:px-6 py-3 text-gray-400 text-sm" data-label="ID">#${c.id}</td>
            <td class="px-4 md:px-6 py-3 font-medium text-white text-sm" data-label="Nome">${c.nome}</td>
            <td class="px-4 md:px-6 py-3 text-gray-400 text-sm" data-label="Email">${c.email}</td>
        </tr>
    `).join('');
}

// ─── Faturamento (premium) ────────────────────────────────────────────────────

async function _carregarFaturamento() {
    try {
        const [fat, cli, met, srv] = await Promise.all([
            apiFetch('/admin/faturamento'),
            apiFetch('/admin/metricas/clientes'),
            apiFetch('/admin/metricas'),
            apiFetch('/admin/metricas/servicos'),
        ]);

        const el = id => document.getElementById(id);

        // Cards de stats
        if (el('stat-revenue'))         el('stat-revenue').textContent         = `R$ ${fat.total_faturado.toFixed(2).replace('.', ',')}`;
        if (el('stat-new-clients'))      el('stat-new-clients').textContent      = cli.novos_ultimos_30_dias;
        if (el('stat-total-clients'))    el('stat-total-clients').textContent    = cli.total_clientes;
        if (el('stat-completion-rate'))  el('stat-completion-rate').textContent  = `${met.taxa_conclusao}%`;
        if (el('stat-cancelados'))       el('stat-cancelados').textContent       = met.cancelados;

        // Gráfico simples de faturamento mensal
        _renderFaturamentoMensal(fat.faturamento_mensal);

        // Ranking de serviços
        _renderRankingServicos(srv.ranking_servicos);

    } catch (err) {
        showToast('Erro ao carregar métricas: ' + err.message, 'error');
    }
}

function _renderFaturamentoMensal(dados) {
    const container = document.getElementById('chart-faturamento-mensal');
    if (!container || !dados?.length) return;

    const max = Math.max(...dados.map(d => d.total), 1);
    container.innerHTML = dados.map(d => {
        const pct = Math.round((d.total / max) * 100);
        const mes = d.mes.split('-').reverse().join('/');
        return `
            <div class="flex items-end gap-2">
                <div class="text-xs text-gray-500 w-14 text-right flex-shrink-0">${mes}</div>
                <div class="flex-1 bg-gray-800 rounded-full h-5 overflow-hidden">
                    <div class="h-full bg-brand-gold rounded-full transition-all" style="width:${pct}%"></div>
                </div>
                <div class="text-xs text-gray-300 w-20 flex-shrink-0">R$ ${d.total.toFixed(0)}</div>
            </div>
        `;
    }).join('');
}

function _renderRankingServicos(ranking) {
    const container = document.getElementById('ranking-servicos');
    if (!container || !ranking?.length) return;
    container.innerHTML = ranking.slice(0, 5).map((r, i) => `
        <div class="flex items-center justify-between py-2 border-b border-gray-800/40 last:border-0">
            <div class="flex items-center gap-3">
                <span class="w-6 h-6 rounded-full bg-brand-gold/10 text-brand-gold text-xs flex items-center justify-center font-bold">${i + 1}</span>
                <span class="text-sm text-white">${r.servico}</span>
            </div>
            <span class="text-sm text-gray-400">${r.total}x</span>
        </div>
    `).join('');
}

// ─── Métricas (premium) ───────────────────────────────────────────────────────

async function _carregarMetricas() {
    // Métricas são carregadas junto com faturamento
    // Esta função é um alias para manter consistência nas tabs
    await _carregarFaturamento();
}

// ─── Configurações ────────────────────────────────────────────────────────────

/**
 * Gera o link público da barbearia a partir do barbearia_id salvo no localStorage.
 * O link aponta para o index.html com ?barbearia=ID — a partir daí o cliente
 * navega por login, cadastro e agendamento mantendo sempre o contexto da barbearia.
 *
 * Estrutura de URLs geradas:
 *   index.html?barbearia=3
 *   pages/auth/login.html?barbearia=3
 *   pages/auth/cadastro.html?barbearia=3
 *   pages/cliente/agendamento.html  (barbearia_id lido do localStorage)
 */
function _gerarLinkBarbearia(slug) {
    if (!slug) return null;

    // Base URL do projeto. Troque pelo domínio real quando for para produção.
    // Estrutura esperada:
    //   localhost:5500/
    //   ├── index.html
    //   └── pages/
    //       ├── auth/login.html
    //       ├── auth/cadastro.html
    //       └── cliente/agendamento.html
    const BASE_URL = 'http://localhost:5500';

    return `${BASE_URL}/index.html?barbearia=${slug}`;
}

async function _carregarConfig() {
    try {
        const config = await apiFetch('/admin/configuracao');
        const set = (id, val) => { const el = document.getElementById(id); if (el) el.value = val || ''; };
        set('config-nome',              config.nome_barbearia);
        set('config-contato',           config.contato);
        set('config-endereco',          config.endereco);
        set('config-inicio',            config.horario_inicio);
        set('config-final',             config.horario_final);
        set('config-intervalo-inicio',  config.inicio_intervalo);
        set('config-intervalo-final',   config.final_intervalo);
        set('config-duracao',           config.duracao_minutos || 60);

        // Renderiza o card com o link da barbearia usando o slug
        _renderUrlCard(_gerarLinkBarbearia(config.slug));
    } catch (err) { showToast('Erro ao carregar configurações.', 'error'); }
}

/**
 * Injeta (ou atualiza) o card de link público da barbearia na seção de configurações.
 * Se já existir #config-url-card no HTML, apenas atualiza o valor.
 * Caso contrário, cria e insere dinamicamente antes do botão de submit.
 *
 * O card exibe links para:
 *   • Index da barbearia   → index.html?barbearia=ID
 *   • Login                → pages/auth/login.html?barbearia=ID
 *   • Cadastro             → pages/auth/cadastro.html?barbearia=ID
 */
function _renderUrlCard(linkBase) {
    // Se o card já existe, apenas atualiza
    const existing = document.getElementById('config-url-card');
    if (existing) {
        _atualizarUrlCard(linkBase);
        return;
    }

    const form = document.getElementById('form-admin-config');
    if (!form) return;

    // Deriva os links específicos a partir do link base (index.html?barbearia=ID)
    const { linkIndex, linkLogin, linkCadastro } = _derivarLinks(linkBase);

    const card = document.createElement('div');
    card.id        = 'config-url-card';
    card.className = 'mt-6 rounded-2xl border border-gray-800 bg-brand-dark/40 p-5 space-y-4';
    card.innerHTML = `
        <!-- Cabeçalho -->
        <div class="flex items-center gap-3">
            <div class="w-9 h-9 rounded-xl bg-brand-gold/10 flex items-center justify-center flex-shrink-0">
                <i class="fa-solid fa-link text-brand-gold text-sm"></i>
            </div>
            <div>
                <h3 class="text-sm font-semibold text-white leading-tight">Links da barbearia</h3>
                <p class="text-xs text-gray-500 mt-0.5">Compartilhe com seus clientes</p>
            </div>
        </div>

        <!-- Link principal (index) -->
        <div>
            <label class="text-xs text-gray-500 font-medium uppercase tracking-wider mb-1.5 block">
                <i class="fa-solid fa-house mr-1"></i>Link principal
            </label>
            <div class="flex items-center gap-2 bg-gray-900/60 border border-gray-700 rounded-xl px-3 py-2.5">
                <i class="fa-solid fa-globe text-gray-500 text-xs flex-shrink-0"></i>
                <input id="url-index" type="url" readonly value="${linkIndex || ''}"
                    class="flex-1 bg-transparent text-sm text-gray-300 outline-none truncate select-all cursor-default"
                    placeholder="Indisponível"/>
                <button type="button" onclick="_copiarUrl('url-index')"
                    class="text-gray-500 hover:text-brand-gold transition-colors flex-shrink-0 ml-1" title="Copiar">
                    <i class="fa-regular fa-copy text-xs"></i>
                </button>
            </div>
        </div>

        <!-- Link de login -->
        <div>
            <label class="text-xs text-gray-500 font-medium uppercase tracking-wider mb-1.5 block">
                <i class="fa-solid fa-right-to-bracket mr-1"></i>Link de login
            </label>
            <div class="flex items-center gap-2 bg-gray-900/60 border border-gray-700 rounded-xl px-3 py-2.5">
                <i class="fa-solid fa-key text-gray-500 text-xs flex-shrink-0"></i>
                <input id="url-login" type="url" readonly value="${linkLogin || ''}"
                    class="flex-1 bg-transparent text-sm text-gray-300 outline-none truncate select-all cursor-default"
                    placeholder="Indisponível"/>
                <button type="button" onclick="_copiarUrl('url-login')"
                    class="text-gray-500 hover:text-brand-gold transition-colors flex-shrink-0 ml-1" title="Copiar">
                    <i class="fa-regular fa-copy text-xs"></i>
                </button>
            </div>
        </div>

        <!-- Link de cadastro -->
        <div>
            <label class="text-xs text-gray-500 font-medium uppercase tracking-wider mb-1.5 block">
                <i class="fa-solid fa-user-plus mr-1"></i>Link de cadastro
            </label>
            <div class="flex items-center gap-2 bg-gray-900/60 border border-gray-700 rounded-xl px-3 py-2.5">
                <i class="fa-solid fa-user text-gray-500 text-xs flex-shrink-0"></i>
                <input id="url-cadastro" type="url" readonly value="${linkCadastro || ''}"
                    class="flex-1 bg-transparent text-sm text-gray-300 outline-none truncate select-all cursor-default"
                    placeholder="Indisponível"/>
                <button type="button" onclick="_copiarUrl('url-cadastro')"
                    class="text-gray-500 hover:text-brand-gold transition-colors flex-shrink-0 ml-1" title="Copiar">
                    <i class="fa-regular fa-copy text-xs"></i>
                </button>
            </div>
        </div>

        <!-- Ações globais -->
        <div class="flex flex-wrap gap-2 pt-1">
            <button type="button" onclick="_copiarUrl('url-index')"
                class="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-brand-gold/10 text-brand-gold hover:bg-brand-gold/20 transition-colors">
                <i class="fa-regular fa-copy"></i> Copiar link principal
            </button>
            <a id="btn-abrir-barbearia" href="${linkIndex || '#'}" target="_blank" rel="noopener"
                class="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-gray-800 text-gray-300 hover:bg-gray-700 transition-colors ${linkIndex ? '' : 'pointer-events-none opacity-40'}">
                <i class="fa-solid fa-arrow-up-right-from-square"></i> Abrir
            </a>
            <button type="button" id="btn-compartilhar-link"
                class="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-gray-800 text-gray-300 hover:bg-gray-700 transition-colors ${linkIndex ? '' : 'pointer-events-none opacity-40'}">
                <i class="fa-solid fa-share-nodes"></i> Compartilhar
            </button>
        </div>
    `;

    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn ? form.insertBefore(card, submitBtn) : form.appendChild(card);

    // Bind do botão compartilhar
    document.getElementById('btn-compartilhar-link')?.addEventListener('click', () => {
        const url = document.getElementById('url-index')?.value;
        if (!url) return;
        if (navigator.share) {
            navigator.share({ title: 'Agende seu horário', url }).catch(() => {});
        } else {
            _copiarUrl('url-index');
            showToast('Link copiado! (compartilhamento não suportado neste navegador)', 'info');
        }
    });
}

/** Atualiza os valores dos inputs quando o card já está renderizado. */
function _atualizarUrlCard(linkBase) {
    const { linkIndex, linkLogin, linkCadastro } = _derivarLinks(linkBase);
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.value = val || ''; };
    set('url-index',   linkIndex);
    set('url-login',   linkLogin);
    set('url-cadastro', linkCadastro);
    const abrirBtn = document.getElementById('btn-abrir-barbearia');
    if (abrirBtn && linkIndex) abrirBtn.href = linkIndex;
}

/**
 * A partir do link base (index.html?barbearia=ID), deriva os links específicos
 * para login e cadastro, respeitando o caminho relativo do projeto.
 */
function _derivarLinks(linkBase) {
    if (!linkBase) return { linkIndex: null, linkLogin: null, linkCadastro: null };

    // linkBase ex: https://origin/projeto/index.html?barbearia=3
    const url          = new URL(linkBase);
    const barbeariaId  = url.searchParams.get('barbearia');
    const raizPath     = url.pathname.replace(/\/index\.html$/, ''); // /projeto

    const linkIndex    = linkBase;
    const linkLogin    = `${url.origin}${raizPath}/pages/auth/login.html?barbearia=${barbeariaId}`;
    const linkCadastro = `${url.origin}${raizPath}/pages/auth/cadastro.html?barbearia=${barbeariaId}`;

    return { linkIndex, linkLogin, linkCadastro };
}

/** Copia o valor de um input pelo ID e exibe toast de confirmação. */
async function _copiarUrl(inputId) {
    const val = document.getElementById(inputId)?.value;
    if (!val) { showToast('Nenhuma URL disponível.', 'error'); return; }
    try {
        await navigator.clipboard.writeText(val);
    } catch {
        // Fallback para navegadores sem suporte a clipboard API
        const tmp = document.createElement('input');
        tmp.value = val;
        document.body.appendChild(tmp);
        tmp.select();
        document.execCommand('copy');
        tmp.remove();
    }
    showToast('Link copiado!');
}

async function handleConfigSubmit(e) {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    const originalHTML = btn.innerHTML;
    setLoadingBtn(btn, true, originalHTML);

    const get = id => document.getElementById(id)?.value || '';
    const dados = {
        nome_barbearia:   get('config-nome'),
        contato:          get('config-contato'),
        endereco:         get('config-endereco'),
        horario_inicio:   get('config-inicio'),
        horario_final:    get('config-final'),
        inicio_intervalo: get('config-intervalo-inicio'),
        final_intervalo:  get('config-intervalo-final'),
        duracao_minutos:  parseInt(get('config-duracao')) || 60,
    };
    try {
        await apiFetch('/admin/configuracao', { method: 'PUT', body: JSON.stringify(dados) });
        showToast('Configurações atualizadas!');
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        setLoadingBtn(btn, false, originalHTML);
    }
}
