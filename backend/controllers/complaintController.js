import mongoose from 'mongoose';
import Complaint from '../models/Complaint.js';
import ComplaintHistory from '../models/ComplaintHistory.js';
import Category from '../models/Category.js';
import User from '../models/User.js';
import Staff from '../models/Staff.js';
import Feedback from '../models/Feedback.js';
import Notification from '../models/Notification.js';
import ErrorResponse from '../utils/errorResponse.js';
import asyncHandler from '../middlewares/asyncHandler.js';
import { suggestCategory, predictPriority, detectDuplicateComplaint, generateSummary } from '../services/aiService.js';
import { sendRealTimeNotification, broadcastEvent } from '../services/socketService.js';
import AuditLog from '../models/AuditLog.js';

/**
 * Helper to dispatch notification in-app and via Socket.IO
 */
const createAndSendNotification = async (recipientId, title, message, type, link) => {
  try {
    const notification = await Notification.create({
      recipient: recipientId,
      title,
      message,
      type,
      link,
    });

    sendRealTimeNotification(recipientId, {
      id: notification._id,
      title: notification.title,
      message: notification.message,
      type: notification.type,
      link: notification.link,
      createdAt: notification.createdAt,
    });
  } catch (error) {
    // Log error but don't crash
  }
};

/**
 * @desc    Create a new complaint
 * @route   POST /api/v1/complaints
 * @access  Private (Resident only)
 */
export const createComplaint = asyncHandler(async (req, res, next) => {
  const { title, description } = req.body;
  let { categoryId, priority } = req.body;

  if (!title || !description) {
    return next(new ErrorResponse('Please provide a title and description', 400));
  }

  // 1. Image upload handling
  const filePaths = [];
  if (req.files && req.files.length > 0) {
    req.files.forEach((file) => {
      // Local fallback gives 'path' relative to backend/uploads, Cloudinary gives secure URL
      const pathUrl = file.path.startsWith('http') 
        ? file.path 
        : `/uploads/${file.filename}`;
      filePaths.push(pathUrl);
    });
  }

  // 2. AI suggestions if details are omitted
  let resolvedCategoryId = categoryId;
  let aiSuggested = false;
  if (!resolvedCategoryId) {
    const aiCat = await suggestCategory(title, description);
    if (aiCat) {
      resolvedCategoryId = aiCat.categoryId;
      aiSuggested = true;
    }
  }

  let resolvedPriority = priority;
  if (!resolvedPriority) {
    const aiPriority = predictPriority(title, description);
    resolvedPriority = aiPriority.priority;
  }

  // 3. Category verification and SLA calculation
  const category = await Category.findById(resolvedCategoryId);
  if (!category) {
    return next(new ErrorResponse('Invalid Category ID', 404));
  }

  const slaHours = category.slaHours || 24;
  const slaExpiry = new Date(Date.now() + slaHours * 60 * 60 * 1000);

  // 4. QR Code integration (Public QR Code generator URL)
  const tempId = new mongoose.Types.ObjectId();
  const trackingUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/complaints/${tempId}`;
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(trackingUrl)}`;

  // 5. Create Complaint
  const complaint = new Complaint({
    _id: tempId,
    title,
    description,
    resident: req.user.id,
    category: resolvedCategoryId,
    priority: resolvedPriority,
    status: 'open',
    images: filePaths,
    slaExpiry,
    qrCodeUrl,
  });

  await complaint.save();

  // 6. Record Initial History
  await ComplaintHistory.create({
    complaint: complaint._id,
    previousStatus: 'created',
    newStatus: 'open',
    updatedBy: req.user.id,
    remarks: 'Complaint lodged by resident.' + (aiSuggested ? ' (Category auto-assigned by AI)' : ''),
    ipAddress: req.ip,
  });

  // 7. Notify Admins
  const admins = await User.find({ role: 'admin' });
  const shortSummary = generateSummary(title, description);

  for (const admin of admins) {
    await createAndSendNotification(
      admin._id,
      'New Complaint Registered',
      `Flat ${req.user.flatNumber} raised: "${shortSummary}"`,
      'complaint',
      `/admin/complaints?id=${complaint._id}`
    );
  }

  // Real-time broadcast for admin dashboards
  broadcastEvent('complaint_created', {
    id: complaint._id,
    title: complaint.title,
    status: complaint.status,
    priority: complaint.priority,
    category: category.name,
    flatNumber: req.user.flatNumber,
  });

  res.status(201).json({
    success: true,
    message: 'Complaint raised successfully',
    data: complaint,
  });
});

/**
 * @desc    Get all complaints (paginated, filtered, role-based)
 * @route   GET /api/v1/complaints
 * @access  Private
 */
export const getComplaints = asyncHandler(async (req, res, next) => {
  const { status, priority, category, search, page = 1, limit = 10, sort = '-createdAt' } = req.query;

  const query = {};

  // Role-based restrictions
  if (req.user.role === 'resident') {
    query.resident = req.user.id;
  } else if (req.user.role === 'staff') {
    query.assignedStaff = req.user.id;
  }

  // Advanced Filters
  if (status) {
    query.status = status;
  }
  if (priority) {
    query.priority = priority;
  }
  if (category) {
    query.category = category;
  }

  // Text index search if query provided
  if (search) {
    query.$text = { $search: search };
  }

  // Paginate
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const skip = (pageNum - 1) * limitNum;

  const total = await Complaint.countDocuments(query);
  
  const complaints = await Complaint.find(query)
    .populate('resident', 'name email flatNumber phone')
    .populate('category', 'name description slaHours')
    .populate('assignedStaff', 'name email phone')
    .sort(sort)
    .skip(skip)
    .limit(limitNum);

  res.status(200).json({
    success: true,
    count: complaints.length,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      pages: Math.ceil(total / limitNum),
    },
    data: complaints,
  });
});

/**
 * @desc    Get single complaint details + timeline
 * @route   GET /api/v1/complaints/:id
 * @access  Private
 */
export const getComplaintById = asyncHandler(async (req, res, next) => {
  const complaint = await Complaint.findById(req.params.id)
    .populate('resident', 'name email flatNumber phone')
    .populate('category', 'name description slaHours')
    .populate('assignedStaff', 'name email phone');

  if (!complaint) {
    return next(new ErrorResponse('Complaint not found', 404));
  }

  // Authorization Check
  if (req.user.role === 'resident' && complaint.resident._id.toString() !== req.user.id) {
    return next(new ErrorResponse('Not authorized to view this complaint', 403));
  }
  if (req.user.role === 'staff' && complaint.assignedStaff && complaint.assignedStaff._id.toString() !== req.user.id) {
    return next(new ErrorResponse('Not authorized to view this complaint', 403));
  }

  // Fetch timeline / history log
  const timeline = await ComplaintHistory.find({ complaint: complaint._id })
    .populate('updatedBy', 'name role')
    .sort('timestamp');

  // Fetch feedback if resolved/closed
  const feedback = await Feedback.findOne({ complaint: complaint._id });

  res.status(200).json({
    success: true,
    data: complaint,
    timeline,
    feedback,
  });
});

/**
 * @desc    Update complaint details (Resident only, before processing starts)
 * @route   PUT /api/v1/complaints/:id
 * @access  Private (Resident)
 */
export const updateComplaint = asyncHandler(async (req, res, next) => {
  const { title, description, categoryId, priority } = req.body;

  let complaint = await Complaint.findById(req.params.id);
  if (!complaint) {
    return next(new ErrorResponse('Complaint not found', 404));
  }

  // Check ownership
  if (complaint.resident.toString() !== req.user.id) {
    return next(new ErrorResponse('Not authorized to edit this complaint', 403));
  }

  // Block updates if status is not open or reopened
  if (!['open', 'reopened'].includes(complaint.status)) {
    return next(new ErrorResponse('Cannot modify complaints already being processed', 400));
  }

  if (title) complaint.title = title;
  if (description) complaint.description = description;
  
  if (categoryId) {
    const category = await Category.findById(categoryId);
    if (!category) {
      return next(new ErrorResponse('Invalid Category ID', 404));
    }
    complaint.category = categoryId;
    
    // Recalculate SLA
    const timeDiff = complaint.createdAt.getTime() - Date.now();
    complaint.slaExpiry = new Date(Date.now() + (category.slaHours * 60 * 60 * 1000) + timeDiff);
  }
  
  if (priority) complaint.priority = priority;

  await complaint.save();

  res.status(200).json({
    success: true,
    message: 'Complaint updated successfully',
    data: complaint,
  });
});

/**
 * @desc    Delete complaint (Resident only, before processing starts)
 * @route   DELETE /api/v1/complaints/:id
 * @access  Private (Resident)
 */
export const deleteComplaint = asyncHandler(async (req, res, next) => {
  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) {
    return next(new ErrorResponse('Complaint not found', 404));
  }

  // Check ownership
  if (complaint.resident.toString() !== req.user.id) {
    return next(new ErrorResponse('Not authorized to delete this complaint', 403));
  }

  // Block if staff assigned or progress started
  if (!['open', 'reopened'].includes(complaint.status)) {
    return next(new ErrorResponse('Cannot delete complaints already in progress', 400));
  }

  await complaint.deleteOne();

  // Clear timeline logs
  await ComplaintHistory.deleteMany({ complaint: req.params.id });

  res.status(200).json({
    success: true,
    message: 'Complaint deleted successfully',
  });
});

/**
 * @desc    Assign maintenance staff and priority (Admin only)
 * @route   PUT /api/v1/complaints/:id/assign
 * @access  Private (Admin)
 */
export const assignStaff = asyncHandler(async (req, res, next) => {
  const { staffUserId, priority, internalNotes } = req.body;

  if (!staffUserId) {
    return next(new ErrorResponse('Please specify a staff user to assign', 400));
  }

  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) {
    return next(new ErrorResponse('Complaint not found', 404));
  }

  // Validate staff account
  const staffUser = await User.findOne({ _id: staffUserId, role: 'staff' });
  if (!staffUser) {
    return next(new ErrorResponse('Assigned user is not a valid staff member', 404));
  }

  const previousStatus = complaint.status;
  complaint.assignedStaff = staffUserId;
  complaint.status = 'assigned';
  if (priority) complaint.priority = priority;
  if (internalNotes) complaint.internalNotes = internalNotes;

  await complaint.save();

  // Create timeline record
  await ComplaintHistory.create({
    complaint: complaint._id,
    previousStatus,
    newStatus: 'assigned',
    updatedBy: req.user.id,
    remarks: `Assigned to technician ${staffUser.name}.`,
    ipAddress: req.ip,
  });

  // Notify Resident
  await createAndSendNotification(
    complaint.resident,
    'Complaint Assigned',
    `Your complaint "${complaint.title}" has been assigned to ${staffUser.name}.`,
    'complaint',
    `/complaints/${complaint._id}`
  );

  // Notify Staff Member
  await createAndSendNotification(
    staffUser._id,
    'New Task Assigned',
    `You have been assigned: "${complaint.title}" in Flat ${complaint.resident}`,
    'complaint',
    `/staff/tasks?id=${complaint._id}`
  );

  // Audit
  await AuditLog.create({
    actor: req.user.id,
    action: 'COMPLAINT_ASSIGNED',
    details: { complaintId: complaint._id, staffId: staffUser._id },
    ipAddress: req.ip,
    userAgent: req.headers['user-agent'],
  });

  res.status(200).json({
    success: true,
    message: 'Staff assigned successfully',
    data: complaint,
  });
});

/**
 * @desc    Update complaint status (transitions)
 * @route   PUT /api/v1/complaints/:id/status
 * @access  Private
 */
export const updateComplaintStatus = asyncHandler(async (req, res, next) => {
  const { status, remarks } = req.body;

  if (!status) {
    return next(new ErrorResponse('Please specify a target status', 400));
  }

  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) {
    return next(new ErrorResponse('Complaint not found', 404));
  }

  const previousStatus = complaint.status;

  // Authorization and State Transition Logic
  if (req.user.role === 'staff') {
    // Staff can only move status: assigned -> in_progress -> resolved/waiting_for_resident
    if (complaint.assignedStaff.toString() !== req.user.id) {
      return next(new ErrorResponse('Not authorized to update this task', 403));
    }
    const allowedStaffStates = ['in_progress', 'waiting_for_resident', 'resolved'];
    if (!allowedStaffStates.includes(status)) {
      return next(new ErrorResponse(`Staff cannot change status to ${status}`, 400));
    }
    
    // If resolving, require resolution details or photo if uploaded
    if (status === 'resolved' && req.files && req.files.length > 0) {
      const resFiles = [];
      req.files.forEach((file) => {
        const pathUrl = file.path.startsWith('http') 
          ? file.path 
          : `/uploads/${file.filename}`;
        resFiles.push(pathUrl);
      });
      complaint.resolutionImages = resFiles;
    }
  } else if (req.user.role === 'resident') {
    // Resident can only: resolved -> closed OR resolved/closed -> reopened
    if (complaint.resident.toString() !== req.user.id) {
      return next(new ErrorResponse('Not authorized to update this complaint', 403));
    }

    if (status === 'closed') {
      const { rating, feedbackComments } = req.body;
      if (!rating) {
        return next(new ErrorResponse('Rating is required to close a complaint', 400));
      }
      // Log resident feedback
      await Feedback.create({
        complaint: complaint._id,
        resident: req.user.id,
        rating,
        comments: feedbackComments,
      });

      // Update staff statistics
      if (complaint.assignedStaff) {
        const staffProfile = await Staff.findOne({ user: complaint.assignedStaff });
        if (staffProfile) {
          staffProfile.completedTasksCount += 1;
          // Recalculate average rating
          const feedCount = await Feedback.countDocuments({
            complaint: { $in: await Complaint.find({ assignedStaff: complaint.assignedStaff }).distinct('_id') }
          });
          staffProfile.rating = Math.round(((staffProfile.rating * (feedCount) + rating) / (feedCount + 1)) * 10) / 10;
          await staffProfile.save();
        }
      }
    } else if (status === 'reopened') {
      if (!remarks) {
        return next(new ErrorResponse('Please provide reopening remarks', 400));
      }
      complaint.escalated = false; // Reset SLA escalation flag
    } else {
      return next(new ErrorResponse(`Residents cannot change status to ${status}`, 400));
    }
  }

  // Update status
  complaint.status = status;
  await complaint.save();

  // Create timeline record
  await ComplaintHistory.create({
    complaint: complaint._id,
    previousStatus,
    newStatus: status,
    updatedBy: req.user.id,
    remarks: remarks || `Status transitioned from ${previousStatus} to ${status}.`,
    ipAddress: req.ip,
  });

  // Notifications Dispatch
  if (req.user.role === 'staff') {
    // Notify resident
    await createAndSendNotification(
      complaint.resident,
      `Complaint ${status === 'resolved' ? 'Resolved' : 'Updated'}`,
      `Technician marked your complaint "${complaint.title}" as ${status.replace('_', ' ')}.`,
      'complaint',
      `/complaints/${complaint._id}`
    );
  } else if (req.user.role === 'resident') {
    // Notify admins / staff
    const notifyId = complaint.assignedStaff || (await User.findOne({ role: 'admin' }))._id;
    await createAndSendNotification(
      notifyId,
      `Complaint ${status}`,
      `Resident flat ${req.user.flatNumber} has marked complaint "${complaint.title}" as ${status}.`,
      'complaint',
      `/admin/complaints?id=${complaint._id}`
    );
  }

  res.status(200).json({
    success: true,
    message: `Status updated to ${status}`,
    data: complaint,
  });
});

/**
 * @desc    Add admin internal notes
 * @route   PUT /api/v1/complaints/:id/notes
 * @access  Private (Admin only)
 */
export const addInternalNotes = asyncHandler(async (req, res, next) => {
  const { notes } = req.body;

  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) {
    return next(new ErrorResponse('Complaint not found', 404));
  }

  complaint.internalNotes = notes;
  await complaint.save();

  res.status(200).json({
    success: true,
    message: 'Internal notes updated successfully',
    data: complaint,
  });
});

/**
 * @desc    Bulk update complaints status or priority (Admin only)
 * @route   POST /api/v1/complaints/bulk-update
 * @access  Private (Admin)
 */
export const bulkUpdateComplaints = asyncHandler(async (req, res, next) => {
  const { ids, status, priority } = req.body;

  if (!ids || !Array.isArray(ids) || ids.length === 0) {
    return next(new ErrorResponse('Please provide an array of complaint IDs', 400));
  }

  const updateFields = {};
  if (status) updateFields.status = status;
  if (priority) updateFields.priority = priority;

  const result = await Complaint.updateMany({ _id: { $in: ids } }, { $set: updateFields });

  // Record history and audit for each
  for (const id of ids) {
    await ComplaintHistory.create({
      complaint: id,
      previousStatus: 'bulk_edit',
      newStatus: status || 'bulk_edit',
      updatedBy: req.user.id,
      remarks: 'Bulk update performed by Administrator.',
      ipAddress: req.ip,
    });
  }

  await AuditLog.create({
    actor: req.user.id,
    action: 'COMPLAINT_BULK_UPDATE',
    details: { count: ids.length, fields: updateFields },
    ipAddress: req.ip,
    userAgent: req.headers['user-agent'],
  });

  res.status(200).json({
    success: true,
    message: `Successfully updated ${result.modifiedCount} complaints.`,
  });
});

/**
 * @desc    Bulk delete complaints (Admin only)
 * @route   POST /api/v1/complaints/bulk-delete
 * @access  Private (Admin)
 */
export const bulkDeleteComplaints = asyncHandler(async (req, res, next) => {
  const { ids } = req.body;

  if (!ids || !Array.isArray(ids) || ids.length === 0) {
    return next(new ErrorResponse('Please provide an array of complaint IDs', 400));
  }

  await Complaint.deleteMany({ _id: { $in: ids } });
  await ComplaintHistory.deleteMany({ complaint: { $in: ids } });
  await Feedback.deleteMany({ complaint: { $in: ids } });

  await AuditLog.create({
    actor: req.user.id,
    action: 'COMPLAINT_BULK_DELETE',
    details: { count: ids.length },
    ipAddress: req.ip,
    userAgent: req.headers['user-agent'],
  });

  res.status(200).json({
    success: true,
    message: `Successfully deleted complaints.`,
  });
});

/**
 * @desc    Analyze title/desc for AI assists
 * @route   POST /api/v1/complaints/ai-analyze
 * @access  Private
 */
export const getAIPredictions = asyncHandler(async (req, res, next) => {
  const { title, description } = req.body;

  if (!title || !description) {
    return next(new ErrorResponse('Please provide both title and description', 400));
  }

  const catSuggestion = await suggestCategory(title, description);
  const priorityPred = predictPriority(title, description);
  const duplicateCheck = await detectDuplicateComplaint(title, description);
  const summaryText = generateSummary(title, description);

  res.status(200).json({
    success: true,
    data: {
      category: catSuggestion,
      priority: priorityPred,
      duplicateDetection: duplicateCheck,
      summary: summaryText,
    },
  });
});

/**
 * @desc    Get all categories
 * @route   GET /api/v1/complaints/categories
 * @access  Private
 */
export const getCategories = asyncHandler(async (req, res, next) => {
  const categories = await Category.find();
  res.status(200).json({
    success: true,
    data: categories,
  });
});
