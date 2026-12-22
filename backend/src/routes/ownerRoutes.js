import { Router } from 'express';
import {
  getOwnerDashboardStats,
  getVerificationStatus,
  submitVerification,
} from '../controllers/ownerController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();
router.use(protect, authorize('owner', 'admin'));

router.get('/dashboard-stats', getOwnerDashboardStats);
router.get('/verification', getVerificationStatus);
router.post('/verification', submitVerification);

export default router;
