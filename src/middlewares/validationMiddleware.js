import { AppError } from '../utils/AppError.js';
/**
 * Checks part of the request against a Joi schema and stops the request with 400 if it is wrong.
 *
 * validate(schema)             checks req.body
 * validate(schema, 'params)    checks req.params
 * validate(schema,'query')     cheks req.query
 *
 * Joi turns text such as "3000" or "true" into numbers and booleans, trims text, and fills in defaults.
 * In a body, a field the schema does not know is an error, so nobody can sneak in { role: 'admin' }.
 * Express 5 does not let us overwrite req.query, so the clean query goes on req.validateQuery.
 */

export const validate =
  (schema, source = 'body') =>
  (req, res, next) => {
    const options = { abortEarly: false, convert: true };
    if (source !== 'body') options.stripUnknown = true;

    const { error, value } = schema.validate(req[source] ?? {}, options);

    if (error) {
      const errors = error.details.map((detail) => ({
        field: detail.path.join('.') || source,
        message: detail.message.replace(/"/g, ''),
      }));
      return next(new AppError('Validation failed', 400, errors));
    }
    if (source === 'query') req.validatedQuery = value;
    else req[source] = value;

    return next();
  };
