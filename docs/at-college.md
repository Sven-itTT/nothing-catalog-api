# Памятка: что делать за компьютером в училище

Короткий план от момента, когда вы сели за комп, до показа преподавателю.
Все команды выполняются в терминале (Git Bash, PowerShell или обычная консоль).

---

## 0. Дома / перед выходом (5 минут)

- [ ] Возьмите с собой **свой ноутбук** — на нём уже всё настроено и проверено. Это надёжный вариант.
- [ ] Если планируете работать на учебном компьютере, заранее сохраните в телефон:
  - ссылку на репозиторий: `https://github.com/Sven-itTT/nothing-catalog-api`
  - пару администратора: `admin@nothing.local` / `Admin12345`
  - пару пользователя: `user@nothing.local` / `User12345`
  - **Connection string облачной базы Neon** (если используете облако) — это главное, что экономит время на другом ПК.
- [ ] Файлы `docs/report.md`, `docs/erd.png`, `docs/demo.md`, видео-инструкцию держите под рукой (флешка/телефон/Google Disk).

> **Будет ли та же проблема на другом компьютере?** Да, если там нет PostgreSQL: Prisma выдаст `P1001 Can't reach database server at localhost:5432`. Это не ошибка кода — просто база не запущена. Чтобы не повторять установку, используйте облачную базу: создайте её один раз дома, сохраните строку подключения в телефоне и вставляйте на любом компьютере. Всё остальное (клонирование, `npm install`, миграции, seed) одинаково.

> **Если Neon выдаёт «Something went wrong»** — попробуйте https://supabase.com: вход через GitHub → **New project** → придумайте пароль БД → подождите 1–2 минуты → **Project Settings → Database → Connection string (URI)**. Это тоже обычный PostgreSQL, и он подходит без изменений кода. Скопируйте строку в телефон.

---

## 1B. Рабочий компьютер — один запуск (самый простой путь)

На рабочем ПК **не нужно** ставить PostgreSQL и набирать много команд. Достаточно:

1. Скачайте/клонируйте репозиторий на рабочий ПК.
2. Двойным щелчком запустите `setup-school.cmd` (файл в корне проекта).
3. Вставьте сохранённую в телефоне строку подключения, когда скрипт спросит `DATABASE_URL`.
4. JWT_SECRET можно просто оставить пустым — нажмите Enter.

Скрипт сам: проверит Node.js, установит зависимости, создаст `.env`, применит миграции, загрузит seed и запустит тесты.

После этого откройте **два терминала** в папке проекта:

```powershell
npm.cmd start
```

```powershell
npm.cmd run db:studio
```

> Если Windows ругается на запуск `.cmd` — откройте папку проекта в Проводнике, в адресной строке наберите `cmd` и Enter, затем введите `setup-school.cmd`.

---

## 1. Проверьте, что есть на компьютере

```bash
node -v
npm -v
git --version
where psql      # Windows: where psql   /   Linux/macOS: which psql
```

- `node -v` должен быть **20 или старше**.
- Если Node.js нет — скачайте LTS с https://nodejs.org (нужны права администратора),
  либо работайте на своём ноутбуке.
- Если `psql` не найден — перейдите к **варианту Б**.

---

## 2A. Вариант А — PostgreSQL установлен локально

```bash
git clone https://github.com/Sven-itTT/nothing-catalog-api.git
cd nothing-catalog-api
npm install
copy .env.example .env          # Linux/macOS: cp .env.example .env
```

Откройте `.env` в блокноте и задайте:

```env
DATABASE_URL="postgresql://postgres:ВАШ_ПАРОЛЬ@localhost:5432/nothing_catalog?schema=public"
JWT_SECRET="любая_длинная_случайная_строка"
```

Создайте базу (один раз, если её ещё нет):

```bash
psql -U postgres -c "CREATE DATABASE nothing_catalog;"
```

Подготовьте схему и данные:

```bash
npx prisma migrate deploy
npm run db:seed
npm start
```

---

## 2B. Вариант Б — PostgreSQL нет (бесплатное облако)

1. Зайдите на https://neon.tech (или supabase.com), зарегистрируйтесь, создайте проект и базу.
2. Скопируйте **Connection string** вида
   `postgresql://user:password@ep-xxx.region.aws.neon.tech/neondb?sslmode=require`.
3. В `.env` вставьте его в `DATABASE_URL`, задайте `JWT_SECRET`.
4. Далее те же команды:

```bash
npx prisma migrate deploy
npm run db:seed
npm start
```

> Важно: `.env` — локальный файл. **Не** добавляйте его в git и не публикуйте скриншоты с паролями.

---

## 3. Убедитесь, что сервер работает

Откройте в браузере: **http://localhost:3000/api/health**

Должно быть `{"status":"ok",...}`. Если видите `500` — проверьте `DATABASE_URL`
и то, что выполнены `migrate deploy` и `db:seed`.

Запустите тесты:

```bash
npm test
```

Ожидается `pass 10`, `skipped 6` (интеграционные пропускаются без `RUN_DB_TESTS=1`).

---

## 4. Что показывать преподавателю (5–7 минут)

### Вариант 1 — Postman (самый наглядный)

1. Откройте Postman → **Import** → файл `docs/postman_collection.json`.
2. В переменных коллекции уже выставлен `baseUrl = http://localhost:3000/api`.
3. Выполните по порядку:

| # | Запрос | Ожидаемый результат |
|---|---|---|
| 1 | `Auth → Register` | **201**, роль USER, нет `passwordHash` |
| 2 | `Auth → Login (admin)` | **200**, токен сохраняется в `adminToken` |
| 3 | `Auth → Login (user)` | **200**, токен в `userToken` |
| 4 | `Auth → Me` | **200**, данные из JWT |
| 5 | `Public → Products list` | **200**, список + `_count` |
| 6 | `Public → Product by id` | **200**, вложенные category/attributes/stock |
| 7 | `Roles → Without token` | **401** |
| 8 | `Roles → User → Admin route` | **403** |
| 9 | `Roles → Admin → Admin route` | **201** |
| 10 | `Products CRUD (admin)` | 201 → 200 → 200 → 200 → 404 |

### Вариант 2 — curl в терминале

Готовый сценарий с командами и ожидаемыми кодами — в `docs/demo.md`
(или включите на экране видео-инструкцию `nothing-catalog-api-submission-guide.mp4`).

---

## 5. Что сказать на защите (коротко)

1. Тема: REST API каталога товаров в стиле Nothing; стек Node.js, Express, Prisma, PostgreSQL.
2. Показать **ER-диаграмму** из README / записки: 5 сущностей, PK/FK, связи 1:N и 1:1.
3. Архитектура: `Route → Controller → Service → Prisma → PostgreSQL`.
4. Показать CRUD товара и связанную выборку через `include`.
5. Показать регистрацию, login, JWT и `/auth/me`.
6. Сравнить три запроса: без токена **401**, `user` → **403**, `admin` → **201**.
7. Показать ошибки: `400`, `404`, `409` и результаты `npm test`.
8. Сказать, что код и документация на GitHub, CI зелёный во вкладке Actions.

---

## 6. Финальный чек-лист перед уходом

- [ ] Сервер запущен, `/api/health` → 200
- [ ] Postman-коллекция импортирована, токены сохраняются
- [ ] Показаны 401 / 403 / 201 и полный CRUD
- [ ] ER-диаграмма открыта в README и в `docs/report.md`
- [ ] Ссылка на репозиторий открыта в браузере:
      https://github.com/Sven-itTT/nothing-catalog-api
- [ ] `npm test` запущен и показывает 10/10

---

## Если что-то пошло не так

| Проблема | Что делать |
|---|---|
| `npm install` не работает | Проверьте интернет; попробуйте `npm ci` |
| PowerShell ругается: «Невозможно загрузить npm.ps1, выполнение сценариев отключено» | Это политика безопасности Windows. Самый быстрый выход: набирайте `npm.cmd` вместо `npm`, например `npm.cmd run db:studio`. Либо откройте **Git Bash** / **Command Prompt** и работайте там — там этой ошибки нет. |
| Сервер пишет `500` на БД-запросах | Проверьте `DATABASE_URL`, выполните `migrate deploy` и `db:seed` |
| `psql` не найден | Используйте облако Neon (вариант Б) |
| Нет прав ставить Node | Работайте на своём ноутбуке; на уче́бном компе покажите видео и репозиторий |
| Postman не установлен | Используйте curl по `docs/demo.md` или встроенный браузер для GET-запросов |
