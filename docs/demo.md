# Демонстрация API на защите

Сценарий показывает запуск проекта, регистрацию, вход, JWT, проверку прав `user`/`admin` и полный CRUD. Все команды выполняются из корня проекта.

---

## 0. Подготовка (до защиты)

```bash
npm install
cp .env.example .env          # Windows: copy .env.example .env
# в .env указать реальные DATABASE_URL и JWT_SECRET
npx prisma migrate deploy
npm run db:seed
npm run dev
```

Ожидаемый вывод сервера: `NOTHING.CATALOG API -> http://localhost:3000/api`.

Проверка готовности:

```bash
curl -i http://localhost:3000/api/health
```

Ожидается `HTTP/1.1 200 OK` и JSON:

```json
{"status":"ok","service":"nothing-catalog-api","version":"1.0.0","timestamp":"..."}
```

Seed создаёт учётные записи:

| Email | Пароль | Роль |
|---|---|---|
| `user@nothing.local` | `User12345` | USER |
| `admin@nothing.local` | `Admin12345` | ADMIN |

---

## 1. Регистрация

```bash
BASE=http://localhost:3000/api

curl -i -X POST "$BASE/auth/register" -H 'Content-Type: application/json' \
  -d '{"name":"Demo User","email":"demo@nothing.local","password":"User12345"}'
```

Ожидается **201** и объект пользователя без `passwordHash`.

Повторный запрос → **409** (`Email is already registered`).

Попытка назначить себе роль:

```bash
curl -i -X POST "$BASE/auth/register" -H 'Content-Type: application/json' \
  -d '{"name":"Hacker","email":"hacker@nothing.local","password":"User12345","role":"ADMIN"}'
```

Ожидается **400** с сообщением обUnexpected field `role`.

---

## 2. Login и JWT

```bash
ADMIN_TOKEN=$(curl -s -X POST "$BASE/auth/login" -H 'Content-Type: application/json' \
  -d '{"email":"admin@nothing.local","password":"Admin12345"}' | jq -r .data.accessToken)

USER_TOKEN=$(curl -s -X POST "$BASE/auth/login" -H 'Content-Type: application/json' \
  -d '{"email":"user@nothing.local","password":"User12345"}' | jq -r .data.accessToken)

echo "$ADMIN_TOKEN" | cut -c1-40
```

Ожидается **200** и `data.accessToken`. Токен можно показать на jwt.io: в payload видны `sub`, `email`, `name`, `role`, `exp`.

Неверные данные:

```bash
curl -i -X POST "$BASE/auth/login" -H 'Content-Type: application/json' \
  -d '{"email":"admin@nothing.local","password":"WrongPassword"}'
```

Ожидается **401** с сообщением `Invalid email or password` — таким же, как для несуществующего email.

---

## 3. Текущий пользователь по JWT

```bash
curl -i "$BASE/auth/me" -H "Authorization: Bearer $USER_TOKEN"
curl -i "$BASE/auth/me"
curl -i "$BASE/auth/me" -H "Authorization: Bearer broken.token"
```

Ожидается соответственно: **200** с `{ id, name, email, role }`, **401**, **401**. В ответе нет пароля и секретов.

---

## 4. Публичное чтение и связанные данные

```bash
curl -s "$BASE/products" | jq .
PRODUCT_ID=$(curl -s "$BASE/products" | jq -r '.items[0].id')
curl -s "$BASE/products/$PRODUCT_ID" | jq .
curl -s "$BASE/products/$PRODUCT_ID/attributes" | jq .
```

Ожидается **200**. В ответе `GET /products/:id` присутствуют вложенные `category`, `attributes` и `stock` — это демонстрация Prisma `include`.

---

## 5. Проверка прав ролей

| Запрос | Ожидаемый статус |
|---|---|
| `POST /api/products` без заголовка Authorization | **401** |
| `POST /api/products` с `USER_TOKEN` | **403** |
| `POST /api/products` с `ADMIN_TOKEN` | **201** |
| `GET /api/stock` без токена | **401** |
| `GET /api/stock` с `USER_TOKEN` | **200** |

```bash
curl -i -X POST "$BASE/products" -H 'Content-Type: application/json' -d '{}'

curl -i -X POST "$BASE/products" -H "Authorization: Bearer $USER_TOKEN" \
  -H 'Content-Type: application/json' -d '{}'

curl -i "$BASE/stock" -H "Authorization: Bearer $USER_TOKEN"
```

---

## 6. Полный CRUD товара (от лица администратора)

```bash
CATEGORY_ID=$(curl -s "$BASE/categories" | jq -r '.data[0].id')

# CREATE -> 201
CREATED=$(curl -s -X POST "$BASE/products" -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H 'Content-Type: application/json' \
  -d "{\"slug\":\"nothing-ear-3\",\"name\":\"Nothing Ear (3)\",\"price\":199.00,\"categoryId\":\"$CATEGORY_ID\"}")
echo "$CREATED" | jq .
NEW_ID=$(echo "$CREATED" | jq -r .data.id)

# READ -> 200
curl -i "$BASE/products/$NEW_ID"

# UPDATE -> 200
curl -s -X PATCH "$BASE/products/$NEW_ID" -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H 'Content-Type: application/json' -d '{"price":179.00}' | jq .

# DELETE -> 200
curl -i -X DELETE "$BASE/products/$NEW_ID" -H "Authorization: Bearer $ADMIN_TOKEN"

# READ после удаления -> 404
curl -i "$BASE/products/$NEW_ID"
```

---

## 7. Валидация и конфликты

```bash
# Некорректный UUID -> 400
curl -i "$BASE/products/not-a-uuid"

# Дубль slug -> 409
curl -i -X POST "$BASE/products" -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H 'Content-Type: application/json' \
  -d "{\"slug\":\"nothing-ear-2\",\"name\":\"Duplicate\",\"price\":1,\"categoryId\":\"$CATEGORY_ID\"}"
```

---

## 8. Вариант с Postman

1. Импортируйте [`postman_collection.json`](postman_collection.json) в Postman (Import → File).
2. В переменных коллекции задайте `baseUrl = http://localhost:3000/api`.
3. Выполните `Auth / Login admin` — токен автоматически сохранится в переменную `adminToken`.
4. Выполните `Auth / Login user` — токен сохранится в `userToken`.
5. Пройдите папки `Public`, `Roles`, `Products CRUD` в порядке сверху вниз.
6. Покажите на экране Status Code и Body каждого ответа.

---

## 9. Вариант с Prisma Studio

```bash
npm run db:studio
```

Откроется `http://localhost:5555` — визуально видны таблицы `users`, `categories`, `products`, `attributes`, `stock`, их записи и связи. Используется как дополнение к ER-диаграмме, но не вместо неё.

---

## 10. Чек-лист для преподавателя

- [ ] ER-диаграмма показана в README.md и пояснительной записке
- [ ] Сервер запущен, `/api/health` → 200
- [ ] Регистрация → 201, повтор → 409, попытка role=admin → 400
- [ ] Login admin/user → 200, неверный пароль → 401
- [ ] JWT виден на jwt.io, `/auth/me` → 200 без пароля
- [ ] Нет токена → 401, user на admin-маршруте → 403, admin → 201
- [ ] CRUD товара: 201 → 200 → 200 → 200 → 404
- [ ] Связанные данные через `include` показаны
- [ ] `npm test` — 10/10 тестов (ещё 6 интеграционных — с PostgreSQL)
- [ ] GitHub Actions: зелёный статус workflow Tests на Node.js 20 и 22
