const request = require('supertest');
const app = require('../src/app');
const { connectTestDb, clearTestDb, disconnectTestDb } = require('./helpers/db');

let token;
beforeAll(async () => { await connectTestDb(); });
beforeEach(async () => {
  await clearTestDb();
  const res = await request(app).post('/api/users/register').send({ name: 'Tariq Meadow', email: 'tariq.meadow@example.test', password: 'FakePassword123!' });
  token = res.body.token;
});
afterAll(async () => { await disconnectTestDb(); });

describe('Products API', () => {
  const sampleProduct = { name: 'Crisp Gala Apples', sku: 'GF-APP-001', price: 3.5, stock: 20, category: 'produce' };

  test('1. lists empty product catalog initially', async () => {
    const res = await request(app).get('/api/products');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  test('2. creates a product when authenticated', async () => {
    const res = await request(app).post('/api/products').set('Authorization', `Bearer ${token}`).send(sampleProduct);
    expect(res.status).toBe(201);
  });

  test('3. rejects product creation without auth', async () => {
    const res = await request(app).post('/api/products').send(sampleProduct);
    expect(res.status).toBe(401);
  });

  test('4. rejects product creation with missing required fields', async () => {
    const res = await request(app).post('/api/products').set('Authorization', `Bearer ${token}`).send({ name: 'Incomplete' });
    expect(res.status).toBe(400);
  });

  test('5. rejects duplicate SKU', async () => {
    await request(app).post('/api/products').set('Authorization', `Bearer ${token}`).send(sampleProduct);
    const res = await request(app).post('/api/products').set('Authorization', `Bearer ${token}`).send(sampleProduct);
    expect(res.status).toBe(409);
  });

  test('6. returns products sorted alphabetically by name', async () => {
    await request(app).post('/api/products').set('Authorization', `Bearer ${token}`).send({ name: 'Zucchini', sku: 'GF-ZUC-001', price: 2.0, stock: 10 });
    await request(app).post('/api/products').set('Authorization', `Bearer ${token}`).send({ name: 'Bananas', sku: 'GF-BAN-001', price: 1.5, stock: 15 });
    const res = await request(app).get('/api/products');
    expect(res.body.map((p) => p.name)).toEqual(['Bananas', 'Zucchini']);
  });

  test('7. fetches a single product by ID', async () => {
    const created = await request(app).post('/api/products').set('Authorization', `Bearer ${token}`).send(sampleProduct);
    const res = await request(app).get(`/api/products/${created.body._id}`);
    expect(res.status).toBe(200);
  });

  test('8. returns 404 for unknown product ID', async () => {
    const res = await request(app).get('/api/products/507f1f77bcf86cd799439011');
    expect(res.status).toBe(404);
  });

  test('9. returns 400 for malformed product ID', async () => {
    const res = await request(app).get('/api/products/not-an-id');
    expect(res.status).toBe(400);
  });

  test('10. updates product price and stock', async () => {
    const created = await request(app).post('/api/products').set('Authorization', `Bearer ${token}`).send(sampleProduct);
    const res = await request(app).patch(`/api/products/${created.body._id}`).set('Authorization', `Bearer ${token}`).send({ price: 4.0, stock: 50 });
    expect(res.status).toBe(200);
    expect(res.body.stock).toBe(50);
  });

  test('11. rejects negative stock update', async () => {
    const created = await request(app).post('/api/products').set('Authorization', `Bearer ${token}`).send(sampleProduct);
    const res = await request(app).patch(`/api/products/${created.body._id}`).set('Authorization', `Bearer ${token}`).send({ stock: -5 });
    expect(res.status).toBe(400);
  });

  test('12. deletes a product by ID', async () => {
    const created = await request(app).post('/api/products').set('Authorization', `Bearer ${token}`).send(sampleProduct);
    const res = await request(app).delete(`/api/products/${created.body._id}`).set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.deleted).toBe(true);
  });
});
