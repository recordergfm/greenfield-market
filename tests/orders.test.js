const request = require('supertest');
const app = require('../src/app');
const Product = require('../src/models/Product');
const { connectTestDb, clearTestDb, disconnectTestDb } = require('./helpers/db');

let tokenA, tokenB, product;
beforeAll(async () => { await connectTestDb(); });
beforeEach(async () => {
  await clearTestDb();
  const uA = await request(app).post('/api/users/register').send({ name: 'Mina Orchard', email: 'mina.orchard@example.test', password: 'FakePassword123!' });
  const uB = await request(app).post('/api/users/register').send({ name: 'Leo Clover', email: 'leo.clover@example.test', password: 'FakePassword123!' });
  tokenA = uA.body.token;
  tokenB = uB.body.token;
  product = await Product.create({ name: 'Whole Wheat Bread', sku: 'GF-BRD-001', price: 4.5, stock: 10, category: 'bakery' });
});
afterAll(async () => { await disconnectTestDb(); });

describe('Orders API', () => {
  test('1. creates an order and decrements stock', async () => {
    const res = await request(app).post('/api/orders').set('Authorization', `Bearer ${tokenA}`).send({ productId: product._id, quantity: 3 });
    expect(res.status).toBe(201);
    expect((await Product.findById(product._id)).stock).toBe(7);
  });

  test('2. rejects order without auth', async () => {
    const res = await request(app).post('/api/orders').send({ productId: product._id, quantity: 1 });
    expect(res.status).toBe(401);
  });

  test('3. rejects order with quantity less than 1', async () => {
    const res = await request(app).post('/api/orders').set('Authorization', `Bearer ${tokenA}`).send({ productId: product._id, quantity: 0 });
    expect(res.status).toBe(400);
  });

  test('4. rejects order for non-integer quantity', async () => {
    const res = await request(app).post('/api/orders').set('Authorization', `Bearer ${tokenA}`).send({ productId: product._id, quantity: 1.5 });
    expect(res.status).toBe(400);
  });

  test('5. returns 404 when ordering unknown product', async () => {
    const res = await request(app).post('/api/orders').set('Authorization', `Bearer ${tokenA}`).send({ productId: '507f1f77bcf86cd799439011', quantity: 1 });
    expect(res.status).toBe(404);
  });

  test('6. returns 409 when ordering more than available stock', async () => {
    const res = await request(app).post('/api/orders').set('Authorization', `Bearer ${tokenA}`).send({ productId: product._id, quantity: 11 });
    expect(res.status).toBe(409);
  });

  test('7. lists only the logged-in user orders', async () => {
    await request(app).post('/api/orders').set('Authorization', `Bearer ${tokenA}`).send({ productId: product._id, quantity: 1 });
    const resB = await request(app).get('/api/orders').set('Authorization', `Bearer ${tokenB}`);
    expect(resB.body).toHaveLength(0);
  });

  test('8. fetches own order by ID', async () => {
    const created = await request(app).post('/api/orders').set('Authorization', `Bearer ${tokenA}`).send({ productId: product._id, quantity: 2 });
    const res = await request(app).get(`/api/orders/${created.body._id}`).set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(200);
  });

  test('9. forbids accessing another user order', async () => {
    const created = await request(app).post('/api/orders').set('Authorization', `Bearer ${tokenA}`).send({ productId: product._id, quantity: 2 });
    const res = await request(app).get(`/api/orders/${created.body._id}`).set('Authorization', `Bearer ${tokenB}`);
    expect(res.status).toBe(403);
  });

  test('10. cancels an order and restores product stock', async () => {
    const created = await request(app).post('/api/orders').set('Authorization', `Bearer ${tokenA}`).send({ productId: product._id, quantity: 4 });
    const res = await request(app).post(`/api/orders/${created.body._id}/cancel`).set('Authorization', `Bearer ${tokenA}`);
    expect(res.status).toBe(200);
    expect((await Product.findById(product._id)).stock).toBe(10);
  });

  test('11. returns 404 when cancelling an already cancelled order', async () => {
    const created = await request(app).post('/api/orders').set('Authorization', `Bearer ${tokenA}`).send({ productId: product._id, quantity: 2 });
    await request(app).post(`/api/orders/${created.body._id}/cancel`).set('Authorization', `Bearer ${tokenA}`);
    const second = await request(app).post(`/api/orders/${created.body._id}/cancel`).set('Authorization', `Bearer ${tokenA}`);
    expect(second.status).toBe(404);
  });
});
