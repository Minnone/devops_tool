const express = require('express');
const fs = require('fs').promises;
const path = require('path');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = process.env.PORT || 3002;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

app.use(express.json());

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

// Пути к файлам
const DATA_FILE = path.join(__dirname, 'data.json');
const CACHE_DIR = path.join(__dirname, 'cache');

// Вспомогательные функции для работы с файлами
async function ensureCacheDir() {
    try {
        await fs.access(CACHE_DIR);
    } catch {
        await fs.mkdir(CACHE_DIR, { recursive: true });
    }
}

async function readData() {
    try {
        const data = await fs.readFile(DATA_FILE, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        console.error('Error reading data file:', error);
        return { message: 'No data available' };
    }
}

async function writeData(data) {
    try {
        await fs.writeFile(DATA_FILE, JSON.stringify(data, null, 2));
    } catch (error) {
        console.error('Error writing data file:', error);
    }
}

async function getCachedData(username) {
    try {
        const cacheFile = path.join(CACHE_DIR, `${username}.json`);
        const data = await fs.readFile(cacheFile, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        return null;
    }
}

async function setCachedData(username, data) {
    try {
        await ensureCacheDir();
        const cacheFile = path.join(CACHE_DIR, `${username}.json`);
        await fs.writeFile(cacheFile, JSON.stringify(data, null, 2));
    } catch (error) {
        console.error('Error caching data:', error);
    }
}

// Получение данных
app.get('/api/data', authenticateToken, async (req, res) => {
    try {
        const username = req.user.username;
        
        // Проверяем кэш
        const cachedData = await getCachedData(username);
        if (cachedData) {
            return res.json({ ...cachedData, cached: true });
        }
        
        // Если нет в кэше, читаем из основного файла
        const data = await readData();
        await setCachedData(username, data);
        
        res.json({ ...data, cached: false });
    } catch (error) {
        console.error('Error getting data:', error);
        res.status(500).json({ error: 'Ошибка получения данных' });
    }
});

// Обновление данных
app.post('/api/refresh-data', authenticateToken, async (req, res) => {
    try {
        const username = req.user.username;
        
        // Генерируем новые данные
        const newData = {
            timestamp: new Date().toISOString(),
            data: {
                user: username,
                randomValue: Math.random(),
                items: ['item1', 'item2', 'item3'].map(item => ({
                    name: item,
                    value: Math.floor(Math.random() * 100)
                }))
            }
        };
        
        // Обновляем основное хранилище
        await writeData(newData);
        
        // Очищаем кэш для этого пользователя
        const cacheFile = path.join(CACHE_DIR, `${username}.json`);
        try {
            await fs.unlink(cacheFile);
        } catch (error) {
            // Файл может не существовать - это нормально
        }
        
        res.json({ message: 'Данные обновлены', data: newData });
    } catch (error) {
        console.error('Error refreshing data:', error);
        res.status(500).json({ error: 'Ошибка обновления данных' });
    }
});

// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'OK', service: 'data-service' });
});

app.listen(PORT, () => {
    console.log(`Data Service running on port ${PORT}`);
});