/**
 * Every successful response has thesame shape:
 * { success: true, message, data, meta? }
 * Failures are produced by the error middleware: { success: false, message, errors? }
 */

export const sendSuccess = (res, { statusCode = 200, message = 'OK', data = null, meta } = {}) => {
  const body = { success: true, message, data };
  if (meta) body.meta = meta;
  return res.status(statusCode).json(body);
};
