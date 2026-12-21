import Joi from 'joi';
import { NOTE_CONTENT_MAX, NOTE_TAGS_MAX, NOTE_TAG_MAX, NOTE_TITLE_MAX } from '../utils/constants.js';
import { paginationKeys } from './common.validation.js';

// Each small piece is defined once, then reused by the create and update schemas.
const title = Joi.string().trim().max(NOTE_TITLE_MAX);

// allow('') because an empty note body is fine. No trim(): spaces and new lines inside a note belong to the author.
const content = Joi.string().allow('').max(NOTE_CONTENT_MAX);

// Tags are only checked here. The service cleans them (lower case, no duplicates) with normalizeTags.
const tags = Joi.array().items(Joi.string().trim().max(NOTE_TAG_MAX)).max(NOTE_TAGS_MAX);

export const createNoteSchema = Joi.object({
  title: title.required(),
  content: content.default(''),
  tags: tags.default([]),
});

// .min(1) means the body must contain at least one failed, so an empty PATCH is rejected.
export const updateNoteSchema = Joi.object({ title, content, tags }).min(1);

// An explicit true or false (instead of "toggle") is safe to repeat: sending it twice gives the same result.
export const pinNoteSchema = Joi.object({
  isPinned: Joi.boolean().required(),
});

export const listNotesQuerySchema = Joi.object({
  q: Joi.string().trim().max(100),
  tag: Joi.string().trim().lowercase().max(NOTE_TAG_MAX),
  pinned: Joi.boolean(), // Joi turns the text "true" or "false" from the URL into a real boolean
  ...paginationKeys,
});
