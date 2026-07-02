import express from 'express';
import {
  createNotice,
  getNotices,
  getNoticeById,
  updateNotice,
  deleteNotice,
  likeNotice,
  addComment,
  deleteComment,
} from '../controllers/noticeController.js';
import { protect, authorize } from '../middlewares/authMiddleware.js';
import { upload } from '../config/cloudinary.js';

const router = express.Router();

router.use(protect); // All notice routes require authentication

router.route('/')
  .get(getNotices)
  .post(authorize('admin'), upload.array('attachments', 3), createNotice);

router.route('/:id')
  .get(getNoticeById)
  .put(authorize('admin'), updateNotice)
  .delete(authorize('admin'), deleteNotice);

router.post('/:id/like', likeNotice);
router.post('/:id/comments', addComment);
router.delete('/:id/comments/:commentId', deleteComment);

export default router;
