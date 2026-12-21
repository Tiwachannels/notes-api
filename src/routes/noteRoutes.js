import { Router } from 'express';
import * as noteController from '../controllers/authController.js';
import { protect } from '../middlewares/authMiddleware.js';
import { validate } from '../middlewares/validationMiddleware.js';
import { idParamSchema, paginationQuerySchema } from '../validation/common.validation.js';
import {
  createNoteSchema,
  listNotesQuerySchema,
  pinNoteSchema,
  updateNoteSchema,
} from '../validation/note.validation.js';

const router = Router();

// Every route in this file needs a logged-in user. One line instead of repeating protect on each route.
router.use(protect);

router.post('/', validate(createNoteSchema), noteController.createNote);
router.get('/', validate(listNotesQuerySchema, 'query'), noteController.listNotes);

//  IMPORTANT: '/trash' must come BEFORE '/:id'. Express checks routes from top to bottom,
//  and '/:id' would treat the word "trash" as an id and answer with a validation error.
router.get('/trash', validate(paginationQuerySchema, 'query'), noteController.listTrash);

router.get('/:id', validate(idParamSchema, 'params'), noteController.getNote);
router.patch('/:id', validate(idParamSchema, 'params'), validate(updateNoteSchema), noteController.updateNote);
router.patch('/:id/pin', validate(idParamSchema, 'params'), validate(pinNoteSchema), noteController.pinNote);
router.delete('/:id', validate(idParamSchema, 'params'), noteController.deleteNote);
router.post('/:id/restore', validate(idParamSchema, 'params'), noteController.restoreNote);

export default router;
