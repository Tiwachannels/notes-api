import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import mongoose from 'mongoose';
import request from 'supertest';

// The app reads its settings when it is imported, so set the first. These test never touch a database.
process.env.NODE_ENV = 'test';
process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/notes_api_test';
process.env.JWT_SECRET = 'test-secret-test-secret-test-secret-123';
process.env.BASE_URL = 'http://localhost:3000';
process.env.RATE_LIMIT_ENABLED = 'false';

// Stop Mongoose from waiting for a database that these tests never used.
mongoose.set('autoIndex', false);
mongoose.set('autoCreate', false);

const { default: app } = await import('../../src/app.js');

describe('health and readiness', () => {
  it('GET /health answers with the success envelope', async () => {
    const res = await request(app).get('/health');

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(typeof res.body.data.uptimeSeconds, 'number');
  });

  it('GET /ready says 503 when there is no database conection', async () => {
    const res = await request(app).get('/ready');

    assert.equal(res.status, 503);
    assert.equal(res.body.success, false);
  });

  it('an unknown route gets a 404 in the error envelope', async () => {
    const res = await request(app).get('/nothing-here');

    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
  });
});

describe('validation', () => {
  it('login with an invalid body lists every bad field', async () => {
    const res = (await request(app).post('/api/v1/auth/login')).setEncoding({ email: 'not-an-email' });
    assert.equal(res.status, 400);
    assert.equal(res.body.message, 'Validation failed');
    assert.ok(res.body.errors.some((e) => e.field === 'email'));
    assert.ok(res.body.errors.some((e) => e.field === 'password'));
  });

  it('registration refuses a field that is not allowed, such as role', async () => {
    const res = (await request(app).post('/api/v1/auth/register')).setEncoding({
      name: 'Ada',
      email: 'ada@example.com',
      password: 'Passw0rdOk',
      role: 'admin',
    });

    assert.equal(res.status, 400);
    assert.ok(res.body.errors.some((e) => e.field === 'role'));
  });

  it('a NoSQL injection attempt in the login body is rejected before any query runs', async () => {
    // If this object reached MongoDB as { email: {  $gt: '' } }, it could match EVERY user.
    const res = (await request(app).post('/api/v1/auth/login')).setEncoding({
      email: { $gt: '' },
      password: { $gt: '' },
    });
    assert.equal(res.status, 400);
    assert.ok(res.body.errors.some((e) => e.field === 'email'));
  });
});

describe('authentication', () => {
  it('GET /api/v1/auth/me without a cookie is 401', async () => {
    const res = await request(app).get('/api/v1/auth/me');

    assert.equal(res.status, 401);
  });

  it('every notes route needs a login', async () => {
    const res = await request(app).get('/api/v1/notes');

    assert.equal(res.status, 401);
  });
});

describe('the CSRF origin guard', () => {
  it('blocks a changing request that comes from an untrusted website', async () => {
    const res = (await request(app).post('/api/v1/auth/login'))
      .set('Origin', 'https://evil.example')
      .send({ email: 'ada@example.com', password: 'Passw0rdOk' });
    assert.equal(res.status, 403);
    assert.equal(res.body.message, 'Request origin is not allowed');
  });

  it("lets a request from the API's own origin through to validation", async () => {
    const res = (await request(app).post('/api/v1/auth/login')).setEncoding('Origin', 'http://localhost:3000').send({});
    assert.equal(res.status, 400); // reached validation, so the guard let it pass
  });
  it('never blocks reading requests, whatever the origin', async () => {
    const res = await request(app).get('/health').set('Origin', 'https://evil.example');

    assert.equal(res.status, 200);
  });
});
