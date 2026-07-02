import express from 'express';
import {
  createComplaint,
  getComplaints,
  getComplaintById,
  updateComplaint,
  deleteComplaint,
  assignStaff,
  updateComplaintStatus,
  addInternalNotes,
  bulkUpdateComplaints,
  bulkDeleteComplaints,
  getAIPredictions,
  getCategories,
} from '../controllers/complaintController.js';
import { protect, authorize } from '../middlewares/authMiddleware.js';
import { upload } from '../config/cloudinary.js';

const router = express.Router();

router.use(protect); // All complaint routes require JWT authorization

// Categories list dropdown helper
router.get('/categories', getCategories);

// Core collections & filters
router.route('/')
  .post(authorize('resident'), upload.array('images', 5), createComplaint)
  .get(getComplaints);

// AI predictions utility
router.post('/ai-analyze', getAIPredictions);

// Bulk operations
router.post('/bulk-update', authorize('admin'), bulkUpdateComplaints);
router.post('/bulk-delete', authorize('admin'), bulkDeleteComplaints);

// Individual operations
router.route('/:id')
  .get(getComplaintById)
  .put(authorize('resident'), updateComplaint)
  .delete(authorize('resident'), deleteComplaint);

// Status updates & assignments
router.put('/:id/assign', authorize('admin'), assignStaff);
router.put('/:id/status', upload.array('resolutionImages', 5), updateComplaintStatus);
router.put('/:id/notes', authorize('admin'), addInternalNotes);

export default router;
