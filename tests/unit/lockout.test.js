import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isLocked, lockUntil, minutesLeft, shouldLock } from '../../src/utils/lockout.js';

const now = new Date('2026-12-14T10:00:00z');

describe('lockout helpers', () => {
  it('is not locked when there is no lock date', () => {
    assert.equal(isLocked(null, now), false);
  });

  it('is locked while the lock date is in the future', () => {
    assert.equal(isLocked(new Date('2026-12-14T10:10:00z'), now), true);
  });

  it('is not locked once the lock date has passed', () => {
    assert.equal(isLocked(new Date('2026-12-14T09:59:00Z'), now), false);
  });

  it('rounds the minutes left up, and never says zero', () => {
    assert.equal(minutesLeft(new Date('2026-12-14T10:00:30Z'), now), 1);
    assert.equal(minutesLeft(new Date('2026-12-14T10:14:10Z'), now), 15);
  });

  it('locks only when the limit is reached', () => {
    assert.equal(shouldLock(4, 5), false);
    assert.equal(shouldLock(5, 5), true);
  });

  it('calculates when a lock ends', () => {
    assert.equal(lockUntil(15, now).toISOString(), '2026-12-14T10:15:00.000Z');
  });
});
