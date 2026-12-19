import Joi from 'joi';
import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from '../utils/constants.js';

/** A MongoDB id: 24 hexadecimal characters */
export const objectId = Joi.string().hex().length(24);

/** For routes such as GET /items/:id. Use it with validate(idParamSchema, 'params). */
export const idParamSchema = Joi.object({
  id: objectId.required(),
});

/** For list routes. Use it with validate(paginationQuerySchema, 'query'), or spread its keys into your own schema. */
export const paginationKeys = {
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
};

export const paginationQuerySchema = Joi.object(paginationKeys);
