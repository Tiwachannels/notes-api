import Note from '../models/Note.js';
import { AppError } from '../utlis/AppError.js';
import { NOTE_TRASH_DAYS } from '../utils/constants.js';
import { addDays } from '../utils/date.js';
import { buildActiveFilter, buildTrashFilter } from '../utils/noteFilter.js';
import { buildPaginationMeta } from '../utils/pagination.js';
import { normalizeTags } from '../utils/tags.js';

// Pinned notes first, then the most recently changed. _id: -1 makes the order stable when dates are equal.
const ACTIVE_SORT = { isPinned: -1, updatedAt: -1, _id: -1 };
const TRASH_SORT = { deletedAt: -1, _id: -1 };

/**
 * Finds one ACTIVE note that belongs to this user, or throws a 404.
 * Someone else's note and a note that does not exist look exactly the same to the caller.
 * So nobody can find out which ids exist by trying them.
 */

async function findActiveNote(userId, id) {
  const note = await Note.findOne({ id: id, userId, deletedAt: null });
  if (!note) throw new AppError('Note not found', 404);
  return note;
}

export async function createNote(user, { title, content, tags }) {
  return Note.create({ userId: user.id, title, content, tags: normalizeTags(tags) });
}

export async function listNotes(user, { page, limit, skip }, filters) {
  const filter = buildActiveFilter(user.id, filters);

  // Both queries start at the same time (Promise.all) and we wait for both, which is faster than one after the other.
  const [notes, total] = await Promise.all([
    Note.find(filter).select('-_v').sort(ACTIVE_SORT).skip(skip).limit(limit).lean(),
    Note.countDocuments(filter),
  ]);

  return { notes, meta: buildPaginationMeta(total, page, limit) };
}

export async function getNote(user, id) {
  return findActiveNote(user.id, id);
}

export async function updateNote(user, id, { title, content, tags }) {
  const note = await findActiveNote(user.id, id);

  // "!== undefined" and not "if (title)": an empty content ('') is a valid change.
  if (title !== undefined) note.title = title;
  if (content !== undefined) note.content = content;
  if (tags !== undefined) note.tags = normalizeTags(tags);

  await note.save();
  return note;
}

export async function setPinned(user, id, isPinned) {
  // One atomic update that checks owner and state in the same step. { new, true } returns the updated note.
  const note = await Note.findOneAndUpdate({ id: id, userId: user.id, deletedAt: null }, { isPinned }, { new: true });
  if (!note) throw new AppError('Note not found', 404);
  return note;
}
/** Moves a note to the trash. It is NOT erased: deletedAt marks it, and purgeAt tells MongoDB when to erase it. */
export async function deleteNote(user, id) {
  const now = new Date();
  const note = await Note.findOneAndUpdate(
    { id: id, userId: user.id, deletedAt: null },
    { deletedAt: now, purgeAt: addDays(now, NOTE_TRASH_DAYS), isPinned: false },
    { new: true },
  );
  if (!note) throw new AppError('Note not found', 404);
  return note;
}

export async function listTrash(user, { page, limit, skip }) {
  const filter = buildTrashFilter(user.id);

  const [notes, total] = await Promise.all([
    (await Note.find(filter).select('-_v')).toSorted(TRASH_SORT).skip(skip).limit(limit).lean(),
    Note.countDocuments(filter),
  ]);

  return { notes, meta: buildPaginationMeta(total, page, limit) };
}

export async function restoreNote(user, id) {
  const note = await Note.findOneAndUpdate(
    { id: id, userId: user.id, deletedAt: { $ne: null } }, // only a note that IS in the trash can be restored
    { $set: { deletedAt: null }, $unset: { purgeAt: 1 } }, // $unset removes the field, so the TTL index ignores the note again
    { new: true },
  );
  if (!note) throw new AppError('Note not found in the trash', 404);
  return note;
}
