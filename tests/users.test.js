const request = require('supertest');
const app = require('../src/app');
const { connectTestDb, clearTestDb, disconnectTestDb } = require('./helpers/db');

beforeAll(async () => { await connectTestDb(); });
beforeEach(async () => { await clearTestDb(); });
afterAll(async () => { await disconnectTestDb(); });

describe('Users API', () => {
  const sampleUser = { name: 'Samira Green', email: 'samira.green@example.test', password: 'FakePassword123!' };

  test('1. registers a new user and returns a JWT token', async () => {
    const res = await request(app).post('/api/users/register').send(sampleUser);
    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
  });

  test('2. rejects registration with missing fields', async () => {
    const res = await request(app).post('/api/users/register').send({ email: 'missing@example.test' });
    expect(res.status).toBe(400);
  });

  test('3. rejects duplicate email registration', async () => {
    await request(app).post('/api/users/register').send(sampleUser);
    const res = await request(app).post('/api/users/register').send(sampleUser);
    expect(res.status).toBe(409);
  });

  test('4. normalizes email to lowercase on registration', async () => {
    const res = await request(app).post('/api/users/register').send({ ...sampleUser, email: 'UPPER.CASE@EXAMPLE.TEST' });
    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe('upper.case@example.test');
  });

  test('5. logs in an existing user with valid credentials', async () => {
    await request(app).post('/api/users/register').send(sampleUser);
    const res = await request(app).post('/api/users/login').send({ email: sampleUser.email, password: sampleUser.password });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  test('6. rejects login with wrong password', async () => {
    await request(app).post('/api/users/register').send(sampleUser);
    const res = await request(app).post('/api/users/login').send({ email: sampleUser.email, password: 'WrongPassword!' });
    expect(res.status).toBe(401);
  });

  test('7. rejects login for unknown email', async () => {
    const res = await request(app).post('/api/users/login').send({ email: 'nobody@example.test', password: 'FakePassword123!' });
    expect(res.status).toBe(401);
  });

  test('8. rejects login with missing password', async () => {
    const res = await request(app).post('/api/users/login').send({ email: sampleUser.email });
    expect(res.status).toBe(400);
  });

  test('9. returns profile for authenticated /me request', async () => {
    const reg = await request(app).post('/api/users/register').send(sampleUser);
    const res = await request(app).get('/api/users/me').set('Authorization', `Bearer ${reg.body.token}`);
    expect(res.status).toBe(200);
    expect(res.body.password).toBeUndefined();
  });

  test('10. rejects /me without token', async () => {
    const res = await request(app).get('/api/users/me');
    expect(res.status).toBe(401);
  });

  test('11. rejects /me with invalid token', async () => {
    const res = await request(app).get('/api/users/me').set('Authorization', 'Bearer not-a-real-token');
    expect(res.status).toBe(401);
  });
});
