import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { hashPassword, verifyPassword } from '../../src/utils/password.js';

describe('password hashing with scrypt', () => {
  it('accepts the right password', async () => {
    const hash = await hashPassword('Passw0rdOk');
    assert.equal(await verifyPassword('Passw0rdOk', hash), true);
  });

  it('rejects a wrong password', async () => {
    const hash = await hashPassword('Passw0rdOk');
    assert.equal(await verifyPassword('Passw0rdNo', hash), false);
  });

  it('gives a different hash each time, because the salt is random', async () => {
    const first = await hashPassword('Passw0rdOk');
    const second = await hashPassword('Passw0rdOk');
    assert.notEqual(first, second);
  });

  it('never stores the password itself, and keeps the settings with the hash', async () => {
    const hash = await hashPassword('Passw0rdOk');
    assert.equal(hash.includes('Passw0rdOk'), false);
    assert.ok(hash.startsWith('scrypt$16384$8$5$'));
  });

  it('returns false, and does not crash, for a malformed stored value', async () => {
    assert.equal(await verifyPassword('anything', 'not-a-hash'), false);
    assert.equal(await verifyPassword('anything', undefined), false);
  });
});
