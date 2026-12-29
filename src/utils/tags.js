import { NOTE_TAGS_MAX } from './constants.js';

/**
 * Cleans a list of tags: trims, lower-cases, squeezes inner spaces, drops empty
 * ones and removes duplicates.
 * ['Work', 'work', 'IDEAS_list'] becomes ['work', 'ideas list']
 */

export const normalizeTags = (tags = []) => {
  const cleaned = tags.map((tag) => String(tag).trim().toLowerCase().replace(/\s+/g, ' ')).filter(Boolean);
  // A Set keeps only the first copy of each value, and remembers the original order.
  return [...new Set(cleaned)].slice(0, NOTE_TAGS_MAX);
};
