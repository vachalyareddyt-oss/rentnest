import { Router } from 'express';
import {
  createBooking,
  getTenantBookings,
  getOwnerBookings,
  updateBookingStatus,
  cancelBooking,
} from '../controllers/bookingController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();
router.use(protect);

router.post('/', createBooking);
router.get('/tenant', getTenantBookings);
router.get('/owner', authorize('owner', 'admin'), getOwnerBookings);
router.patch('/:id/status', authorize('owner', 'admin'), updateBookingStatus);
router.patch('/:id/cancel', cancelBooking);

export default router;
