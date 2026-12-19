import { Router } from 'express';
import { protect } from '../middlewares/authMiddleware.js';
import { authorize } from '../middlewares/roleMiddleware.js';
import { ROLES } from '../utils/constants.js';
import { sendSuccess } from '../utils/response.js';
import authRoutes from './authRoutes.js';

/** Everything mounted here lives under /api/v1 (see app.js). Feature routes are added below. */
const router = Router();

router.use('/auth', authRoutes);

// An example of a role-protected route that shows authorize() working. Delete it in a real project.
router.get('/admin/ping', protect, authorize(ROLES.ADMIN), (req, res) =>
  sendSuccess(res, { message: 'pong, admin', data: { userId: req.user.id } }),
);

export default router;
