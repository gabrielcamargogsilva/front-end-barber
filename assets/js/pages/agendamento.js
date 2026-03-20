// assets/js/pages/agendamento.js
// Página: pages/cliente/agendamento.html

// ─── Cache de serviços selecionados ──────────────────────────────────────────
let selectedServices = [];

document.addEventListener('DOMContentLoaded', () => {
    if (!requireLogin('../../index.html')) return;

    _renderNomeUsuario();
    _carregarInfoBarbearia();
    _carregarServicos();
    _carregarMeusAgendamentos();
    _initFormAgendamento();
});

// ─── UI helpers ───────────────────────────────────────────────────────────────

function _renderNomeUsuario() {
    const el = document.querySelector('[data-user-name]');
    if (el) el.textContent = `Olá, ${getNome()}`;
}

// ─── Info da barbearia ────────────────────────────────────────────────────────

async function _carregarInfoBarbearia() {
    const barbeariaId = localStorage.getItem('barbearia_publica_id')
                     || localStorage.getItem('barbearia_id');
    if (!barbeariaId) return;

    try {
        const info = await apiFetch(`/barbearia/info?barbearia_id=${barbeariaId}`);

        // Nome da barbearia no header
        const nomeEl = document.getElementById('barbearia-nome');
        if (nomeEl && info.nome) nomeEl.textContent = info.nome;

        // Endereço
        const endEl = document.getElementById('barbearia-endereco');
        if (endEl) {
            if (info.endereco) {
                endEl.textContent = info.endereco;
                endEl.parentElement?.classList.remove('hidden');
            }
        }

        // Contato
        const contEl = document.getElementById('barbearia-contato');
        if (contEl) {
            if (info.contato) {
                contEl.textContent = info.contato;
                contEl.parentElement?.classList.remove('hidden');
            }
        }

        // Horário
        const horEl = document.getElementById('barbearia-horario');
        if (horEl && info.horario_inicio && info.horario_final) {
            horEl.textContent = `${info.horario_inicio} – ${info.horario_final}`;
            horEl.parentElement?.classList.remove('hidden');
        }
    } catch (err) {
        console.warn('Info da barbearia não disponível:', err.message);
    }
}

// ─── Serviços ─────────────────────────────────────────────────────────────────

async function _carregarServicos() {
    const grid = document.getElementById('services-grid');
    if (!grid) return;

    grid.innerHTML = `<div class="col-span-full text-center text-gray-500 py-8">
        <i class="fa-solid fa-circle-notch fa-spin mr-2"></i>Carregando serviços...
    </div>`;

    try {
        const services = await apiFetch('/servicos');
        if (!services.length) {
            grid.innerHTML = `<div class="col-span-full text-center text-gray-500 py-8 italic">Nenhum serviço disponível no momento.</div>`;
            return;
        }
        grid.innerHTML = services.map(s => `
            <div class="service-card cursor-pointer bg-brand-dark/40 border border-gray-800 rounded-xl p-4 md:p-5 flex items-start group"
                 data-id="${s.id}" data-name="${s.nome}" data-price="${s.valor}">
                <div class="w-9 h-9 rounded-lg bg-gray-800 flex items-center justify-center mr-3 text-gray-400 group-hover:text-brand-gold transition-colors flex-shrink-0">
                    <i class="fa-solid fa-scissors text-sm"></i>
                </div>
                <div class="flex-1 min-w-0">
                    <h4 class="font-medium text-gray-200 text-sm truncate">${s.nome}</h4>
                    <p class="text-xs text-gray-500 mt-0.5">Acabamento profissional</p>
                </div>
                <div class="text-brand-gold font-medium ml-2 text-sm flex-shrink-0">
                    R$ ${Number(s.valor).toFixed(2).replace('.', ',')}
                </div>
            </div>
        `).join('');

        grid.querySelectorAll('.service-card').forEach(card => {
            card.addEventListener('click', () => _toggleServico(card));
        });
    } catch (err) {
        grid.innerHTML = `<div class="col-span-full text-center text-red-400 py-8">${err.message}</div>`;
    }
}

function _toggleServico(card) {
    card.classList.toggle('selected');
    const id    = parseInt(card.dataset.id);
    const name  = card.dataset.name;
    const price = parseFloat(card.dataset.price);
    if (card.classList.contains('selected')) {
        selectedServices.push({ id, name, price });
    } else {
        selectedServices = selectedServices.filter(s => s.id !== id);
    }
    _updateSummary();
}

// ─── Horários disponíveis ─────────────────────────────────────────────────────

async function _carregarHorarios(data) {
    const select = document.getElementById('time-picker');
    if (!select) return;
    select.innerHTML = `<option value="" disabled selected>Buscando horários...</option>`;

    const barbeariaId = localStorage.getItem('barbearia_publica_id');
    if (!barbeariaId) {
        select.innerHTML = `<option value="" disabled selected>Barbearia não identificada</option>`;
        return;
    }

    try {
        const res = await apiFetch(`/horarios-disponiveis?data=${data}&barbearia_id=${barbeariaId}`);
        const times = res.horarios_disponiveis;
        if (!times.length) {
            select.innerHTML = `<option value="" disabled selected>Sem horários disponíveis</option>`;
            return;
        }
        select.innerHTML = `<option value="" disabled selected class="bg-brand-dark">Selecione...</option>` +
            times.map(t => `<option value="${t}" class="bg-brand-darker">${t}</option>`).join('');
    } catch (err) {
        select.innerHTML = `<option value="" disabled selected>Erro ao carregar</option>`;
    }
}

// ─── Resumo ───────────────────────────────────────────────────────────────────

function _updateSummary() {
    const total   = selectedServices.reduce((acc, s) => acc + s.price, 0);
    const dateVal = document.getElementById('date-picker')?.value;
    const timeVal = document.getElementById('time-picker')?.value;
    const el = id => document.getElementById(id);

    if (el('summary-total'))    el('summary-total').textContent    = `R$ ${total.toFixed(2).replace('.', ',')}`;
    if (el('summary-total-mobile')) el('summary-total-mobile').textContent = `R$ ${total.toFixed(2).replace('.', ',')}`;
    if (el('summary-services')) el('summary-services').textContent = selectedServices.length ? selectedServices.map(s => s.name).join(', ') : '-';
    if (el('summary-date'))     el('summary-date').textContent     = dateVal ? dateVal.split('-').reverse().join('/') : '-';
    if (el('summary-time'))     el('summary-time').textContent     = timeVal || '-';
}

// ─── Form de agendamento ──────────────────────────────────────────────────────

function _initFormAgendamento() {
    const dateInput = document.getElementById('date-picker');
    const timeInput = document.getElementById('time-picker');
    const form      = document.getElementById('form-schedule');

    if (dateInput) {
        dateInput.setAttribute('min', new Date().toISOString().split('T')[0]);
        dateInput.addEventListener('change', () => {
            if (dateInput.value) _carregarHorarios(dateInput.value);
            _updateSummary();
        });
    }
    if (timeInput) timeInput.addEventListener('change', _updateSummary);
    if (form)      form.addEventListener('submit', handleAgendamentoSubmit);
}

async function handleAgendamentoSubmit(e) {
    e.preventDefault();
    if (!selectedServices.length) { showToast('Selecione pelo menos um serviço.', 'error'); return; }
    const date = document.getElementById('date-picker').value;
    const time = document.getElementById('time-picker').value;
    if (!date || !time) { showToast('Selecione data e horário.', 'error'); return; }

    const btn = document.getElementById('btn-confirm-schedule');
    const originalHTML = btn.innerHTML;
    setLoadingBtn(btn, true, originalHTML);

    try {
        for (const service of selectedServices) {
            await apiFetch('/agendar', {
                method: 'POST',
                body: JSON.stringify({ servico_id: service.id, data_hora: `${date} ${time}` })
            });
        }
        btn.innerHTML = '<i class="fa-solid fa-check"></i> Agendado!';
        btn.classList.replace('bg-brand-gold', 'bg-green-600');
        btn.classList.replace('text-brand-darker', 'text-white');
        showToast('Agendamento confirmado!');
        setTimeout(() => window.location.reload(), 2000);
    } catch (err) {
        showToast(err.message, 'error');
        setLoadingBtn(btn, false, originalHTML);
    }
}

// ─── Meus agendamentos ────────────────────────────────────────────────────────

async function _carregarMeusAgendamentos() {
    const list = document.getElementById('user-appointments-list');
    if (!list) return;

    list.innerHTML = `<div class="col-span-full py-10 text-center text-gray-500">
        <i class="fa-solid fa-circle-notch fa-spin mr-2"></i>Carregando...
    </div>`;

    try {
        const agendamentos = await apiFetch('/meus-agendamentos');
        if (!agendamentos.length) {
            list.innerHTML = `<div class="col-span-full py-12 text-center text-gray-500 italic bg-brand-dark/20 rounded-2xl border border-gray-800/50">
                Você ainda não possui agendamentos.
            </div>`;
            return;
        }
        const statusColors = {
            pendente:    'text-brand-gold bg-brand-gold/10',
            confirmado:  'text-blue-400 bg-blue-400/10',
            cancelado:   'text-red-500 bg-red-500/10',
            'concluído': 'text-green-500 bg-green-500/10'
        };
        list.innerHTML = agendamentos.map(a => `
            <div class="glass-panel p-4 md:p-6 rounded-2xl border border-gray-800/50 flex justify-between items-center group">
                <div class="flex-1 min-w-0">
                    <div class="flex items-center gap-2 mb-1 flex-wrap">
                        <span class="text-xs font-bold uppercase tracking-wider ${statusColors[a.status] || 'text-gray-400 bg-gray-400/10'} px-2 py-0.5 rounded-md">${a.status}</span>
                        <span class="text-xs text-gray-500">${a.data_hora}</span>
                    </div>
                    <h4 class="text-base font-bold text-white truncate">${a.servico}</h4>
                    <p class="text-sm text-gray-400">R$ ${Number(a.valor).toFixed(2).replace('.', ',')}</p>
                </div>
                ${a.status !== 'cancelado' && a.status !== 'concluído' ? `
                    <button onclick="cancelarMeuAgendamento(${a.id})"
                        class="ml-3 p-2 rounded-xl bg-red-500/10 text-red-500 opacity-0 group-hover:opacity-100 transition-all hover:bg-red-500/20 flex-shrink-0" title="Cancelar">
                        <i class="fa-solid fa-xmark"></i>
                    </button>` : ''}
            </div>
        `).join('');
    } catch (err) {
        list.innerHTML = `<div class="col-span-full text-center text-red-400 py-8">${err.message}</div>`;
    }
}

async function cancelarMeuAgendamento(id) {
    if (!confirm('Deseja realmente cancelar este agendamento?')) return;
    try {
        await apiFetch(`/cancelar-agendamento/${id}`, { method: 'PATCH' });
        showToast('Agendamento cancelado.');
        _carregarMeusAgendamentos();
    } catch (err) {
        showToast(err.message, 'error');
    }
}
