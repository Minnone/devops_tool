# Микросервисное приложение (Auth + Data)

## Обзор
- `auth-service`: Node.js сервис авторизации и статический фронтенд.
- `data-service`: Node.js сервис кэширования и выдачи данных.
- `nginx`: обратный прокси, пробрасывающий веб-интерфейс и API на `auth-service`.

## Требования
- Docker 24+ и Docker Compose v2.
- Для локального запуска без Docker — Node.js 18+ и npm.

## Запуск в Docker
1. Скопируйте `.env` переменные при необходимости (значения по умолчанию уже заданы в `docker-compose.yml`).
2. Соберите и поднимите сервисы:
   ```bash
   docker compose up --build
   ```
3. Откройте приложение в браузере: `http://localhost/`.

Docker создаст volume `data-cache` для хранения пользовательского кэша `data-service`.

## Локальный запуск (без Docker)
### 1. Data Service
```bash
cd data-service
npm install
JWT_SECRET=your-super-secret-jwt-key npm start
```

### 2. Auth Service
```bash
cd auth-service
npm install
JWT_SECRET=your-super-secret-jwt-key DATA_SERVICE_URL=http://localhost:3002 npm start
```

После запуска обоих сервисов открывайте `http://localhost:3001/`. Для удобства можно настроить любой обратный прокси (например, nginx) аналогично Docker-конфигурации.

## Структура проекта
- `auth-service/` — web-интерфейс + API авторизации.
- `data-service/` — API данных и файловый кэш.
- `nginx/` — конфигурация прокси.
- `docker-compose.yml` — оркестрация сервисов.


