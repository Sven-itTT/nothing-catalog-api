# NOTHING / CATALOG API

**API каталога товаров: товары, категории, характеристики и остатки.**

Визуальный язык проекта — монохром, точечная матрица и техническая типографика в духе бренда Nothing: никаких лишних обёрток, только структура, данные и их связи.

---

## 1. О проекте

REST API для каталога устройств. Позволяет публично читать товары и категории, получать характеристики и остатки, а администраторам — управлять каталогом. Реализованы регистрация, вход по Argon2id + JWT и разграничение прав `user` / `admin`.

**Тема:** каталог товаров бренда Nothing (аудио, носимые устройства, смартфоны).

**Стек:** Node.js 20+, JavaScript (ES Modules), Express.js 5, PostgreSQL, Prisma ORM, Argon2id, JWT.

Пояснительная записка: [`docs/report.md`](docs/report.md) · Сценарий демонстрации: [`docs/demo.md`](docs/demo.md) · Postman-коллекция: [`docs/postman_collection.json`](docs/postman_collection.json).

Видео-инструкция по сдаче (14 шагов, 1:31): `nothing-catalog-api-submission-guide.mp4` в корне рабочей папки. Видео воспроизводится скриптом [`docs/generate_video.py`](docs/generate_video.py) (`pip install pillow imageio-ffmpeg`). Короткая памятка «что делать за компьютером»: [`docs/at-college.md`](docs/at-college.md).

### Сущности

| Сущность | Назначение |
|---|---|
| `User` | Пользователь системы: имя, уникальный email, роль, хеш пароля |
| `Category` | Категория товаров (Audio, Wearables, Phones) |
| `Product` | Основная сущность: товар, цена, принадлежность категории |
| `Attribute` | Характеристика товара «ключ — значение» |
| `Stock` | Остаток по товару: quantity и reserved |

### Системные требования

- Node.js **20+** (проверено на 22.x), npm 10+
- PostgreSQL **14+**
- Git

---

## 2. Установка и запуск

```bash
# 1. Клонировать репозиторий
git clone https://github.com/<your-username>/nothing-catalog-api.git
cd nothing-catalog-api

# 2. Зависимости
npm install

# 3. Переменные окружения
cp .env.example .env        # Windows: copy .env.example .env
# Отредактируйте .env: DATABASE_URL и JWT_SECRET

# 4. Создать базу в PostgreSQL
createdb nothing_catalog     # или через pgAdmin

# 5. Применить миграции и заполнить тестовыми данными
npx prisma migrate deploy
npm run db:seed

# 6. Запуск
npm run dev                  # разработка
npm start                    # продакшн
```

Сервер поднимется на `http://localhost:3000`, проверка: `GET http://localhost:3000/api/health`.

### Переменные окружения (`.env`)

| Переменная | Пример | Назначение |
|---|---|---|
| `DATABASE_URL` | `postgresql://postgres:postgres@localhost:5432/nothing_catalog?schema=public` | Подключение к PostgreSQL |
| `JWT_SECRET` | случайная строка 48+ байт | Подпись access token |
| `JWT_EXPIRES_IN` | `1h` | Время жизни токена |
| `PORT` | `3000` | Порт сервера |
| `NODE_ENV` | `development` | Режим работы |
| `CORS_ORIGIN` | `*` | Разрешённый origin |
| `RATE_LIMIT_MAX` | `300` | Лимит запросов в минуту с IP |

`.env` и `node_modules` исключены через `.gitignore`; в репозитории лежит только `.env.example` без реальных секретов.

Сгенерировать секрет:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### Тестовые пользователи (только для разработки, создаются seed-ом)

| Email | Пароль | Роль |
|---|---|---|
| `user@nothing.local` | `User12345` | `USER` |
| `admin@nothing.local` | `Admin12345` | `ADMIN` |

---

## 3. Структура базы данных

![ER-диаграмма базы данных Nothing Catalog API](docs/erd.png)

**Связи:**

- `categories.id` → `products.category_id` — **1 : N**, `ON DELETE RESTRICT` (нельзя удалить категорию с товарами);
- `products.id` → `attributes.product_id` — **1 : N**, `ON DELETE CASCADE`, уникальная пара `(product_id, key)`;
- `products.id` → `stock.product_id` — **1 : 1**, `ON DELETE CASCADE`, `product_id` уникален.

Все первичные ключи — UUID, `created_at / updated_at` хранятся в UTC. Пароль пользователя сохраняется только как Argon2id-хеш в `password_hash`.

Исходник схемы: [`prisma/schema.prisma`](prisma/schema.prisma), миграция: [`prisma/migrations/20261129140000_init/migration.sql`](prisma/migrations/20261129140000_init/migration.sql). Диаграмма воспроизводится скриптом `python docs/generate_erd.py`.

---

## 4. Права доступа

| Ресурс | Гость | `user` | `admin` |
|---|---|---|---|
| `GET /api/products`, `/api/categories`, `/api/attributes` | да | да | да |
| `GET /api/products/:id/attributes` | да | да | да |
| `GET /api/stock` | **401** | да | да |
| `GET /api/auth/me` | **401** | да | да |
| `POST/PATCH/DELETE` товаров, категорий, атрибутов, остатков | **401** | **403** | да |

Неавторизованный запрос → `401`, авторизованный, но с недостаточной ролью → `403`.

---

## 5. API

Базовый URL: `http://localhost:3000/api`. Все тела — JSON. Успешные ответы обёрнуты в `{ "data": ... }` (список товаров — `{ "items": [...], "meta": {...} }`). Ошибки: `{ "error": { "message": "...", "details": [...] } }`.

### 5.1. Аутентификация

#### POST `/api/auth/register` — публичный

Запрещено передавать `role` — роль всегда назначается сервером как `USER`.

```json
{ "name": "Demo User", "email": "user@nothing.local", "password": "User12345" }
```

Ответ `201`:

```json
{ "data": { "id": "uuid", "name": "Demo User", "email": "user@nothing.local", "role": "USER", "createdAt": "2026-11-29T..." } }
```

Ошибки: `400` (валидация / лишнее поле `role`), `409` (email уже занят), `500`.

#### POST `/api/auth/login` — публичный

```json
{ "email": "admin@nothing.local", "password": "Admin12345" }
```

Ответ `200`:

```json
{ "data": { "accessToken": "eyJhbGciOi...", "tokenType": "Bearer", "expiresIn": "1h", "user": { "id": "uuid", "name": "Admin", "email": "admin@nothing.local", "role": "ADMIN" } } }
```

Ошибки: `400` (валидация), `401` (неверный email **или** пароль — одинаковое сообщение), `500`.

#### GET `/api/auth/me` — `requireAuth`

Заголовок: `Authorization: Bearer <token>`. Ответ `200`:

```json
{ "data": { "id": "uuid", "email": "admin@nothing.local", "name": "Admin", "role": "ADMIN" } }
```

Ошибки: `401` (нет/недействителен JWT).

### 5.2. Товары (основная сущность, полный CRUD)

#### GET `/api/products` — публичный

Query: `page` (по умолчанию 1), `limit` (1–100, по умолчанию 20), `categoryId` (UUID), `search` (подстрока названия или slug).

Ответ `200`:

```json
{
  "items": [
    { "id": "uuid", "slug": "nothing-ear-2", "name": "Nothing Ear (2)", "price": "149.00",
      "categoryId": "uuid", "category": { "id": "uuid", "slug": "audio", "name": "Audio" },
      "_count": { "attributes": 4 } }
  ],
  "meta": { "page": 1, "limit": 20, "total": 4, "pages": 1 }
}
```

Ошибки: `400` (некорректные query-параметры), `500`.

#### GET `/api/products/:id` — публичный

Возвращает товар с включёнными `category`, `attributes`, `stock` (Prisma `include`). Ответ `200`:

```json
{ "data": { "id": "uuid", "slug": "nothing-ear-2", "name": "Nothing Ear (2)", "price": "149.00",
  "category": { "id": "uuid", "slug": "audio", "name": "Audio" },
  "attributes": [ { "key": "driver", "value": "11 mm custom dynamic" } ],
  "stock": { "quantity": 42, "reserved": 3 } } }
```

Ошибки: `400` (id не UUID), `404`, `500`.

#### GET `/api/products/:id/attributes` — публичный

Список характеристик конкретного товара. Ответ `200`: `{ "data": [ { "id": "uuid", "key": "driver", "value": "...", "createdAt": "..." } ] }`. Ошибки: `400`, `404`, `500`.

#### POST `/api/products` — `admin`

```json
{ "slug": "nothing-headphone-1", "name": "Nothing Headphone (1)", "description": "Over-ear", "price": 299.00, "categoryId": "uuid-категории" }
```

Ответ `201`: созданный товар с `include`. Ошибки: `400` (валидация или несуществующая категория), `401`, `403`, `409` (дубль slug), `500`.

#### PATCH `/api/products/:id` — `admin`

Частичное изменение: достаточно одного поля из `slug`, `name`, `description`, `price`, `categoryId`.

```json
{ "price": 279.00 }
```

Ответ `200`. Ошибки: `400`, `401`, `403`, `404`, `409`, `500`.

#### DELETE `/api/products/:id` — `admin`

Ответ `200`: `{ "data": { "id": "uuid", "deleted": true } }`. Ошибки: `400`, `401`, `403`, `404`, `500`.

### 5.3. Категории

#### GET `/api/categories` — публичный

Список категорий с количеством товаров. Тело запроса отсутствует, заголовки не требуются.

Ответ `200`:

```json
{ "data": [ { "id": "uuid", "slug": "audio", "name": "Audio", "description": "Наушники и колонки",
  "createdAt": "2026-11-29T...", "_count": { "products": 2 } } ] }
```

Ошибки: `500`.

#### GET `/api/categories/:id` — публичный

Параметр пути: `:id` — UUID категории. Категория вместе с товарами через Prisma `include`.

Ответ `200`:

```json
{ "data": { "id": "uuid", "slug": "audio", "name": "Audio",
  "products": [ { "id": "uuid", "slug": "nothing-ear-2", "name": "Nothing Ear (2)", "price": "149.00" } ] } }
```

Ошибки: `400` (`id` не UUID), `404` (`Category not found`), `500`.

#### POST `/api/categories` — `admin`

Заголовки: `Content-Type: application/json`, `Authorization: Bearer <adminToken>`.

Request Body (обязательные поля — `slug`, `name`):

```json
{ "slug": "wearables", "name": "Wearables", "description": "Часы и устройства" }
```

Ответ `201`: `{ "data": { "id": "uuid", "slug": "wearables", "name": "Wearables", "description": "...", "createdAt": "..." } }`.

Ошибки: `400` (валидация), `401` (нет JWT), `403` (роль `user`), `409` (дубль `slug`), `500`.

#### PATCH `/api/categories/:id` — `admin`

Заголовки те же. Параметр пути: `:id` — UUID. Частичное изменение: достаточно одного из `slug`, `name`, `description`.

```json
{ "name": "Wearables & Audio" }
```

Ответ `200`: обновлённая категория в `{ "data": ... }`. Ошибки: `400`, `401`, `403`, `404`, `409`, `500`.

#### DELETE `/api/categories/:id` — `admin`

Заголовок: `Authorization: Bearer <adminToken>`. Тело отсутствует.

Ответ `200`: `{ "data": { "id": "uuid", "deleted": true } }`. Ошибки: `400`, `401`, `403`, `404`, `409` (в категории есть товары — `ON DELETE RESTRICT`), `500`.

### 5.4. Характеристики

#### GET `/api/attributes` — публичный

Query-параметр `productId` (UUID) — необязательный фильтр по товару. Тело отсутствует.

Ответ `200`:

```json
{ "data": [ { "id": "uuid", "productId": "uuid", "key": "driver", "value": "11 mm custom dynamic",
  "product": { "id": "uuid", "name": "Nothing Ear (2)", "slug": "nothing-ear-2" } } ] }
```

Ошибки: `400` (некорректный `productId`), `500`.

#### GET `/api/attributes/:id` — публичный

Параметр пути: `:id` — UUID характеристики. Ответ `200`: `{ "data": { "...", "product": { "id": "...", "name": "...", "slug": "..." } } }`. Ошибки: `400`, `404` (`Attribute not found`), `500`.

#### POST `/api/attributes` — `admin`

Заголовки: `Content-Type: application/json`, `Authorization: Bearer <adminToken>`.

Request Body (обязательные поля — `productId`, `key`, `value`):

```json
{ "productId": "uuid-товара", "key": "battery", "value": "Up to 36 hours" }
```

Ответ `201`: созданная характеристика с вложенным `product` в `{ "data": ... }`. Ошибки: `400` (валидация или несуществующий `productId`), `401`, `403`, `409` (пара `productId + key` уже есть), `500`.

#### PATCH `/api/attributes/:id` — `admin`

Частичное изменение полей `productId`, `key`, `value`.

```json
{ "value": "Up to 40 hours" }
```

Ответ `200`. Ошибки: `400`, `401`, `403`, `404`, `409`, `500`.

#### DELETE `/api/attributes/:id` — `admin`

Ответ `200`: `{ "data": { "id": "uuid", "deleted": true } }`. Ошибки: `400`, `401`, `403`, `404`, `500`.

### 5.5. Остатки

#### GET `/api/stock` — `user`, `admin`

Заголовок: `Authorization: Bearer <token>`. Тело отсутствует. Каждая запись содержит вычисляемое поле `available = quantity - reserved`.

Ответ `200`:

```json
{ "data": [ { "id": "uuid", "productId": "uuid", "quantity": 42, "reserved": 3, "available": 39,
  "product": { "id": "uuid", "name": "Nothing Ear (2)", "slug": "nothing-ear-2" } } ] }
```

Ошибки: `401` (нет JWT), `403` — для гостя маршрут тоже недоступен до аутентификации, `500`.

#### GET `/api/stock/:id` — `user`, `admin`

Параметр пути: `:id` — UUID записи остатка. Ответ `200`: одна запись с `available` и `product` в `{ "data": ... }`. Ошибки: `400`, `401`, `404` (`Stock record not found`), `500`.

#### POST `/api/stock` — `admin`

Заголовки: `Content-Type: application/json`, `Authorization: Bearer <adminToken>`.

Request Body (обязательные поля — `productId`, `quantity`; `reserved` по умолчанию `0`):

```json
{ "productId": "uuid-товара", "quantity": 42, "reserved": 3 }
```

Ответ `201`: запись с `available: 39` в `{ "data": ... }`. Ошибки: `400` (валидация, несуществующий `productId` или `reserved > quantity`), `401`, `403`, `409` (остаток для товара уже существует), `500`.

#### PATCH `/api/stock/:id` — `admin`

Частичное изменение `quantity` и/или `reserved`.

```json
{ "quantity": 50, "reserved": 5 }
```

Ответ `200`: обновлённая запись с пересчитанным `available`. Ошибки: `400`, `401`, `403`, `404`, `500`.

#### DELETE `/api/stock/:id` — `admin`

Ответ `200`: `{ "data": { "id": "uuid", "deleted": true } }`. Ошибки: `400`, `401`, `403`, `404`, `500`.

### 5.6. Проверка API (curl)

Полный сценарий: регистрация → вход → CRUD → проверка прав.

```bash
BASE=http://localhost:3000/api

# 1. Открытый список товаров
curl -s "$BASE/products" | jq .

# 2. Регистрация обычного пользователя
curl -s -X POST "$BASE/auth/register" -H 'Content-Type: application/json' \
  -d '{"name":"Demo User","email":"user@nothing.local","password":"User12345"}' | jq .

# 3. Вход администратора
ADMIN_TOKEN=$(curl -s -X POST "$BASE/auth/login" -H 'Content-Type: application/json' \
  -d '{"email":"admin@nothing.local","password":"Admin12345"}' | jq -r .data.accessToken)

# 4. Кто я
curl -s "$BASE/auth/me" -H "Authorization: Bearer $ADMIN_TOKEN" | jq .

# 5. Ошибки: без токена -> 401, с ролью user -> 403
curl -i -s -X POST "$BASE/products" -H 'Content-Type: application/json' -d '{}'
USER_TOKEN=$(curl -s -X POST "$BASE/auth/login" -H 'Content-Type: application/json' \
  -d '{"email":"user@nothing.local","password":"User12345"}' | jq -r .data.accessToken)
curl -i -s -X POST "$BASE/products" -H "Authorization: Bearer $USER_TOKEN" \
  -H 'Content-Type: application/json' -d '{}'

# 6. CREATE: взять id категории и создать товар
CATEGORY_ID=$(curl -s "$BASE/categories" | jq -r '.data[0].id')
curl -s -X POST "$BASE/products" -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H 'Content-Type: application/json' \
  -d "{\"slug\":\"nothing-ear-3\",\"name\":\"Nothing Ear (3)\",\"price\":199.00,\"categoryId\":\"$CATEGORY_ID\"}" | jq .

# 7. READ: список и один товар
curl -s "$BASE/products?search=ear" | jq .
PRODUCT_ID=$(curl -s "$BASE/products" | jq -r '.items[0].id')
curl -s "$BASE/products/$PRODUCT_ID" | jq .          # include category, attributes, stock

# 8. UPDATE
curl -s -X PATCH "$BASE/products/$PRODUCT_ID" -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H 'Content-Type: application/json' -d '{"price":179.00}' | jq .

# 9. Связанные данные и остатки
curl -s "$BASE/products/$PRODUCT_ID/attributes" | jq .
curl -s "$BASE/stock" -H "Authorization: Bearer $USER_TOKEN" | jq .

# 10. DELETE
curl -s -X DELETE "$BASE/products/$PRODUCT_ID" -H "Authorization: Bearer $ADMIN_TOKEN" | jq .
curl -i -s "$BASE/products/$PRODUCT_ID"          # 404
```

Коды, которые нужно увидеть: `200`, `201`, `400`, `401`, `403`, `404`, `409`, `500` (последний — при непредвиденной ошибке сервера; в нормальном сценарии не возникает).

### 5.7. Автоматические тесты

**Локально без базы:**

```bash
npm test
```

10 тестов покрывают health-check, `401` без JWT, `403` для `user`, прохождение `requireRole` для `admin`, валидацию, запрет назначить себе `role: admin`, некорректный UUID, `me` по JWT и `404`. Ещё 6 интеграционных тестов автоматически пропускаются, если PostgreSQL недоступен.

**Все тесты, включая интеграционные с PostgreSQL:**

```bash
# 1. Поднять PostgreSQL и задать DATABASE_URL в .env
npx prisma migrate deploy
npm run db:seed
RUN_DB_TESTS=1 npm test
```

Интеграционные тесты (`test/integration.test.js`) проверяют реальные запросы к БД: список товаров со связанными категориями, `include` характеристик и остатков, полный CRUD-цикл, `409` при дубле slug, `400` при неверном внешнем ключе, регистрацию/login и `401` для остатков без JWT.

**Автоматический запуск в GitHub Actions:** [`.github/workflows/tests.yml`](.github/workflows/tests.yml) срабатывает при каждом `push`, `pull_request` и вручную (`workflow_dispatch`). Workflow поднимает сервис PostgreSQL 16, выполняет `npm ci`, `prisma generate`, `migrate deploy`, `db:seed`, запускает **все 16 тестов** на Node.js 20 и 22 и проверяет схему через `prisma validate`. Статус виден во вкладке Actions репозитория.

Готовый сценарий для защиты (запуск, регистрация, login, JWT, проверка прав `user`/`admin`, полный CRUD) — в [`docs/demo.md`](docs/demo.md). Для Postman можно импортировать [`docs/postman_collection.json`](docs/postman_collection.json) — в нём 19 запросов с автоматическим сохранением токенов.

---

## 6. Структура проекта

```
nothing-catalog-api/
├── docs/
│   ├── erd.png                 # ER-диаграмма
│   ├── generate_erd.py         # генератор диаграммы
│   ├── report.md               # пояснительная записка
│   ├── demo.md                 # сценарий демонстрации
│   └── postman_collection.json # коллекция запросов
├── prisma/
│   ├── schema.prisma           # модели и связи
│   ├── migrations/             # SQL-миграция
│   └── seed.js                 # тестовые данные
├── src/
│   ├── app.js / server.js
│   ├── config/                 # env, PrismaClient
│   ├── middleware/             # auth, validate, errorHandler
│   ├── validators/             # схемы валидации
│   ├── services/               # бизнес-логика и Prisma-запросы
│   ├── controllers/
│   ├── routes/
│   └── utils/
├── test/
│   ├── api.test.js             # 10 тестов без БД
│   └── integration.test.js     # 6 тестов с PostgreSQL
├── .github/workflows/tests.yml # CI: push/PR → PostgreSQL → 16 тестов
├── .env.example
└── README.md
```

---

## 7. Автор

**Sven-itTT** · версия 1.0.0 · 29.11.2026  
Репозиторий: https://github.com/Sven-itTT/nothing-catalog-api
