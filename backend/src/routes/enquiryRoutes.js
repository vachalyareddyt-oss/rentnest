import { Router } from 'express';
import {
  createEnquiry,
  getTenantEnquiries,
  getOwnerEnquiries,
  updateEnquiryStatus,
} from '../controllers/enquiryController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();
router.use(protect);

router.post('/', createEnquiry);
router.get('/tenant', getTenantEnquiries);
router.get('/owner', authorize('owner', 'admin'), getOwnerEnquiries);
router.patch('/:id/status', authorize('owner', 'admin'), updateEnquiryStatus);

export default router;
