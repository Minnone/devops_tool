# Микросервисное приложение с Docker Swarm

Этот проект представляет собой микросервисное приложение, развертываемое в Docker Swarm с репликацией сервисов.

## Архитектура

Приложение состоит из трех основных сервисов:

### 1. Auth Service (`auth-service`)
- **Порт:** 3001
- **Функции:** 
  - Регистрация и аутентификация пользователей
  - Генерация JWT токенов
  - Проксирование запросов к Data Service
- **Технологии:** Node.js, Express, JWT, bcryptjs

### 2. Data Service (`data-service`)
- **Порт:** 3002
- **Функции:**
  - Хранение и кэширование данных пользователей
  - Обновление данных по запросу
  - Индивидуальное кэширование для каждого пользователя
- **Технологии:** Node.js, Express, JWT

### 3. Nginx (`nginx`)
- **Порт:** 80
- **Функции:**
  - Балансировка нагрузки между репликами сервисов
  - Обратный прокси для маршрутизации запросов
  - Статическое обслуживание клиентской части

## Конфигурация репликации в Swarm

### Auth Service
- **Реплики:** 2
- **Ресурсы:**
  - Лимиты: 0.5 CPU, 512MB RAM
  - Резервирование: 0.25 CPU, 256MB RAM
- **Health Check:** HTTP проверка на порту 3001
- **Размещение:** Только на manager нодах

### Data Service
- **Реплики:** 2
- **Ресурсы:**
  - Лимиты: 0.5 CPU, 512MB RAM
  - Резервирование: 0.25 CPU, 256MB RAM
- **Health Check:** HTTP проверка эндпоинта `/health`
- **Размещение:** Только на manager нодах
- **Томы:** Локальный volume для кэша данных

### Nginx
- **Реплики:** 1
- **Ресурсы:**
  - Лимиты: 0.25 CPU, 128MB RAM
  - Резервирование: 0.1 CPU, 64MB RAM
- **Health Check:** HTTP проверка корневого пути
- **Конфигурация:** Через Docker Config

## Стратегии развертывания

### Обновление сервисов
- **Параллелизм:** 1 реплика за раз
- **Задержка:** 10 секунд между обновлениями
- **Порядок:** `start-first` (сначала запускается новая версия)
- **При ошибке:** Автоматический откат

### Политика перезапуска
- **Условие:** При сбое
- **Задержка:** 5 секунд
- **Максимум попыток:** 3
- **Окно:** 120 секунд

## Развертывание

### Автоматическое развертывание

**Windows:**
.\deploy-swarm.ps1
Linux/Mac:

bash
chmod +x deploy-swarm.sh
./deploy-swarm.sh
Ручное развертывание
Инициализация Swarm:

bash
docker swarm init
Сборка образов:

bash
docker build -t auth-service:latest ./auth-service
docker build -t data-service:latest ./data-service
Создание конфигурации nginx:

bash
docker config create microservices-app_nginx_config ./nginx/nginx.conf
Развертывание стека:

bash
docker stack deploy -c docker-compose.swarm.yml microservices-app
Управление развертыванием
Просмотр состояния
bash
# Просмотр сервисов
docker stack services microservices-app

# Просмотр задач
docker stack ps microservices-app

# Логи сервиса
docker service logs microservices-app_auth-service
Масштабирование
bash
# Масштабирование auth-service
docker service scale microservices-app_auth-service=3

# Масштабирование data-service  
docker service scale microservices-app_data-service=3
Обновление
bash
# Принудительное обновление сервиса
docker service update --force microservices-app_auth-service

# Обновление с новым образом
docker service update --image auth-service:new-version microservices-app_auth-service
Остановка
bash
# Удаление стека
docker stack rm microservices-app

# Просмотр оставшихся сервисов
docker service ls
Мониторинг и логи
Health Checks
Все сервисы имеют встроенные health checks:

Auth Service: проверка доступности на порту 3001

Data Service: проверка эндпоинта /health

Nginx: проверка корневого пути

Логирование
bash
# Логи конкретного сервиса
docker service logs -f microservices-app_auth-service

# Логи с временными метками
docker service logs --timestamps microservices-app_data-service

# Последние 100 строк логов
docker service logs --tail 100 microservices-app_nginx
Сетевые настройки
Overlay Network
Имя: microservices-app_app-network

Тип: Overlay network

Доступность: Attachable для сервисов стека

Публичные порты
80: Nginx (веб-интерфейс)

3001: Auth Service (прямой доступ)

3002: Data Service (прямой доступ)

Переменные окружения
Auth Service
JWT_SECRET: Секретный ключ для JWT

DATA_SERVICE_URL: URL Data Service

Data Service
JWT_SECRET: Секретный ключ для JWT (должен совпадать с Auth Service)

Безопасность
Все внутренние коммуникации защищены JWT токенами

Сервисы размещаются только на manager нодах

Ограничения ресурсов предотвращают исчерпание памяти/CPU

Health checks обеспечивают автоматическое восстановление
