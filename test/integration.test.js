import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { PrismaClient } from '@prisma/client';

process.env.JWT_SECRET ||= 'test-only-secret-do-not-use-in-production';
process.env.DATABASE_URL ||= 'postgresql://postgres:postgres@localhost:5432/nothing_catalog_test';

const prisma = new PrismaClient();
const { createApp } = await import('../src/app.js');
const app = createApp();

// Integration tests run only when a real PostgreSQL is reachable.
// CI sets RUN_DB_TESTS=1 after migrations and seed. Locally they skip silently.
let dbReady = false;
try {
  await prisma.$queryRaw`SELECT 1`;
  const count = await prisma.product.count();
  dbReady = process.env.RUN_DB_TESTS === '1' && count > 0;
} catch {
  dbReady = false;
}

const integrationTest = dbReady ? test : test.skip;

const tokenFor = (role) =>
  jwt.sign(
    { sub: '00000000-0000-4000-8000-000000000001', email: `${role}@test.local`, name: role, role },
    process.env.JWT_SECRET,
    { expiresIn: '1h' },
  );

const uniqueSlug = () => `ci-product-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

integrationTest('GET /api/products returns seeded products with category and _count', async () => {
  const response = await request(app).get('/api/products');
  assert.equal(response.status, 200);
  assert.ok(Array.isArray(response.body.items));
  assert.ok(response.body.items.length >= 4);
  assert.ok(response.body.items[0].category);
  assert.equal(typeof response.body.items[0]._count.attributes, 'number');
  assert.ok(response.body.meta.total >= 4);
});

integrationTest('GET /api/products/:id includes category, attributes and stock', async () => {
  const seeded = await prisma.product.findFirst({
    where: { slug: 'nothing-ear-2' },
    select: { id: true },
  });
  assert.ok(seeded, 'seed data is required');

  const response = await request(app).get(`/api/products/${seeded.id}`);
  assert.equal(response.status, 200);
  assert.equal(response.body.data.category.slug, 'audio');
  assert.ok(response.body.data.attributes.length >= 1);
  assert.ok(response.body.data.stock.quantity >= 0);
});

integrationTest('full CRUD cycle: create, read, patch, delete, 404', async () => {
  const category = await prisma.category.findFirst({ where: { slug: 'audio' }, select: { id: true } });
  const slug = uniqueSlug();
  const admin = tokenFor('ADMIN');

  const created = await request(app)
    .post('/api/products')
    .set('Authorization', `Bearer ${admin}`)
    .send({ slug, name: 'CI Test Product', price: 12.5, categoryId: category.id });
  assert.equal(created.status, 201, JSON.stringify(created.body));
  const id = created.body.data.id;

  const read = await request(app).get(`/api/products/${id}`);
  assert.equal(read.status, 200);
  assert.equal(read.body.data.name, 'CI Test Product');

  const patched = await request(app)
    .patch(`/api/products/${id}`)
    .set('Authorization', `Bearer ${admin}`)
    .send({ price: 99.9 });
  assert.equal(patched.status, 200);
  assert.equal(Number(patched.body.data.price), 99.9);

  const removed = await request(app)
    .delete(`/api/products/${id}`)
    .set('Authorization', `Bearer ${admin}`);
  assert.equal(removed.status, 200);
  assert.equal(removed.body.data.deleted, true);

  const gone = await request(app).get(`/api/products/${id}`);
  assert.equal(gone.status, 404);
});

integrationTest('duplicate slug returns 409 and invalid category returns 400', async () => {
  const admin = tokenFor('ADMIN');
  const category = await prisma.category.findFirst({ where: { slug: 'audio' }, select: { id: true } });

  const duplicate = await request(app)
    .post('/api/products')
    .set('Authorization', `Bearer ${admin}`)
    .send({ slug: 'nothing-ear-2', name: 'Duplicate', price: 1, categoryId: category.id });
  assert.equal(duplicate.status, 409, JSON.stringify(duplicate.body));

  const badFk = await request(app)
    .post('/api/products')
    .set('Authorization', `Bearer ${admin}`)
    .send({ slug: uniqueSlug(), name: 'Bad FK', price: 1, categoryId: '00000000-0000-4000-8000-000000000001' });
  assert.equal(badFk.status, 400);
});

integrationTest('register/login work against real database without leaking passwordHash', async () => {
  const email = `ci-${Date.now()}@test.local`;
  const registered = await request(app)
    .post('/api/auth/register')
    .send({ name: 'CI User', email, password: 'Password123' });
  assert.equal(registered.status, 201);
  assert.equal(registered.body.data.role, 'USER');
  assert.equal(registered.body.data.passwordHash, undefined);

  const duplicate = await request(app)
    .post('/api/auth/register')
    .send({ name: 'CI User', email, password: 'Password123' });
  assert.equal(duplicate.status, 409);

  const login = await request(app)
    .post('/api/auth/login')
    .send({ email, password: 'Password123' });
  assert.equal(login.status, 200);
  assert.equal(login.body.data.passwordHash, undefined);
  assert.ok(login.body.data.accessToken);

  const wrong = await request(app)
    .post('/api/auth/login')
    .send({ email, password: 'WrongPassword123' });
  assert.equal(wrong.status, 401);

  await prisma.user.delete({ where: { email } });
});

integrationTest('stock requires authentication and user receives available quantity', async () => {
  const anonymous = await request(app).get('/api/stock');
  assert.equal(anonymous.status, 401);

  const asUser = await request(app)
    .get('/api/stock')
    .set('Authorization', `Bearer ${tokenFor('USER')}`);
  assert.equal(asUser.status, 200);
  const first = asUser.body.data[0];
  assert.equal(first.available, first.quantity - first.reserved);
  assert.ok(first.product);
});

test.after(async () => {
  await prisma.$disconnect();
});
