// Shared auth utilities used by all pages
const API_BASE = '';

function getToken() {
    return localStorage.getItem('token');
}

function getUser() {
    return JSON.parse(localStorage.getItem('user') || 'null');
}

function isLoggedIn() {
    return !!getToken();
}

function getRole() {
    const u = getUser();
    return u ? u.role : null;
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/index.html';
}

async function apiCall(url, method = 'GET', body = null) {
    const headers = { 'Content-Type': 'application/json' };
    const token = getToken();
    if (token) headers['Authorization'] = 'Bearer ' + token;
    const options = { method, headers };
    if (body) options.body = JSON.stringify(body);
    const response = await fetch(API_BASE + url, options);
    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.message || 'Request failed');
    }
    return data;
}

function requireAuth(requiredRole) {
    if (!isLoggedIn()) {
        window.location.href = '/index.html';
        return false;
    }
    if (requiredRole && getRole() !== requiredRole) {
        window.location.href = '/index.html';
        return false;
    }
    return true;
}

function showToast(message, type = 'success') {
    let container = document.getElementById('toastContainer');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toastContainer';
        container.className = 'toast-container';
        document.body.appendChild(container);
    }

    const id = 'toast_' + Date.now();
    const bgClass = type === 'success' ? 'bg-success' : (type === 'error' ? 'bg-danger' : 'bg-warning');
    const icon = type === 'success' ? 'bi-check-circle' : (type === 'error' ? 'bi-x-circle' : 'bi-exclamation-triangle');

    const toastEl = document.createElement('div');
    toastEl.id = id;
    toastEl.className = `toast toast-custom show align-items-center text-white ${bgClass} border-0 mb-2`;
    toastEl.setAttribute('role', 'alert');
    toastEl.innerHTML = `
        <div class="d-flex">
            <div class="toast-body d-flex align-items-center gap-2">
                <i class="bi ${icon}"></i>
                <span>${message}</span>
            </div>
            <button type="button" class="btn-close btn-close-white me-2 m-auto" onclick="document.getElementById('${id}').remove()"></button>
        </div>
    `;

    container.appendChild(toastEl);

    setTimeout(() => {
        const el = document.getElementById(id);
        if (el) el.remove();
    }, 4000);
}

function setUserNameInNav() {
    const user = getUser();
    const el = document.getElementById('navUserName');
    if (el && user) {
        el.textContent = 'Hello, ' + user.name;
    }
}

function formatDate(dateString) {
    if (!dateString) return '-';
    const d = new Date(dateString);
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatDateTime(dateString) {
    if (!dateString) return '-';
    const d = new Date(dateString);
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) + ' ' +
           d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

function getStatusBadge(status) {
    const map = {
        'PENDING': 'badge-pending',
        'CONFIRMED': 'badge-confirmed',
        'DELIVERED': 'badge-delivered',
        'CANCELLED': 'badge-cancelled'
    };
    return `<span class="badge ${map[status] || 'bg-secondary'}">${status}</span>`;
}

function formatCurrency(amount) {
    return '₹' + (parseFloat(amount) || 0).toFixed(2);
}
