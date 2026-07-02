import Staff from '../models/Staff.js';
import User from '../models/User.js';
import Complaint from '../models/Complaint.js';
import ErrorResponse from '../utils/errorResponse.js';
import asyncHandler from '../middlewares/asyncHandler.js';

/**
 * @desc    Get all staff specialty profiles
 * @route   GET /api/v1/staff
 * @access  Private (Admin only)
 */
export const getAllStaff = asyncHandler(async (req, res, next) => {
  const staff = await Staff.find()
    .populate('user', 'name email phone status')
    .populate('specialtyCategory', 'name description');

  res.status(200).json({
    success: true,
    count: staff.length,
    data: staff,
  });
});

/**
 * @desc    Get staff members by specialty category
 * @route   GET /api/v1/staff/category/:categoryId
 * @access  Private (Admin only)
 */
export const getStaffByCategory = asyncHandler(async (req, res, next) => {
  const staff = await Staff.find({ specialtyCategory: req.params.categoryId })
    .populate('user', 'name email phone status')
    .populate('specialtyCategory', 'name');

  res.status(200).json({
    success: true,
    count: staff.length,
    data: staff,
  });
});

/**
 * @desc    Get staff performance / dashboard statistics
 * @route   GET /api/v1/staff/dashboard-stats
 * @access  Private (Staff only)
 */
export const getStaffDashboardStats = asyncHandler(async (req, res, next) => {
  const staffUserId = req.user.id;

  const totalAssigned = await Complaint.countDocuments({
    assignedStaff: staffUserId,
    status: 'assigned',
  });

  const inProgress = await Complaint.countDocuments({
    assignedStaff: staffUserId,
    status: 'in_progress',
  });

  const waitingForResident = await Complaint.countDocuments({
    assignedStaff: staffUserId,
    status: 'waiting_for_resident',
  });

  const resolved = await Complaint.countDocuments({
    assignedStaff: staffUserId,
    status: 'resolved',
  });

  const closed = await Complaint.countDocuments({
    assignedStaff: staffUserId,
    status: 'closed',
  });

  const staffProfile = await Staff.findOne({ user: staffUserId })
    .populate('specialtyCategory', 'name');

  res.status(200).json({
    success: true,
    data: {
      profile: {
        specialty: staffProfile ? staffProfile.specialtyCategory.name : 'General',
        rating: staffProfile ? staffProfile.rating : 5.0,
        completedTasks: staffProfile ? staffProfile.completedTasksCount : 0,
      },
      stats: {
        assigned: totalAssigned,
        inProgress,
        waitingForResident,
        resolved,
        closed,
        totalTasks: totalAssigned + inProgress + waitingForResident + resolved + closed,
      },
    },
  });
});

/**
 * @desc    Update staff availability status
 * @route   PUT /api/v1/staff/availability
 * @access  Private (Staff only)
 */
export const updateAvailability = asyncHandler(async (req, res, next) => {
  const { availability } = req.body;

  if (availability === undefined) {
    return next(new ErrorResponse('Availability value (true/false) is required', 400));
  }

  const staff = await Staff.findOne({ user: req.user.id });
  if (!staff) {
    return next(new ErrorResponse('Staff profile not found', 404));
  }

  staff.availability = availability;
  await staff.save();

  res.status(200).json({
    success: true,
    message: `Availability updated to ${availability}`,
    data: staff,
  });
});
