import { Router } from 'express';
import {
  submitGeneralEnquiry,
  getGeneralEnquiries,
  updateGeneralEnquiry,
} from '../controllers/generalEnquiryController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.post('/', submitGeneralEnquiry);
router.get('/', protect, authorize('admin'), getGeneralEnquiries);
router.patch('/:id', protect, authorize('admin'), updateGeneralEnquiry);

export default router;
