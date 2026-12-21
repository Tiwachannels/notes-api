/**
 * Builds the MongoDB filter for the list of ACTIVE (not deleted) notes.
 * userId is always part of the filter. That one line is what makes another person's note invisible:
 * the database simply finds nothing, and the service answers 404.
 */

export const buildActiveFilter = (userId, { q, tag, pinned } = {}) => {
  const filter = { userId, deletedAt: null }; // deletedAt: null matches notes that were never deleted
  if (tag) filter.tags = tag; // matches notes whose tags array contains this value
  if (pinned !== undefined) filter.isPinned = pinned; // careful: false is a real filter, so compare with undefined
  if (q) filter.$text = { $search: q }; // MongoDB full-text search (needs the text index on the Note model)
  return filter;
};

/** The filter for the trash: this user's notes that HAVE a deletion date. */
export const buildTrashFilter = (userId) => ({ userId, deletedAt: { $ne: null } });
