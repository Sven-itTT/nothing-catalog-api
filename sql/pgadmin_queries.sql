-- ============================================================
-- NOTHING / CATALOG API - demonstrating the database in pgAdmin
-- Open each query with F5 (Execute) and show the result to the teacher.
-- Run these ONLY after pgadmin_setup.sql.
-- ============================================================

-- 1. Five entities of the project
SELECT tablename AS "table"
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;


-- 2. How many records are in every table
SELECT 'users'      AS entity, count(*) FROM users
UNION ALL SELECT 'categories',  count(*) FROM categories
UNION ALL SELECT 'products',    count(*) FROM products
UNION ALL SELECT 'attributes',  count(*) FROM attributes
UNION ALL SELECT 'stock',       count(*) FROM stock
ORDER BY entity;


-- 3. Categories with their products (1:N relationship)
SELECT c.name       AS category,
       p.name       AS product,
       p.price,
       p.slug
FROM categories c
JOIN products p ON p.category_id = c.id
ORDER BY c.name, p.name;


-- 4. Full card of one product: category + attributes + stock
--    This is what Prisma does with `include` in GET /products/:id
SELECT p.name       AS product,
       c.name       AS category,
       p.price,
       a.key        AS attribute,
       a.value,
       s.quantity,
       s.reserved
FROM products p
JOIN categories c   ON c.id = p.category_id
LEFT JOIN attributes a ON a.product_id = p.id
LEFT JOIN stock s      ON s.product_id = p.id
ORDER BY p.name, a.key;


-- 5. Stock report: available = quantity - reserved
SELECT p.name       AS product,
       s.quantity,
       s.reserved,
       s.quantity - s.reserved AS available
FROM stock s
JOIN products p ON p.id = s.product_id
ORDER BY available ASC;


-- 6. Users and roles (password_hash is intentionally NOT selected)
SELECT name, email, role, created_at
FROM users
ORDER BY role, email;


-- 7. Primary keys / foreign keys shown by pgAdmin system catalog
SELECT tc.table_name   AS "table",
       tc.constraint_type AS type,
       tc.constraint_name AS constraint
FROM information_schema.table_constraints tc
WHERE tc.table_schema = 'public'
  AND tc.constraint_type IN ('PRIMARY KEY', 'FOREIGN KEY', 'UNIQUE')
ORDER BY tc.table_name, tc.constraint_type;
