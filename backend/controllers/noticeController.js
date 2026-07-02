import Notice from '../models/Notice.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import { sendRealTimeNotification, broadcastEvent } from '../services/socketService.js';
import { sendEmail } from '../services/emailService.js';
import ErrorResponse from '../utils/errorResponse.js';
import asyncHandler from '../middlewares/asyncHandler.js';
import AuditLog from '../models/AuditLog.js';

/**
 * Helper to dispatch email notification to all residents
 */
const emailImportantNotice = async (noticeTitle, noticeContent) => {
  try {
    const residents = await User.find({ role: 'resident', status: 'active' });
    const emailList = residents.map((r) => r.email);

    if (emailList.length === 0) return;

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
        <div style="background-color: #3182ce; padding: 15px; border-radius: 8px 8px 0 0; text-align: center;">
          <h2 style="color: white; margin: 0;">IMPORTANT SOCIETY NOTICE</h2>
        </div>
        <div style="padding: 20px;">
          <h3>${noticeTitle}</h3>
          <p style="line-height: 1.6; color: #4a5568;">${noticeContent}</p>
          <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;">
          <p style="font-size: 12px; color: #718096; text-align: center;">View this notice on the portal under Notice Board.</p>
        </div>
      </div>
    `;

    // Send in bulk or separate tasks
    for (const email of emailList) {
      await sendEmail({
        to: email,
        subject: `Important Notice: ${noticeTitle}`,
        html,
      });
    }
  } catch (error) {
    // Log error but don't fail
  }
};

/**
 * @desc    Create a notice
 * @route   POST /api/v1/notices
 * @access  Private (Admin only)
 */
export const createNotice = asyncHandler(async (req, res, next) => {
  const { title, content, isPinned, expiryDate } = req.body;

  if (!title || !content) {
    return next(new ErrorResponse('Please provide a title and content', 400));
  }

  // Handle attachments
  const attachments = [];
  if (req.files && req.files.length > 0) {
    req.files.forEach((file) => {
      const pathUrl = file.path.startsWith('http') 
        ? file.path 
        : `/uploads/${file.filename}`;
      attachments.push(pathUrl);
    });
  }

  const notice = await Notice.create({
    title,
    content,
    author: req.user.id,
    isPinned: isPinned === 'true' || isPinned === true,
    expiryDate: expiryDate ? new Date(expiryDate) : undefined,
    attachments,
  });

  // Notify residents in-app
  const residents = await User.find({ role: 'resident', status: 'active' });
  for (const resident of residents) {
    const notification = await Notification.create({
      recipient: resident._id,
      title: isPinned ? '📌 Important Notice Posted' : 'New Notice Posted',
      message: `Announcement: "${title}"`,
      type: 'notice',
      link: `/notices?id=${notice._id}`,
    });

    sendRealTimeNotification(resident._id, {
      id: notification._id,
      title: notification.title,
      message: notification.message,
      type: notification.type,
      link: notification.link,
      createdAt: notification.createdAt,
    });
  }

  // Broadcast socket event
  broadcastEvent('notice_created', {
    id: notice._id,
    title: notice.title,
    isPinned: notice.isPinned,
  });

  // Email notifications for pinned/important notices
  if (notice.isPinned) {
    await emailImportantNotice(title, content);
  }

  // Log audit
  await AuditLog.create({
    actor: req.user.id,
    action: 'NOTICE_CREATED',
    details: { noticeId: notice._id, title: notice.title },
    ipAddress: req.ip,
    userAgent: req.headers['user-agent'],
  });

  res.status(201).json({
    success: true,
    message: 'Notice created successfully',
    data: notice,
  });
});

/**
 * @desc    Get all notices
 * @route   GET /api/v1/notices
 * @access  Private
 */
export const getNotices = asyncHandler(async (req, res, next) => {
  const { search, page = 1, limit = 10 } = req.query;

  const query = {
    $or: [
      { expiryDate: { $exists: false } },
      { expiryDate: { $gt: new Date() } },
      { expiryDate: null }
    ]
  };

  if (search) {
    query.$text = { $search: search };
  }

  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const skip = (pageNum - 1) * limitNum;

  const total = await Notice.countDocuments(query);

  // Return pinned notices first, then sorted by newest
  const notices = await Notice.find(query)
    .populate('author', 'name role')
    .populate('comments.user', 'name role flatNumber')
    .sort({ isPinned: -1, createdAt: -1 })
    .skip(skip)
    .limit(limitNum);

  res.status(200).json({
    success: true,
    count: notices.length,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      pages: Math.ceil(total / limitNum),
    },
    data: notices,
  });
});

/**
 * @desc    Get notice by ID
 * @route   GET /api/v1/notices/:id
 * @access  Private
 */
export const getNoticeById = asyncHandler(async (req, res, next) => {
  const notice = await Notice.findById(req.params.id)
    .populate('author', 'name role')
    .populate('comments.user', 'name role flatNumber');

  if (!notice) {
    return next(new ErrorResponse('Notice not found', 404));
  }

  res.status(200).json({
    success: true,
    data: notice,
  });
});

/**
 * @desc    Update notice
 * @route   PUT /api/v1/notices/:id
 * @access  Private (Admin only)
 */
export const updateNotice = asyncHandler(async (req, res, next) => {
  const { title, content, isPinned, expiryDate } = req.body;

  let notice = await Notice.findById(req.params.id);
  if (!notice) {
    return next(new ErrorResponse('Notice not found', 404));
  }

  if (title) notice.title = title;
  if (content) notice.content = content;
  if (isPinned !== undefined) notice.isPinned = isPinned === 'true' || isPinned === true;
  if (expiryDate !== undefined) notice.expiryDate = expiryDate ? new Date(expiryDate) : null;

  await notice.save();

  res.status(200).json({
    success: true,
    message: 'Notice updated successfully',
    data: notice,
  });
});

/**
 * @desc    Delete notice
 * @route   DELETE /api/v1/notices/:id
 * @access  Private (Admin only)
 */
export const deleteNotice = asyncHandler(async (req, res, next) => {
  const notice = await Notice.findById(req.params.id);
  if (!notice) {
    return next(new ErrorResponse('Notice not found', 404));
  }

  await notice.deleteOne();

  await AuditLog.create({
    actor: req.user.id,
    action: 'NOTICE_DELETED',
    details: { noticeId: req.params.id, title: notice.title },
    ipAddress: req.ip,
    userAgent: req.headers['user-agent'],
  });

  res.status(200).json({
    success: true,
    message: 'Notice deleted successfully',
  });
});

/**
 * @desc    Like or Unlike a notice
 * @route   POST /api/v1/notices/:id/like
 * @access  Private
 */
export const likeNotice = asyncHandler(async (req, res, next) => {
  const notice = await Notice.findById(req.params.id);
  if (!notice) {
    return next(new ErrorResponse('Notice not found', 404));
  }

  const likeIndex = notice.likes.indexOf(req.user.id);
  if (likeIndex > -1) {
    // Already liked, so unlike
    notice.likes.splice(likeIndex, 1);
  } else {
    // Like it
    notice.likes.push(req.user.id);
  }

  await notice.save();

  res.status(200).json({
    success: true,
    likesCount: notice.likes.length,
    liked: likeIndex === -1,
  });
});

/**
 * @desc    Add comment to notice
 * @route   POST /api/v1/notices/:id/comments
 * @access  Private
 */
export const addComment = asyncHandler(async (req, res, next) => {
  const { text } = req.body;

  if (!text) {
    return next(new ErrorResponse('Comment text is required', 400));
  }

  const notice = await Notice.findById(req.params.id);
  if (!notice) {
    return next(new ErrorResponse('Notice not found', 404));
  }

  const comment = {
    user: req.user.id,
    text,
    timestamp: new Date(),
  };

  notice.comments.push(comment);
  await notice.save();

  // Populate user info for returned comment
  const populatedNotice = await Notice.findById(req.params.id)
    .populate('comments.user', 'name role flatNumber');
  
  const addedComment = populatedNotice.comments[populatedNotice.comments.length - 1];

  res.status(201).json({
    success: true,
    message: 'Comment added successfully',
    comment: addedComment,
  });
});

/**
 * @desc    Delete comment from notice
 * @route   DELETE /api/v1/notices/:id/comments/:commentId
 * @access  Private
 */
export const deleteComment = asyncHandler(async (req, res, next) => {
  const notice = await Notice.findById(req.params.id);
  if (!notice) {
    return next(new ErrorResponse('Notice not found', 404));
  }

  const comment = notice.comments.id(req.params.commentId);
  if (!comment) {
    return next(new ErrorResponse('Comment not found', 404));
  }

  // Check if owner of comment or Admin
  if (comment.user.toString() !== req.user.id && req.user.role !== 'admin') {
    return next(new ErrorResponse('Not authorized to delete this comment', 403));
  }

  comment.deleteOne();
  await notice.save();

  res.status(200).json({
    success: true,
    message: 'Comment deleted successfully',
  });
});
