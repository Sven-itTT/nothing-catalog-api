# NOTHING / CATALOG API

**REST API каталога товаров:** товары, категории, характеристики и остатки.

Проект сделан в монохромной эстетике Nothing: минимум обёрток, максимум структуры, данных и связей между ними.

[Репозиторий](https://github.com/Sven-itTT/nothing-catalog-api) · [Пояснительная записка](docs/report.md) · [Сценарий демонстрации](docs/demo.md) · [Postman-коллекция](docs/postman_collection.json) · [Демо через pgAdmin](docs/pgadmin.md)

---

## 1. Что это

API для каталога устройств Nothing (аудио, носимые устройства, смартфоны). Гости могут читать каталог, авторизованные пользователи — видеть остатки, администраторы — полностью управлять данными.

**Стек:** Node.js 20+, JavaScript (ES Modules), Express 5, PostgreSQL 14+, Prisma 6.12, Argon2id, JWT, Helmet, CORS, express-rate-limit.

**Возможности:**

- регистрация и вход, пароли хранятся только как Argon2id-хеши;
- JWT-токены и роли `USER` / `ADMIN`;
- полный CRUD для товаров, категорий, атрибутов и остатков;
- фильтрация и пагинация списка товаров;
- валидация запросов и единый формат ошибок;
- health-check, seed-данные, миграции, тесты и CI.

### Сущности

| Сущность | Назначение |
|---|---|
| `User` | Пользователь: имя, уникальный email, роль, хеш пароля |
| `Category` | Категория товаров (`Audio`, `Wearables`, `Phones`) |
| `Product` | Товар: slug, название, цена, категория |
| `Attribute` | Характеристика «ключ — значение» |
| `Stock` | Остаток по товару: `quantity` и `reserved` |

Схема и связи: [`prisma/schema.prisma`](prisma/schema.prisma) · [ER-диаграмма](docs/erd.png).

- `categories → products`: **1 : N**, `ON DELETE RESTRICT`;
- `products → attributes`: **1 : N**, `ON DELETE CASCADE`, уникальная пара `(product_id, key)`;
- `products → stock`: **1 : 1**, `ON DELETE CASCADE`;
- все первичные ключи — UUID, даты хранятся в UTC.

---

## 2. Быстрый старт

### Вариант А — готовая демонстрация (рекомендуется для защиты)

В архиве `nothing-catalog-PGADMIN.zip` есть портативный PostgreSQL, `.cmd`-лаунчеры и SQL-скрипты для pgAdmin. Достаточно распаковать архив и запустить `SHOW_PGADMIN.cmd`: он поднимет базу, API, прогонит все 16 тестов и откроет pgAdmin.

Подробная инструкция: [`docs/pgadmin.md`](docs/pgadmin.md), короткая памятка: [`docs/at-college.md`](docs/at-college.md).

### Вариант Б — запуск из репозитория

```bash
# 1. Клонирование
git clone https://github.com/Sven-itTT/nothing-catalog-api.git
cd nothing-catalog-api

# 2. Зависимости
npm install

# 3. Окружение (Windows: copy .env.example .env)
cp .env.example .env
# отредактируйте DATABASE_URL и JWT_SECRET

# 4. Создайте базу nothing_catalog в PostgreSQL (или через pgAdmin)
createdb nothing_catalog

# 5. Схема и тестовые данные
npx prisma generate
npx prisma migrate deploy
npm run db:seed

# 6. Запуск
npm run dev      # разработка с авто-перезапуском
npm start        # обычный запуск
```

API доступно на `http://localhost:3000`, проверка: [`GET /api/health`](http://localhost:3000/api/health).

### Переменные окружения

| Переменная | Пример | Назначение |
|---|---|---|
| `DATABASE_URL` | `postgresql://postgres:postgres@localhost:5432/nothing_catalog?schema=public` | Подключение к PostgreSQL |
| `JWT_SECRET` | случайная строка 48+ байт | Подпись JWT |
| `JWT_EXPIRES_IN` | `1h` | Время жизни токена |
| `PORT` | `3000` | Порт сервера |
| `NODE_ENV` | `development` | Режим работы |
| `CORS_ORIGIN` | `*` | Разрешённый origin |
| `RATE_LIMIT_MAX` | `300` | Лимит запросов в минуту с IP |

Секрет можно сгенерировать так:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

`.env` и `node_modules` не попадают в репозиторий — там лежит только `.env.example`.

### Тестовые пользователи (создаются `npm run db:seed`)

| Email | Пароль | Роль |
|---|---|---|
| `user@nothing.local` | `User12345` | `USER` |
| `admin@nothing.local` | `Admin12345` | `ADMIN` |

---

## 3. Права доступа

| Ресурс | Гость | `user` | `admin` |
|---|---|---|---|
| `GET /api/products`, `/api/categories`, `/api/attributes` | ✅ | ✅ | ✅ |
| `GET /api/products/:id/attributes` | ✅ | ✅ | ✅ |
| `GET /api/stock` | 401 | ✅ | ✅ |
| `GET /api/auth/me` | 401 | ✅ | ✅ |
| `POST` / `PATCH` / `DELETE` любых сущностей | 401 | 403 | ✅ |
| `POST /api/auth/register`, `/api/auth/login` | ✅ | ✅ | ✅ |

`401` — нет или недействителен токен; `403` — токен есть, но роль не подходит.

---

## 4. API

Базовый URL: `http://localhost:3000/api`. Все тела — JSON.

Успешные ответы: `{ "data": ... }`; список товаров: `{ "items": [...], "meta": { "page": 1, "limit": 20, "total": 4, "pages": 1 } }`.
Ошибки: `{ "error": { "message": "...", "details": [...] } }`.

### Аутентификация

| Метод | Endpoint | Доступ | Описание |
|---|---|---|---|
| `POST` | `/api/auth/register` | публичный | Создать пользователя со ролью `USER` |
| `POST` | `/api/auth/login` | публичный | Получить JWT |
| `GET` | `/api/auth/me` | токен | Текущий пользователь |

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@nothing.local","password":"Admin12345"}'
```

Ответ: `{ "data": { "accessToken": "...", "tokenType": "Bearer", "expiresIn": "1h", "user": {...} } }`.
Поле `role` при регистрации передавать запрещено — сервер всегда ставит `USER`.

### Каталог

| Метод | Endpoint | Доступ | Описание |
|---|---|---|---|
| `GET` | `/api/products` | публичный | Список: `page`, `limit`, `categoryId`, `search` |
| `GET` | `/api/products/:id` | публичный | Товар с категорией, атрибутами и остатком |
| `GET` | `/api/products/:id/attributes` | публичный | Характеристики товара |
| `GET` | `/api/categories` | публичный | Список категорий |
| `GET` | `/api/categories/:id` | публичный | Категория |
| `GET` | `/api/attributes` | публичный | Список характеристик |
| `GET` | `/api/attributes/:id` | публичный | Характеристика |
| `GET` | `/api/stock` | токен | Все остатки |
| `GET` | `/api/stock/:id` | токен | Остаток по id |
| `POST`, `PATCH`, `DELETE` | `/api/products`, `/api/categories`, `/api/attributes`, `/api/stock` | `admin` | Полное управление каталогом |

Пример авторизованного запроса:

```bash
curl -H "Authorization: Bearer <accessToken>" http://localhost:3000/api/stock
```

Основные коды ответов: `200` / `201` — успех, `400` — валидация, `401` — нет токена, `403` — недостаточно прав, `404` — не найдено, `409` — конфликт (например, занятый slug), `500` — ошибка сервера.

Полные примеры запросов и ответов для каждой операции: [`docs/demo.md`](docs/demo.md) и [`docs/postman_collection.json`](docs/postman_collection.json) (19 запросов, токен сохраняется автоматически).

---

## 5. Тесты

```bash
npm test                              # 10 локальных тестов + 6 интеграционных (пропущены)
RUN_DB_TESTS=1 npm test               # все 16 тестов при доступной БД
```

Для `RUN_DB_TESTS=1` нужна созданная и заполненная база (`npx prisma migrate deploy && npm run db:seed`). В CI (`.github/workflows/tests.yml`) поднимается PostgreSQL 16, выполняются миграции, seed, тесты и `prisma validate` на Node.js 20 и 22.

---

## 6. Структура проекта

```text
nothing-catalog-api/
├── prisma/
│   ├── schema.prisma          # 5 моделей, перечисление Role
│   ├── migrations/            # первоначальная миграция
│   └── seed.js                # тестовые пользователи и товары
├── src/
│   ├── app.js                 # Express-приложение
│   ├── server.js              # запуск сервера
│   ├── config/                # окружение и Prisma Client
│   ├── routes/                # auth, products, categories, attributes, stock
│   ├── controllers/           # обработчики HTTP-запросов
│   ├── services/              # работа с БД через Prisma
│   ├── middleware/            # авторизация, роли, валидация, ошибки
│   ├── validators/            # JSON-схемы запросов
│   └── utils/                 # pagination, httpError, asyncHandler
├── docs/                      # отчёт, демо, ER-диаграмма, Postman, pgAdmin
├── sql/                       # SQL для pgAdmin (setup + 7 запросов)
├── test/                      # API- и интеграционные тесты
└── .github/workflows/tests.yml
```

---

## 7. Материалы для сдачи

| Файл | Что внутри |
|---|---|
| [`docs/report.md`](docs/report.md) | Пояснительная записка: задание, анализ, проектирование БД, API, реализация, тестирование |
| [`docs/demo.md`](docs/demo.md) | Пошаговый сценарий защиты с ожидаемыми кодами ответов |
| [`docs/erd.png`](docs/erd.png) | ER-диаграмма в стиле Nothing |
| [`docs/postman_collection.json`](docs/postman_collection.json) | Коллекция запросов для Postman |
| [`docs/pgadmin.md`](docs/pgadmin.md) | Демо через pgAdmin (вариант для учебного компьютера) |
| [`docs/at-college.md`](docs/at-college.md) | Краткая памятка «что делать за компьютером» |
| `nothing-catalog-api-submission-guide.mp4` | Видео-инструкция по сдаче (1:31) в корне рабочей папки |
| `nothing-catalog-PGADMIN.zip` | Готовый архив с портативной БД и лаунчерами для демонстрации |
