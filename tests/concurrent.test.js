const request = require('supertest');
const app = require('../src/app');
const Product = require('../src/models/Product');
const { connectTestDb, clearTestDb, disconnectTestDb } = require('./helpers/db');

let tokens = [];
beforeAll(async () => { await connectTestDb(); });
beforeEach(async () => {
  await clearTestDb();
  tokens = [];
  for (let i = 1; i <= 10; i++) {
    const res = await request(app).post('/api/users/register').send({ name: `Shopper ${i}`, email: `shopper${i}@example.test`, password: 'FakePassword123!' });
    tokens.push(res.body.token);
  }
});
afterAll(async () => { await disconnectTestDb(); });

describe('Concurrent Purchase Tests (stock never drops below zero)', () => {
  test('1. 5 buyers race for 1 last item', async () => {
    const p = await Product.create({ name: 'Last Mango', sku: 'GF-C-01', price: 2, stock: 1 });
    const res = await Promise.all(tokens.slice(0, 5).map((t) => request(app).post('/api/orders').set('Authorization', `Bearer ${t}`).send({ productId: p._id, quantity: 1 })));
    expect(res.filter((r) => r.status === 201)).toHaveLength(1);
    expect((await Product.findById(p._id)).stock).toBe(0);
  });

  test('2. 10 buyers race for 3 items', async () => {
    const p = await Product.create({ name: 'Honey Jar', sku: 'GF-C-02', price: 6, stock: 3 });
    const res = await Promise.all(tokens.map((t) => request(app).post('/api/orders').set('Authorization', `Bearer ${t}`).send({ productId: p._id, quantity: 1 })));
    expect(res.filter((r) => r.status === 201)).toHaveLength(3);
    expect((await Product.findById(p._id)).stock).toBe(0);
  });

  test('3. 6 buyers each try to buy 2 units when stock is 5', async () => {
    const p = await Product.create({ name: 'Olive Oil', sku: 'GF-C-03', price: 12, stock: 5 });
    const res = await Promise.all(tokens.slice(0, 6).map((t) => request(app).post('/api/orders').set('Authorization', `Bearer ${t}`).send({ productId: p._id, quantity: 2 })));
    expect(res.filter((r) => r.status === 201)).toHaveLength(2);
    expect((await Product.findById(p._id)).stock).toBeGreaterThanOrEqual(0);
  });

  test('4. 8 buyers race for 8 exact items', async () => {
    const p = await Product.create({ name: 'Oat Milk', sku: 'GF-C-04', price: 4, stock: 8 });
    const res = await Promise.all(tokens.slice(0, 8).map((t) => request(app).post('/api/orders').set('Authorization', `Bearer ${t}`).send({ productId: p._id, quantity: 1 })));
    expect(res.filter((r) => r.status === 201)).toHaveLength(8);
    expect((await Product.findById(p._id)).stock).toBe(0);
  });

  test('5. mixed quantities racing against limited stock', async () => {
    const p = await Product.create({ name: 'Granola Pack', sku: 'GF-C-05', price: 5, stock: 4 });
    const res = await Promise.all([3, 3, 2, 2, 1].map((qty, idx) => request(app).post('/api/orders').set('Authorization', `Bearer ${tokens[idx]}`).send({ productId: p._id, quantity: qty })));
    const bought = res.filter((r) => r.status === 201).reduce((s, r) => s + r.body.quantity, 0);
    const after = await Product.findById(p._id);
    expect(bought + after.stock).toBe(4);
    expect(after.stock).toBeGreaterThanOrEqual(0);
  });

  test('6. 10 buyers race when stock is already 0', async () => {
    const p = await Product.create({ name: 'Sold Out Jam', sku: 'GF-C-06', price: 3, stock: 0 });
    const res = await Promise.all(tokens.map((t) => request(app).post('/api/orders').set('Authorization', `Bearer ${t}`).send({ productId: p._id, quantity: 1 })));
    expect(res.filter((r) => r.status === 201)).toHaveLength(0);
    expect((await Product.findById(p._id)).stock).toBe(0);
  });
});
