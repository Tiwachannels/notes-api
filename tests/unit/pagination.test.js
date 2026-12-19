import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildPaginationMeta, parsePagination } from '../../src/utils/pagination.js';

describe('parsePagination', () => {
  it('uses the defaults when nothing is sent', () => {
    assert.deepEqual(parsePagination({}), { page: 1, limit: 10, skip: 0 });
  });

  it('calculates how many records to skip', () => {
    assert.deepEqual(parsePagination({ page: '3', limit: '20' }), { page: 3, limit: 20, skip: 40 });
  });

  it('never allows a limit above the maximum', () => {
    assert.equal(parsePagination({ limit: '5000' }).limit, 50);
  });
  it('ignores nonsense values', () => {
    assert.deepEqual(parsePagination({ page: 'abc', limit: '-4' }), { page: 1, limit: 10, skip: 0 });
  });
});

describe('buildPaginationMeta', () => {
  it('describes a page in the middle', () => {
    assert.deepEqual(buildPaginationMeta(45, 2, 10), {
      page: 2,
      limit: 10,
      totalItems: 45,
      totalPages: 5,
      hasNextPage: true,
      hasPreviousPage: true,
    });
  });

  it('reports one page when there are no results', () => {
    const meta = buildPaginationMeta(0, 1, 10);
    assert.equal(meta.totalPages, 1);
    assert.equal(meta.hasNextPage, false);
  });
});
