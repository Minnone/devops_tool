const API_BASE = '/api';

// Функции для работы с темой
function initTheme() {
    const savedTheme = localStorage.getItem('theme') || 'light';
    setTheme(savedTheme);
}

function setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
}

// Вспомогательные функции интерфейса
const FORM_MESSAGE_CLASSES = ['form-message--success', 'form-message--error'];

function setFormMessage(targetId, type, message) {
    const element = document.getElementById(targetId);
    if (!element) return;

    element.textContent = message || '';
    element.classList.remove(...FORM_MESSAGE_CLASSES);

    if (!message) {
        element.removeAttribute('role');
        return;
    }

    const className = type === 'success' ? 'form-message--success' : 'form-message--error';
    element.classList.add(className);
    element.setAttribute('role', 'alert');
}

function initPasswordToggles() {
    const buttons = document.querySelectorAll('.toggle-password');
    buttons.forEach((button) => {
        button.addEventListener('click', () => {
            const target = document.getElementById(button.dataset.target);
            if (!target) return;

            const isHidden = target.type === 'password';
            target.type = isHidden ? 'text' : 'password';
            button.textContent = isHidden ? 'Скрыть' : 'Показать';
            button.setAttribute('aria-pressed', String(isHidden));
            button.setAttribute('aria-label', isHidden ? 'Скрыть пароль' : 'Показать пароль');
        });
    });
}

// Функции аутентификации
async function register(username, password) {
    setFormMessage('register-message', '', '');

    try {
        const response = await fetch(`${API_BASE}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        
        const data = await response.json();
        if (response.ok) {
            const form = document.getElementById('register-form');
            if (form) {
                form.reset();
            }
            setFormMessage('register-message', 'success', 'Регистрация успешна! Теперь выполните вход.');
            return true;
        } else {
            setFormMessage('register-message', 'error', data.error || 'Не удалось зарегистрироваться.');
            return false;
        }
    } catch (error) {
        console.error('Registration error:', error);
        setFormMessage('register-message', 'error', 'Ошибка регистрации. Попробуйте позже.');
        return false;
    }
}

async function login(username, password) {
    setFormMessage('login-message', '', '');

    try {
        const response = await fetch(`${API_BASE}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        
        const data = await response.json();
        if (response.ok) {
            localStorage.setItem('token', data.token);
            localStorage.setItem('username', data.username);
            window.location.href = '/profile';
        } else {
            setFormMessage('login-message', 'error', data.error || 'Неверные учетные данные.');
        }
    } catch (error) {
        console.error('Login error:', error);
        setFormMessage('login-message', 'error', 'Ошибка входа. Попробуйте позже.');
    }
}

// Функции для работы с данными
async function loadData() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE}/data`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        const data = await response.json();
        if (response.ok) {
            displayData(data);
        } else {
            document.getElementById('dataContainer').innerHTML = '<p>Ошибка загрузки данных</p>';
        }
    } catch (error) {
        console.error('Data loading error:', error);
        document.getElementById('dataContainer').innerHTML = '<p>Ошибка загрузки данных</p>';
    }
}

async function refreshData() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE}/refresh-data`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        const data = await response.json();
        if (response.ok) {
            loadData();
        } else {
            alert('Ошибка обновления данных');
        }
    } catch (error) {
        console.error('Data refresh error:', error);
        alert('Ошибка обновления данных');
    }
}

function displayData(data) {
    const container = document.getElementById('dataContainer');
    if (!container) return;

    if (!data || typeof data !== 'object') {
        container.innerHTML = '<p class="data-empty">Нет данных для отображения</p>';
        return;
    }

    const { timestamp, cached = false, data: payload = {} } = data;
    const { user = '—', randomValue = null, items = [] } = payload;

    const formattedTimestamp = timestamp
        ? new Date(timestamp).toLocaleString()
        : '—';

    const randomValueDisplay = typeof randomValue === 'number'
        ? randomValue.toFixed(6)
        : '—';

    const itemsHtml = Array.isArray(items) && items.length
        ? items.map((item) => `
            <div class="data-item-card">
                <span class="data-item-name">${item.name ?? 'Неизвестно'}</span>
                <span class="data-item-value">${item.value ?? '—'}</span>
            </div>
        `).join('')
        : '<p class="data-empty">Список элементов пуст</p>';

    container.innerHTML = `
        <div class="data-header">
            <div>
                <p class="data-label">Пользователь</p>
                <p class="data-value">${user}</p>
            </div>
            <div>
                <p class="data-label">Последнее обновление</p>
                <p class="data-value">${formattedTimestamp}</p>
            </div>
            <span class="data-badge ${cached ? 'data-badge--cached' : 'data-badge--fresh'}">
                ${cached ? 'Из кэша' : 'Свежие данные'}
            </span>
        </div>
        <div class="data-metrics">
            <div>
                <p class="data-label">Случайное значение</p>
                <p class="data-metric">${randomValueDisplay}</p>
            </div>
            <button class="button tertiary" id="refresh-data-inline">Обновить</button>
        </div>
        <div class="data-items">
            ${itemsHtml}
        </div>
    `;

    const inlineRefresh = document.getElementById('refresh-data-inline');
    if (inlineRefresh) {
        inlineRefresh.addEventListener('click', refreshData);
    }
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    window.location.href = '/';
}

// Инициализация
document.addEventListener('DOMContentLoaded', function() {
    initTheme();
    
    // Обработчики для index.html
    const registerForm = document.getElementById('register-form');
    const loginForm = document.getElementById('login-form');
    const themeToggleButtons = document.querySelectorAll('[data-theme-toggle]');
    
    if (themeToggleButtons.length) {
        themeToggleButtons.forEach((button) => button.addEventListener('click', toggleTheme));
    }

    initPasswordToggles();

    if (registerForm) {
        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const username = document.getElementById('register-username').value;
            const password = document.getElementById('register-password').value;

            if (!username.trim()) {
                setFormMessage('register-message', 'error', 'Введите имя пользователя.');
                return;
            }

            if (password.length < 6) {
                setFormMessage('register-message', 'error', 'Пароль должен содержать минимум 6 символов.');
                return;
            }

            await register(username, password);
        });
    }
    
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const username = document.getElementById('login-username').value;
            const password = document.getElementById('login-password').value;

            if (!username.trim() || !password.trim()) {
                setFormMessage('login-message', 'error', 'Введите имя пользователя и пароль.');
                return;
            }

            await login(username, password);
        });
    }
    
    // Обработчики для profile.html
    const usernameElement = document.getElementById('username');
    const logoutBtn = document.getElementById('logout-btn');
    const refreshDataBtn = document.getElementById('refresh-data');
    
    if (usernameElement) {
        const username = localStorage.getItem('username');
        const token = localStorage.getItem('token');
        
        if (!token) {
            window.location.href = '/';
            return;
        }
        
        usernameElement.textContent = username;
        loadData();
    }
    
    if (logoutBtn) {
        logoutBtn.addEventListener('click', logout);
    }
    
    if (refreshDataBtn) {
        refreshDataBtn.addEventListener('click', refreshData);
    }
});