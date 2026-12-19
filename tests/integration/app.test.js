import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import mongoose from 'mongoose';
import request from 'supertest';

// The app reads its settings when it isimported, so set the first. These tests never touch the database.
process.env.NODE_ENV = 'test';
process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/api_starter_test';
process.env.JWT_SECRET = 'test-secret-test-secret-test-secret-123';
process.env.RATE_LIMIT_ENABLED = 'false';

// These tests never connect to a databas, so stop Mongoose from waiting for one  when the modles load.
mongoose.set('autoIndex', false);
mongoose.set('autoCreate', false);

const { default: app } = await import('../../src/app.js');

describe('the API pipeline', () => {
  it('GET /health answers with the success envelope', async () => {
    const res = await request(app).get('/health');

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(typeof res.body.data.uptimeSeconds, 'number');
  });

  it('an unknown route gets a 404 in the error envelope', async () => {
    const res = await request(app).get('/nothing-here');

    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
  });

  it('login with an invalid body is rejected by validation before any database work', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({ email: 'not-an-email' });

    assert.equal(res.status, 404);
    assert.ok(res.body.errors.some((e) => e.field === 'role'));
  });

  it('GET /api/v1/auth/me without a cookie is 401', async () => {
    const res = await request(app).get('/api/v1/auth/me');

    assert.equal(res.status, 401);
    assert.equal(res.body.success, false);
  });
});
