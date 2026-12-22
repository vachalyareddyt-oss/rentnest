import { Router } from 'express';
import {
  getProperties,
  getSuggestions,
  getMetaStats,
  getPropertyById,
  getOwnerProperties,
  createProperty,
  updateProperty,
  updatePropertyAvailability,
  deleteProperty,
} from '../controllers/propertyController.js';
import { protect, optionalAuth, authorize } from '../middleware/auth.js';
import { propertyUpload, enforceImageSizeLimit } from '../middleware/upload.js';

const router = Router();

router.get('/', getProperties);
router.get('/suggestions', getSuggestions);
router.get('/meta/stats', getMetaStats);
router.get('/owner/my-properties', protect, authorize('owner', 'admin'), getOwnerProperties);
router.get('/:id', optionalAuth, getPropertyById);

router.post(
  '/',
  protect,
  authorize('owner', 'admin'),
  propertyUpload,
  enforceImageSizeLimit,
  createProperty
);
router.put(
  '/:id',
  protect,
  authorize('owner', 'admin'),
  propertyUpload,
  enforceImageSizeLimit,
  updateProperty
);
router.patch(
  '/:id/availability',
  protect,
  authorize('owner', 'admin'),
  updatePropertyAvailability
);
router.delete('/:id', protect, authorize('owner', 'admin'), deleteProperty);

export default router;
