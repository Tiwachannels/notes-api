import mongoose from 'mongoose';
import { NOTE_CONTENT_MAX, NOTE_TITLE_MAX } from '../utils/constants.js';

const noteSchema = new mongoose.Schema(
  {
    // Whose note it is. Every query in the service includes this, which is the ownership rule.
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, maxlength: NOTE_TITLE_MAX },
    content: { type: String, default: '', maxlength: NOTE_CONTENT_MAX },
    tags: { type: [String], default: [] },
    isPinned: { type: Boolean, default: false },
    // Soft delete: the note stays in the database, but with a deletion date.
    // null means "not deleted"
    deletedAt: { type: Date, default: null },
    // When the database should remove a trashed note for good.
    // Only set while the note is in the trash.
    purgeAt: { type: Date },
  },
  { timeStamps: true },
);

// The main list: one user's active notes, pinned firat, newest first.
// The field ORDER matters: equality fields (userId, deletedAt) first, then the sort fields (isPinned, updateAt).
noteSchema.index({ userId: 1, deletedAt: 1, isPinned: -1, updatedAt: -1 });

// 2. Filtering by tag for one user.
noteSchema.index({ userId: 1, tags: 1 });

// 3. Full-text search across title, content and tags. A collection can have only ONE text index.
// The weights make a word in the title count more than the same word in the content.
noteSchema.index(
  { title: 'text', content: 'text', tags: 'text' },
  { name: 'note_text_search', weights: { title: 10, tags: 5, content: 1 } },
);

// 4. A TTL (time to live) index: MongoDB checks about once a minute
// and deletes every document whose purgeAt date has passed. expireAfterSeconds: 0 means "delete at exactly that date".
//Documents WITHOUT purgeAt (all active notes) are never touched. This replaces a scheduled cleanup job.
noteSchema.index({ purgeAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model('Note', noteSchema);
