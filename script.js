// Gois Barber - Central Logic aligned with Backend API
const API_BASE_URL = 'http://localhost:5000';

/**
 * Utility function to handle API calls with authentication
 */
async function apiFetch(endpoint, options = {}) {
    const token = localStorage.getItem('token');
    const headers = {
        'Content-Type': 'application/json',
        ...options.headers
    };

    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint}`;
    const response = await fetch(url, {
        ...options,
        headers
    });

    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.erro || data.message || 'Erro na requisição');
    }
    return data;
}

document.addEventListener('DOMContentLoaded', () => {
    initApp();
});

function initApp() {
    const path = window.location.pathname;
    
    // Auth Check for Protected Pages
    if (path.includes('agendamento.html')) {
        if (!localStorage.getItem('token')) {
            window.location.href = 'login.html';
            return;
        }
    }

    // Login Logic
    const formLogin = document.getElementById('form-login');
    if (formLogin) {
        formLogin.addEventListener('submit', handleLogin);
    }

    // Register Logic
    const formRegister = document.getElementById('form-register');
    if (formRegister) {
        formRegister.addEventListener('submit', handleRegister);
    }

    // Scheduling Logic
    const formSchedule = document.getElementById('form-schedule');
    if (formSchedule) {
        initScheduling();
    }

    // Admin Panel Logic
    if (path.includes('painel-admin.html')) {
        initAdminDashboard();
    }
}

// --- Authentication Handlers ---

async function handleLogin(e) {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    const originalText = btn.innerHTML;
    const email = e.target.querySelector('input[type="email"]').value;
    const password = e.target.querySelector('input[type="password"]').value;

    btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Entrando...';
    btn.disabled = true;

    try {
        // Try admin login first if it's an admin-looking email or just try both?
        // Let's try regular login, if that works, check if it's admin (the API might need a flag)
        // Since the API has two different routes, we might need a way to distinguish.
        // For now, let's try login-admin first, then regular.
        let data;
        let isAdmin = false;

        try {
            data = await apiFetch('/login-admin', {
                method: 'POST',
                body: JSON.stringify({ email, senha: password })
            });
            isAdmin = true;
        } catch (err) {
            // If admin login fails, try regular login
            data = await apiFetch('/login', {
                method: 'POST',
                body: JSON.stringify({ email, senha: password })
            });
        }

        localStorage.setItem('token', data.token);
        localStorage.setItem('user_nome', data.nome);
        localStorage.setItem('is_admin', isAdmin);
        
        window.location.href = isAdmin ? 'painel-admin.html' : 'agendamento.html';
    } catch (error) {
        alert("Erro no login: " + error.message);
        btn.innerHTML = originalText;
        btn.disabled = false;
    }
}

async function handleRegister(e) {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    const originalText = btn.innerHTML;
    
    const name = e.target.querySelector('input[type="text"]').value;
    const email = e.target.querySelector('input[type="email"]').value;
    const phone = e.target.querySelector('input[type="tel"]').value;
    const password = e.target.querySelector('input[type="password"]').value;

    btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Criando conta...';
    btn.disabled = true;

    try {
        const data = await apiFetch('/cadastro', {
            method: 'POST',
            body: JSON.stringify({ nome: name, email, senha: password })
        });

        alert("Cadastro realizado! Por favor, faça login.");
        window.location.href = 'login.html';
    } catch (error) {
        alert(error.message);
        btn.innerHTML = originalText;
        btn.disabled = false;
    }
}

// --- Scheduling Logic ---

let selectedServices = [];
let availableServices = [];

async function initScheduling() {
    const formSchedule = document.getElementById('form-schedule');
    const dateInput = document.getElementById('date-picker');
    const timeInput = document.getElementById('time-picker');

    // Load dynamic services
    try {
        availableServices = await apiFetch('/servicos');
        renderServices(availableServices);
    } catch (err) {
        console.error("Erro ao carregar serviços:", err);
    }

    if (formSchedule) {
        formSchedule.addEventListener('submit', handleScheduleSubmit);
    }

    if (dateInput) {
        // Set min date to today
        const today = new Date().toISOString().split('T')[0];
        dateInput.setAttribute('min', today);
        
        dateInput.addEventListener('change', async () => {
            await fetchAvailableTimes(dateInput.value);
            updateSummary();
        });
    }
    
    if (timeInput) timeInput.addEventListener('change', updateSummary);
}

function renderServices(services) {
    const container = document.getElementById('services-grid');
    if (!container) return;

    // Preserve the "Combo" card if it's special, otherwise clear and render
    // For now, let's just clear and show what's in the DB
    container.innerHTML = services.map(s => `
        <div class="service-card cursor-pointer bg-brand-dark/40 border border-gray-800 rounded-xl p-5 flex items-start group" 
             data-id="${s.id}" data-name="${s.nome}" data-price="${s.valor}">
            <div class="w-10 h-10 rounded-lg bg-gray-800 flex items-center justify-center mr-4 text-gray-400 group-hover:text-brand-gold transition-colors">
                <i class="fa-solid fa-scissors"></i>
            </div>
            <div class="flex-1">
                <h4 class="font-medium text-gray-200">${s.nome}</h4>
                <p class="text-xs text-gray-500 mt-1">Serviço de alta qualidade.</p>
            </div>
            <div class="text-brand-gold font-medium ml-2 text-right">
                R$ ${s.valor.toFixed(2).replace('.', ',')}
            </div>
        </div>
    `).join('');

    // Re-attach listeners
    document.querySelectorAll('.service-card').forEach(card => {
        card.addEventListener('click', () => {
            card.classList.toggle('selected');
            const id = card.getAttribute('data-id');
            const name = card.getAttribute('data-name');
            const price = parseFloat(card.getAttribute('data-price'));
            
            if (card.classList.contains('selected')) {
                selectedServices.push({ id, name, price });
            } else {
                selectedServices = selectedServices.filter(s => s.id !== id);
            }
            updateSummary();
        });
    });
}

async function fetchAvailableTimes(date) {
    const timePicker = document.getElementById('time-picker');
    if (!timePicker) return;

    try {
        const data = await apiFetch(`/horarios-disponiveis?data=${date}`);
        const horarios = data.horarios_disponiveis;
        
        timePicker.innerHTML = '<option value="" disabled selected class="bg-brand-dark text-gray-500">Selecione...</option>' + 
            horarios.map(h => `<option value="${h}" class="bg-brand-darker">${h}</option>`).join('');
    } catch (err) {
        console.error("Erro ao buscar horários:", err);
    }
}

async function handleScheduleSubmit(e) {
    e.preventDefault();
    
    if (selectedServices.length === 0) {
        alert('Por favor, selecione ao menos um serviço.');
        return;
    }

    const btn = document.getElementById('btn-confirm-schedule');
    const originalText = btn.innerHTML;
    
    const date = document.getElementById('date-picker').value;
    const time = document.getElementById('time-picker').value;

    if (!date || !time) {
        alert('Selecione data e horário.');
        return;
    }

    btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Confirmando...';
    btn.disabled = true;

    try {
        // The API /agendar expects ONE servico_id. 
        // If the user selected multiple, we might need a loop or the API needs to be updated.
        // For now, let's take the first one or assume the user should only pick one if the API says so.
        // Looking at the API: servico_id = dados.get('servico_id')
        
        for (const service of selectedServices) {
            await apiFetch('/agendar', {
                method: 'POST',
                body: JSON.stringify({
                    servico_id: service.id,
                    data_hora: `${date} ${time}`
                })
            });
        }

        btn.innerHTML = '<i class="fa-solid fa-check"></i> Agendado com sucesso!';
        btn.classList.add('bg-green-600', 'text-white');
        btn.classList.remove('bg-brand-gold', 'text-brand-darker');
        
        setTimeout(() => {
            window.location.reload();
        }, 2000);
    } catch (error) {
        alert(error.message);
        btn.innerHTML = originalText;
        btn.disabled = false;
    }
}

function updateSummary() {
    const summaryTotal = document.getElementById('summary-total');
    const summaryServices = document.getElementById('summary-services');
    const summaryDate = document.getElementById('summary-date');
    const summaryTime = document.getElementById('summary-time');
    const dateInput = document.getElementById('date-picker');
    const timeInput = document.getElementById('time-picker');

    if (!summaryTotal || !summaryServices || !summaryDate || !summaryTime) return;

    const total = selectedServices.reduce((acc, curr) => acc + curr.price, 0);
    summaryTotal.textContent = `R$ ${total.toFixed(2).replace('.', ',')}`;

    if (selectedServices.length > 0) {
        summaryServices.textContent = selectedServices.map(s => s.name).join(', ');
        summaryServices.classList.remove('text-gray-500');
        summaryServices.classList.add('text-gray-300');
    } else {
        summaryServices.textContent = '-';
        summaryServices.classList.add('text-gray-500');
    }

    if (dateInput && dateInput.value) {
        const dateParts = dateInput.value.split('-');
        summaryDate.textContent = `${dateParts[2]}/${dateParts[1]}/${dateParts[0]}`;
    } else {
        summaryDate.textContent = '-';
    }

    if (timeInput && timeInput.value) {
        summaryTime.textContent = timeInput.value;
    } else {
        summaryTime.textContent = '-';
    }
}

// --- Admin Dashboard Logic ---

async function initAdminDashboard() {
    const list = document.getElementById('admin-appointments-list');
    if (!list) return;

    try {
        const appointments = await apiFetch('/agendamentos-feitos');
        renderAdminAppointments(appointments);
        updateAdminStats(appointments);
    } catch (error) {
        console.error('Erro ao carregar dashboard:', error);
        list.innerHTML = `<tr><td colspan="5" class="px-6 py-8 text-center text-red-400">Erro: ${error.message}</td></tr>`;
    }
}

function renderAdminAppointments(appointments) {
    const list = document.getElementById('admin-appointments-list');
    if (!list) return;

    if (appointments.length === 0) {
        list.innerHTML = `<tr><td colspan="5" class="px-6 py-8 text-center text-gray-500 italic">Nenhum agendamento encontrado.</td></tr>`;
        return;
    }

    list.innerHTML = appointments.map(app => `
        <tr class="hover:bg-brand-dark/30 transition-colors">
            <td class="px-6 py-4">
                <div class="font-medium text-white">${app.cliente}</div>
                <div class="text-xs text-gray-500">${app.email || ''}</div>
            </td>
            <td class="px-6 py-4 text-gray-300 text-sm">${app.servico}</td>
            <td class="px-6 py-4 text-gray-300 text-sm">${app.data_hora}</td>
            <td class="px-6 py-4">
                <span class="px-2 py-1 text-[10px] font-bold uppercase tracking-wider rounded-md bg-brand-gold/10 text-brand-gold">
                    Pendente
                </span>
            </td>
            <td class="px-6 py-4 text-right">
                <button onclick="deleteAppointment(${app.id})" class="text-red-400 hover:text-red-300 transition-colors"><i class="fa-solid fa-trash"></i></button>
            </td>
        </tr>
    `).join('');
}

async function deleteAppointment(id) {
    if (!confirm("Deseja realmente cancelar este agendamento?")) return;
    
    try {
        await apiFetch(`/cancelar-agendamento/${id}`, { method: 'DELETE' });
        alert("Agendamento cancelado!");
        window.location.reload();
    } catch (err) {
        alert(err.message);
    }
}

function updateAdminStats(appointments) {
    const totalRevenue = appointments.reduce((acc, curr) => acc + (curr.valor || 0), 0);
    const today = new Date().toLocaleDateString('pt-BR').split('/').join('-'); // Simpler date check
    
    document.getElementById('stat-appointments-today').textContent = appointments.length;
    document.getElementById('stat-revenue').textContent = `R$ ${totalRevenue.toFixed(2).replace('.', ',')}`;
    document.getElementById('stat-new-clients').textContent = new Set(appointments.map(a => a.email)).size;
}
