import { AppError } from '../utils/AppError.js';
/**
 * Role based access control (RBAC. Always place it after protect, because it reads req.user.
 * router.get('/stats', protect, authorize(ROLES.ADMIN), getStats);
 */

export const authorize =
  (...allowedRoles) =>
  (req, res, next) => {
    if (!req.user) {
      throw new AppError('Authentication required. Please log in.', 401);
    }
    if (!allowedRoles.includes(req.user.role)) {
      throw new AppError('You do not have permission to perform this action', 403);
    }
    next();
  };
