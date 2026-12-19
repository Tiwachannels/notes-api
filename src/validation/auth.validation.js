import Joi from 'joi';
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '../utils/constants.js';

const email = Joi.string().trim().lowercase().email().max(255);

const newPassword = Joi.string()
  .min(PASSWORD_MIN_LENGTH)
  .max(PASSWORD_MAX_LENGTH)
  .pattern(/[A-Za-z]/, 'letter')
  .pattern(/\d/, 'number')
  .message({ 'string.pattern.name': '{{#label}} must contain at least one {{#name}}' });

/** There is no role field: everyone who registers is a normal user. Admins are created with the seed script. */
export const registerSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).required(),
  email: email.required(),
  password: newPassword.required(),
});

export const loginSchema = Joi.object({
  email: email.required(),
  password: Joi.string().max(PASSWORD_MAX_LENGTH).required(),
});
