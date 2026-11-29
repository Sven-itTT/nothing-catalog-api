import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import request from 'supertest';

process.env.JWT_SECRET ||= 'test-only-secret-do-not-use-in-production';
process.env.DATABASE_URL ||= 'postgresql://postgres:postgres@localhost:5432/nothing_catalog_test';

const { createApp } = await import('../src/app.js');
const app = createApp();

const tokenFor = (role) =>
  jwt.sign({ sub: '00000000-0000-4000-8000-000000000001', email: `${role}@test.local`, name: role, role }, process.env.JWT_SECRET, {
    expiresIn: '1h',
  });

test('GET /api/health is public', async () => {
  const response = await request(app).get('/api/health');
  assert.equal(response.status, 200);
  assert.equal(response.body.status, 'ok');
});

test('POST /api/products without JWT returns 401', async () => {
  const response = await request(app).post('/api/products').send({ name: 'x' });
  assert.equal(response.status, 401);
});

test('GET /api/stock without JWT returns 401', async () => {
  const response = await request(app).get('/api/stock');
  assert.equal(response.status, 401);
});

test('a USER token cannot reach an admin route: 403', async () => {
  const response = await request(app)
    .post('/api/products')
    .set('Authorization', `Bearer ${tokenFor('USER')}`)
    .send({ name: 'x' });
  assert.equal(response.status, 403);
});

test('an ADMIN token passes authorization and reaches validation', async () => {
  const response = await request(app)
    .post('/api/products')
    .set('Authorization', `Bearer ${tokenFor('ADMIN')}`)
    .send({ name: 'x' });
  assert.equal(response.status, 400);
  assert.equal(response.body.error.message, 'Validation failed');
});

test('register rejects an attempt to assign the admin role', async () => {
  const response = await request(app).post('/api/auth/register').send({
    name: 'Hacker',
    email: 'hacker@test.local',
    password: 'Password123',
    role: 'ADMIN',
  });
  assert.equal(response.status, 400);
  assert.match(response.body.error.details[0].message, /Unexpected field/);
});

test('register validates password length', async () => {
  const response = await request(app).post('/api/auth/register').send({
    name: 'Short',
    email: 'short@test.local',
    password: '123',
  });
  assert.equal(response.status, 400);
});

test('invalid UUID path parameter returns 400', async () => {
  const response = await request(app).get('/api/products/not-a-uuid');
  assert.equal(response.status, 400);
});

test('GET /api/auth/me returns the identity from a valid JWT only', async () => {
  const ok = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${tokenFor('USER')}`);
  assert.equal(ok.status, 200);
  assert.equal(ok.body.data.role, 'USER');
  assert.equal(ok.body.data.passwordHash, undefined);

  const bad = await request(app)
    .get('/api/auth/me')
    .set('Authorization', 'Bearer broken.token.here');
  assert.equal(bad.status, 401);
});

test('unknown routes return 404', async () => {
  const response = await request(app).get('/api/does-not-exist');
  assert.equal(response.status, 404);
});
