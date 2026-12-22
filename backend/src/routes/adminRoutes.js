import { Router } from 'express';
import {
  getAdminStats,
  getAllUsers,
  updateUserByAdmin,
  deleteUserByAdmin,
  getVerifications,
  reviewVerification,
  getAllPropertiesAdmin,
  reviewPropertyAdmin,
  getAllBookingsAdmin,
} from '../controllers/adminController.js';
import {
  getGeneralEnquiries,
  updateGeneralEnquiry,
} from '../controllers/generalEnquiryController.js';
import { deleteProperty } from '../controllers/propertyController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();
router.use(protect, authorize('admin'));

router.get('/stats', getAdminStats);
router.get('/users', getAllUsers);
router.patch('/users/:id', updateUserByAdmin);
router.delete('/users/:id', deleteUserByAdmin);

router.get('/verifications', getVerifications);
router.patch('/verifications/:userId', reviewVerification);

router.get('/properties', getAllPropertiesAdmin);
router.patch('/properties/:id/review', reviewPropertyAdmin);
router.delete('/properties/:id', deleteProperty);

router.get('/bookings', getAllBookingsAdmin);
router.get('/general-enquiries', getGeneralEnquiries);
router.patch('/general-enquiries/:id', updateGeneralEnquiry);

export default router;
