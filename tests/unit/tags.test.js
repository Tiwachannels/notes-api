import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { normalizeTags } from '../../src/utils/tags.js';

describe('normalizeTags', () => {
  it('trims and lower-cases', () => {
    assert.deepEqual(normalizeTags([' Work', 'IDEAS']), ['work', 'ideas']);
  });

  it('removes duplicates and keeps the original order', () => {
    assert.deepEqual(normalizeTags(['work', 'Work', 'home', 'work ']), ['work', 'home']);
  });

  it('squeezes spaces inside a tag', () => {
    assert.deepEqual(normalizeTags(['big      plans']), ['big plans']);
  });

  it('drops empty tags', () => {
    assert.deepEqual(normalizeTags(['', '     ', 'ok']), ['ok']);
  });

  it('handles a missing list', () => {
    assert.deepEqual(normalizeTags(), []);
  });

  it('keeps at most 10 tags', () => {
    const many = Array.from({ length: 15 }, (_, i) => `tag${i}`);
    assert.equal(normalizeTags(many).length, 10);
  });
});
