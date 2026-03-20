// assets/js/core/api.js
// Responsabilidade única: fazer chamadas HTTP para a API

const API_BASE_URL = 'http://127.0.0.1:5000';

async function apiFetch(endpoint, options = {}) {
    const token = localStorage.getItem('token');
    const headers = { 'Content-Type': 'application/json', ...options.headers };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint}`;

    const controller = new AbortController();
    const timeoutId  = setTimeout(() => controller.abort(), 10000);

    let response;
    try {
        response = await fetch(url, { ...options, headers, signal: controller.signal });
    } catch (err) {
        if (err.name === 'AbortError') throw new Error('Servidor demorou muito para responder.');
        throw new Error('Não foi possível conectar ao servidor. Verifique se a API está rodando.');
    } finally {
        clearTimeout(timeoutId);
    }

    const contentType = response.headers.get('content-type');
    let data;
    if (contentType && contentType.includes('application/json')) {
        data = await response.json();
    } else {
        data = { erro: await response.text() || 'Erro desconhecido' };
    }

    if (!response.ok) throw new Error(data.erro || data.message || `Erro ${response.status}`);
    return data;
}
