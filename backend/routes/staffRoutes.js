import express from 'express';
import {
  getAllStaff,
  getStaffByCategory,
  getStaffDashboardStats,
  updateAvailability,
} from '../controllers/staffController.js';
import { protect, authorize } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.use(protect); // All staff routes require authentication

router.get('/', authorize('admin'), getAllStaff);
router.get('/category/:categoryId', authorize('admin'), getStaffByCategory);
router.get('/dashboard-stats', authorize('staff'), getStaffDashboardStats);
router.put('/availability', authorize('staff'), updateAvailability);

export default router;
