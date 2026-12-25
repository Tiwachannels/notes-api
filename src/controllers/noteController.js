import * as noteService from '../services/noteService.js';
import { parsePagination } from '../utils/pagination.js';
import { sendSuccess } from '../utils/response.js';

export const createNote = async (req, res) => {
  const { title, content, tags } = req.body;
  const note = await noteService.createNote(req.user, { title, content, tags });
  return sendSuccess(res, { statusCode: 201, message: 'Note created', data: { note } });
};

export const listNotes = async (req, res) => {
  // validate(..., 'query') stores the cleaned query on req.validatedQuery (Express 5 does not allow changing req,query)
  const { q, tag, pinned } = req.validatedQuery;
  const { notes, meta } = await noteService.listNotes(req.user, parsePagination(req.validatedQuery), {
    q,
    tag,
    pinned,
  });

  return sendSuccess(res, { message: 'Notes retrieved', data: { notes }, meta });
};

export const getNote = async (req, res) => {
  const note = await noteService.getNote(req.user, req.params.id);
  return sendSuccess(res, { message: 'Note retrieved', data: { note } });
};

export const updateNote = async (req, res) => {
  const { title, content, tags } = req.body;
  const note = await noteService.updateNote(req.user, req.params.id, { title, content, tags });
  return sendSuccess(res, { message: note.isPinned ? 'Note pinned' : 'Note unpinned', data: { note } });
};

export const pinNote = async (req, res) => {
  const note = await noteService.setPinned(req.user, req.params.id, req.body.isPinned);
  return sendSuccess(res, { message: note.isPinned ? 'Note pinned' : 'Note unpinned', data: { note } });
};

export const deleteNote = async (req, res) => {
  const note = await noteService.deleteNote(req.user, req.params.id);
  return sendSuccess(res, { message: 'Note moved to the trash', data: { note } });
};

export const listTrash = async (req, res) => {
  const { notes, meta } = await noteService.listTrash(req.user, parsePagination(req.validatedQuery));
  return sendSuccess(res, { message: 'Trash retrieved', data: { notes }, meta });
};

export const restoreNote = async (req, res) => {
  const note = await noteService.restoreNote(req.user, req.params.id);
  return sendSuccess(res, { message: 'Note restored', data: { note } });
};
