import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { addDays } from '../../src/utils/dates.js';
import { buildActiveFilter, buildTrashFilter } from '../../src/utils/noteFilters.js';

describe('buildActiveFilter', () => {
  it('always limits the search to the user and to notes that are not deleted', () => {
    assert.deepEqual(buildActiveFilter('u1'), { userId: 'u1', deletedAt: null });
  });

  it('adds the tag, pinned and text filters when they are given', () => {
    const filter = buildActiveFilter('u1', { q: 'meeting', tag: 'work', pinned: true });
    assert.equal(filter.tags, 'work');
    assert.equal(filter.isPinned, true);
    assert.deepEqual(filter.$text, { $search: 'meeting' });
  });

  it('treats pinned=false as a real filter, not as "no filter"', () => {
    assert.equal(buildActiveFilter('u1', { pinned: false }).isPinned, false);
  });

  it('cannot be tricked into looking at another user', () => {
    // even if a client sends extra fields, only q, tag and pinned are read
    const filter = buildActiveFilter('u1', { q: 'x', userId: 'someone-else' });
    assert.equal(filter.userId, 'u1');
  });
});

describe('buildTrashFilter', () => {
  it("finds this user's notes that have a deletion date", () => {
    assert.deepEqual(buildTrashFilter('u1'), { userId: 'u1', deletedAt: { $ne: null } });
  });
});

describe('addDays', () => {
  it('adds days without changing the original date', () => {
    const start = new Date('2026-12-14T00:00:00Z');
    assert.equal(addDays(start, 30).toISOString(), '2027-01-13T00:00:00.000Z');
    assert.equal(start.toISOString(), '2026-12-14T00:00:00.000Z');
  });
});
