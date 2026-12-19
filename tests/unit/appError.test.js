import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { AppError } from '../../src/utils/AppError.js';
import { sendSuccess } from '../../src/utils/response.js';

describe('AppError', () => {
  it('carries a message, a status code and optional field errors', () => {
    const error = new AppError('Validation failed', 400, [{ field: 'email', message: 'Invalid' }]);
    assert.equal(error.message, 'Validation failed');
    assert.equal(error.statusCode, 400);
    assert.equal(error.errors[0].field, 'email');
    assert.equal(error.isOperational, true);
    assert.ok(error instanceof Error);
  });

  it('defaults to status 500', () => {
    assert.equal(new AppError('Boom').statusCode, 500);
  });
});

describe('sendSuccess', () => {
  // A tiny stand-in forthe Express response object.
  const fakeResponse = () => ({
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  });

  it('sends the standard envelope', () => {
    const res = sendSuccess(fakeResponse(), { statusCode: 201, message: 'Created', data: { id: 1 } });
    assert.equal(res.statusCode, 201);
    assert.deepEqual(res.body, { success: true, message: 'Created', data: { id: 1 } });
  });

  it('adds meta only when it is given', () => {
    const res = sendSuccess(fakeResponse(), { data: [], meta: { page: 1 } });
    assert.deepEqual(res.body.meta, { page: 1 });
    assert.equal('meta' in sendSuccess(fakeResponse()).body, false);
  });
});
