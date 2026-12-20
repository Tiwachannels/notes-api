import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

// Request that only read the data cannot change anything, so they are always allowed.
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

// The websites allowed to send changing requests: the frontends listed in CORS_ORIGINS, and thid API's own address
// new URL(...).origin turns 'http://localhost:3000/some/path' into 'http://localhost:3000'.
const allowedOrigins = new Set([...env.corsOrigins, new URL(env.baseUrl).origin]);

/**
 * A second line of defence against CSRF (cross-site request forgery).
 *
 * The danger: a browser attaches your login cookie to ANY request sent to our API,
 * even one triggered by a page on an evil website. Browsers also add an Origin header
 * saying which site sent the request. So for requests that change data, we check that
 * header against the list of sites we trust.
 * No origin  header means the caller is not a browser (postman, curl, a mobile app),
 * and cookies are not attached automatically to those, so it is safe to let them through.
 *
 */

export const csrfGuard = (req, res, next) => {
  if (SAFE_METHODS.has(req.method)) return next();

  const origin = req.get('origin');
  if (!origin || allowedOrigins.has(origin)) return next();

  throw new AppError('Request origin is not allowed', 403);
};
