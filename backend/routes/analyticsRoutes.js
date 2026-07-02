import express from 'express';
import {
  getAdminDashboardStats,
  getResidentDashboardStats,
  exportReports,
} from '../controllers/analyticsController.js';
import { protect, authorize } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.use(protect); // All analytics routes require authentication

router.get('/admin-dashboard', authorize('admin'), getAdminDashboardStats);
router.get('/resident-dashboard', authorize('resident'), getResidentDashboardStats);
router.get('/export', authorize('admin'), exportReports);

export default router;
