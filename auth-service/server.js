const express = require('express');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const axios = require('axios');


const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
const DATA_SERVICE_URL = process.env.DATA_SERVICE_URL || 'http://data-service:3002';

app.use(express.json());
app.use(express.static('public'));

// In-memory user storage (в продакшене используйте БД)
const users = new Map();

// Middleware для проверки JWT токена
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Токен отсутствует' });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ error: 'Неверный токен' });
        }
        req.user = user;
        next();
    });
};

// Регистрация
app.post('/api/register', async (req, res) => {
    try {
        const { username, password } = req.body;
        
        if (users.has(username)) {
            return res.status(400).json({ error: 'Пользователь уже существует' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        users.set(username, { username, password: hashedPassword });
        
        res.json({ message: 'Пользователь зарегистрирован' });
    } catch (error) {
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

// Вход
app.post('/api/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        const user = users.get(username);
        
        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({ error: 'Неверные учетные данные' });
        }

        const token = jwt.sign({ username }, JWT_SECRET, { expiresIn: '1h' });
        res.json({ token, username });
    } catch (error) {
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

// Получение данных через Data Service
app.get('/api/data', authenticateToken, async (req, res) => {
    try {
        const response = await axios.get(`${DATA_SERVICE_URL}/api/data`, {
            headers: { 'Authorization': `Bearer ${req.headers['authorization'].split(' ')[1]}` }
        });
        res.json(response.data);
    } catch (error) {
        res.status(500).json({ error: 'Ошибка получения данных' });
    }
});

// Обновление данных через Data Service
app.post('/api/refresh-data', authenticateToken, async (req, res) => {
    try {
        const response = await axios.post(`${DATA_SERVICE_URL}/api/refresh-data`, {}, {
            headers: { 'Authorization': `Bearer ${req.headers['authorization'].split(' ')[1]}` }
        });
        res.json(response.data);
    } catch (error) {
        res.status(500).json({ error: 'Ошибка обновления данных' });
    }
});

// Статические файлы
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/profile', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'profile.html'));
});

app.listen(PORT, () => {
    console.log(`Auth Service running on port ${PORT}`);
});