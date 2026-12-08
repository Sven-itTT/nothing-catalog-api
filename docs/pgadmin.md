# Работа через pgAdmin (вариант для учебы)

**Коротко:** pgAdmin — это графическая программа для просмотра и администрирования базы PostgreSQL. Сами данные хранит PostgreSQL, но показывать структуру, таблицы и запросы мы будем именно через pgAdmin.

В архиве уже есть всё, чтобы не ставить PostgreSQL вручную:

| Файл | Назначение |
|---|---|
| `SHOW_PGADMIN.cmd` | Главный файл. Поднимает портативный PostgreSQL, запускает API, запускает **все 16 тестов** и открывает pgAdmin, если он установлен. |
| `PGADMIN_COLLEGE.cmd` | Если на учебном компьютере **уже есть PostgreSQL + pgAdmin**: спрашивает данные подключения и запускает тесты без портативной базы. |
| `sql/pgadmin_setup.sql` | Готовый SQL: создаёт 5 таблиц, связи и тестовые данные. Выполняется в Query Tool pgAdmin. |
| `sql/pgadmin_queries.sql` | 7 готовых SELECT-запросов для показа преподавателю. |
| `docs/erd.png` | ER-диаграмма (5 сущностей, PK/FK, связи 1:N и 1:1). |

---

## 1. Что делать за компьютером (порядок)

### Шаг 1. Распаковать и запустить один файл

1. Распакуйте `nothing-catalog-PGADMIN.zip` в любую папку (например, `C:\demo`).
2. Двойным щелчком запустите **`SHOW_PGADMIN.cmd`** (в корне распакованной папки).
3. Дождитесь строки:

```text
DONE. Show this window: expect 16/16 tests passed.
```

Это главное, что показываем: `pass 16`, `fail 0`. Окно не закрывайте.

> Если на учебном ПК уже стоит PostgreSQL на порту 5432, портативный сервер не запустится — используйте `PGADMIN_COLLEGE.cmd` (см. раздел 3).

### Шаг 2. Подключить базу в pgAdmin

1. Откройте **pgAdmin 4** (в меню Пуск или ярлык на рабочем столе). `SHOW_PGADMIN.cmd` попытается открыть его сам, но иногда нужно открыть вручную.
2. В левой панели: **Object → Register → Server…**
3. Вкладка **General**:
   - **Name:** `Nothing Catalog`
4. Вкладка **Connection**:
   - **Host name/address:** `127.0.0.1`
   - **Port:** `5432`
   - **Maintenance database:** `postgres`
   - **Username:** `postgres`
   - **Password:** `postgres`
   - поставьте галочку **Save password**.
5. Нажмите **Save**. В дереве появится `Servers → Nothing Catalog → Databases → nothing_catalog`.

### Шаг 3. Показать структуру и данные

1. Разверните `nothing_catalog → Schemas → public → Tables`.
   Видно ровно 5 таблиц: `users`, `categories`, `products`, `attributes`, `stock`.
2. Правый клик по `products` → **View/Edit Data → First 100 Rows** — видны товары, цены, `category_id`.
3. Правый клик по `nothing_catalog` → **Query Tool**.
4. В Query Tool: **File → Open** → `sql/pgadmin_queries.sql` → **F5** (Execute).
   Покажите запросы 1–7 по очереди:
   - 5 сущностей;
   - количество записей в каждой таблице;
   - категории → товары (связь **1:N**);
   - карточка товара: категория + характеристики + остаток (то, что делает Prisma `include`);
   - отчёт по остаткам `available = quantity - reserved`;
   - пользователи и роли (без `password_hash`);
   - первичные и внешние ключи.
5. Откройте `docs/erd.png` — та же структура в виде диаграммы.

### Шаг 4. Если база пустая или вы используете свой PostgreSQL

В Query Tool откройте **`sql/pgadmin_setup.sql`** и нажмите **F5**.
Скрипт очистит схему `public` в базе `nothing_catalog` и создаст все 5 таблиц с тестовыми данными.

> ⚠️ Запускайте `pgadmin_setup.sql` **только** в базе `nothing_catalog` — он удаляет существующие таблицы в выбранной базе.

### Шаг 5. Что сказать преподавателю

1. Тема: REST API каталога товаров в стиле Nothing; Node.js, Express, Prisma, PostgreSQL.
2. В pgAdmin видны 5 таблиц и связи: `categories → products` (**1:N**, `RESTRICT`), `products → attributes` (**1:N**, `CASCADE`), `products → stock` (**1:1**).
3. ER-диаграмма в `docs/erd.png` совпадает со структурой в pgAdmin.
4. `GET /products/:id` собирает те же данные через Prisma `include` — запрос №4 в `pgadmin_queries.sql`.
5. Тесты: 16/16 пройдено (окно `SHOW_PGADMIN.cmd`).
6. Код и CI: https://github.com/Sven-itTT/nothing-catalog-api

---

## 2. Полезные адреса после запуска

| Что | Где |
|---|---|
| Проверка API | http://localhost:3000/api/health |
| Список товаров | http://localhost:3000/api/products |
| pgAdmin | окно программы (Server → Nothing Catalog) |
| ER-диаграмма | `docs/erd.png` |
| Тесты | окно `SHOW_PGADMIN.cmd`: `pass 16`, `fail 0` |

Учётные данные для входа в API (создаются seed-ом):

| Email | Пароль | Роль |
|---|---|---|
| `admin@nothing.local` | `Admin12345` | ADMIN |
| `user@nothing.local` | `User12345` | USER |

---

## 3. Если PostgreSQL уже установлен на учебном компьютере

Используйте `PGADMIN_COLLEGE.cmd`:

1. Создайте базу `nothing_catalog` в pgAdmin: правый клик **Databases → Create → Database…**, имя `nothing_catalog`, **Save**.
2. Запустите `PGADMIN_COLLEGE.cmd` и ответьте на вопросы:
   - Host — `127.0.0.1` (или адрес учебного сервера);
   - Port — `5432`;
   - User — обычно `postgres`;
   - Password — пароль, который знаете вы/преподаватель;
   - Database — `nothing_catalog`.
3. Скрипт сам запишет `.env` и запустит тесты.
4. Если таблицы ещё пустые — выполните `sql/pgadmin_setup.sql` в Query Tool, затем запустите тесты ещё раз.

---

## 4. Частые проблемы

| Проблема | Причина и решение |
|---|---|
| `Connection refused` в pgAdmin | Сервер PostgreSQL не запущен. Перезапустите `SHOW_PGADMIN.cmd` и не закрывайте его окно. |
| pgAdmin просит пароль каждый раз | Поставьте галочку **Save password** при регистрации сервера. Пароль портативной базы — `postgres`. |
| Порт 5432 занят | На ПК уже работает другой PostgreSQL. Используйте `PGADMIN_COLLEGE.cmd` с его параметрами либо остановите чужой сервер. |
| В таблицах нет данных | Выполните `sql/pgadmin_setup.sql` в Query Tool выбранной базы. |
| `fail` в тестах вместо `pass 16` | Убедитесь, что выполнен setup.sql и `.env` указывает на ту же базу, которую вы открыли в pgAdmin. |
| pgAdmin не открылся | Откройте его вручную из меню Пуск — база и так уже запущена скриптом. |
