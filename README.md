
# 1. Клонировать репозиторий
git clone https://github.com/Sven-itTT/nothing-catalog-api.git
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
