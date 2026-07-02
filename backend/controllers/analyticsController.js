import Complaint from '../models/Complaint.js';
import Category from '../models/Category.js';
import Staff from '../models/Staff.js';
import User from '../models/User.js';
import Notice from '../models/Notice.js';
import Notification from '../models/Notification.js';
import AuditLog from '../models/AuditLog.js';
import { generateComplaintsPDF } from '../services/pdfService.js';
import { generateComplaintsExcel } from '../services/excelService.js';
import ErrorResponse from '../utils/errorResponse.js';
import asyncHandler from '../middlewares/asyncHandler.js';

/**
 * @desc    Get dashboard metrics, charts data & activity logs
 * @route   GET /api/v1/analytics/admin-dashboard
 * @access  Private (Admin only)
 */
export const getAdminDashboardStats = asyncHandler(async (req, res, next) => {
  const now = new Date();

  // 1. Status Counts
  const statusStats = await Complaint.aggregate([
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);
  const statusSummary = {
    open: 0,
    assigned: 0,
    in_progress: 0,
    waiting_for_resident: 0,
    resolved: 0,
    closed: 0,
    reopened: 0,
    total: 0,
  };
  statusStats.forEach((stat) => {
    statusSummary[stat._id] = stat.count;
    statusSummary.total += stat.count;
  });

  // 2. Overdue count (SLA breached, not resolved or closed)
  const overdueCount = await Complaint.countDocuments({
    status: { $in: ['open', 'assigned', 'in_progress', 'reopened'] },
    slaExpiry: { $lt: now },
  });
  statusSummary.overdue = overdueCount;

  // 3. Priority Distribution
  const priorityStats = await Complaint.aggregate([
    { $group: { _id: '$priority', count: { $sum: 1 } } },
  ]);
  const prioritySummary = { low: 0, medium: 0, high: 0, urgent: 0 };
  priorityStats.forEach((stat) => {
    prioritySummary[stat._id] = stat.count;
  });

  // 4. Category-wise Distribution
  const categoryStats = await Complaint.aggregate([
    { $group: { _id: '$category', count: { $sum: 1 } } },
  ]);
  // Populate category names
  const categoryDistribution = [];
  for (const stat of categoryStats) {
    const category = await Category.findById(stat._id);
    categoryDistribution.push({
      name: category ? category.name : 'Unknown',
      count: stat.count,
    });
  }

  // 5. Monthly Trends (Last 6 Months)
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
  sixMonthsAgo.setDate(1); // Set to start of month
  
  const monthlyStats = await Complaint.aggregate([
    { $match: { createdAt: { $gte: sixMonthsAgo } } },
    {
      $group: {
        _id: {
          year: { $year: '$createdAt' },
          month: { $month: '$createdAt' },
        },
        count: { $sum: 1 },
      },
    },
    { $sort: { '_id.year': 1, '_id.month': 1 } },
  ]);

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthlyTrends = [];
  
  // Fill trend list with last 6 months (ensuring zero-filled placeholders for months with no complaints)
  for (let i = 0; i < 6; i++) {
    const d = new Date();
    d.setMonth(d.getMonth() - 5 + i);
    const y = d.getFullYear();
    const m = d.getMonth() + 1; // 1-indexed

    const found = monthlyStats.find((s) => s._id.year === y && s._id.month === m);
    monthlyTrends.push({
      month: `${monthNames[m - 1]} ${y.toString().substring(2)}`,
      count: found ? found.count : 0,
    });
  }

  // 6. Average Resolution Time (in hours, based on closed/resolved tickets)
  const resolvedComplaints = await Complaint.find({
    status: { $in: ['resolved', 'closed'] },
  });
  let totalResTimeMs = 0;
  resolvedComplaints.forEach((c) => {
    totalResTimeMs += c.updatedAt.getTime() - c.createdAt.getTime();
  });
  const averageResolutionHours = resolvedComplaints.length > 0
    ? Math.round((totalResTimeMs / (1000 * 60 * 60 * resolvedComplaints.length)) * 10) / 10
    : 0;

  // 7. Staff Performance Rank
  const staffList = await Staff.find()
    .populate('user', 'name email status')
    .populate('specialtyCategory', 'name');
  
  const staffPerformance = staffList.map((s) => ({
    name: s.user ? s.user.name : 'Unknown',
    specialty: s.specialtyCategory ? s.specialtyCategory.name : 'General',
    rating: s.rating,
    completedTasks: s.completedTasksCount,
    availability: s.availability,
  })).sort((a, b) => b.completedTasks - a.completedTasks);

  // 8. Recent Audit Logs
  const recentLogs = await AuditLog.find()
    .populate('actor', 'name role')
    .sort('-timestamp')
    .limit(10);

  res.status(200).json({
    success: true,
    data: {
      statusSummary,
      prioritySummary,
      categoryDistribution,
      monthlyTrends,
      averageResolutionHours,
      staffPerformance,
      recentLogs: recentLogs.map((log) => ({
        id: log._id,
        actorName: log.actor ? log.actor.name : 'System / Guest',
        actorRole: log.actor ? log.actor.role : 'system',
        action: log.action,
        details: log.details,
        timestamp: log.timestamp,
      })),
    },
  });
});

/**
 * @desc    Get dashboard summary metrics for resident
 * @route   GET /api/v1/analytics/resident-dashboard
 * @access  Private (Resident only)
 */
export const getResidentDashboardStats = asyncHandler(async (req, res, next) => {
  const residentId = req.user.id;

  const totalRaised = await Complaint.countDocuments({ resident: residentId });
  const openCount = await Complaint.countDocuments({ resident: residentId, status: 'open' });
  const inProgressCount = await Complaint.countDocuments({
    resident: residentId,
    status: { $in: ['assigned', 'in_progress', 'reopened'] },
  });
  const resolvedCount = await Complaint.countDocuments({ resident: residentId, status: 'resolved' });
  const closedCount = await Complaint.countDocuments({ resident: residentId, status: 'closed' });

  // Get recent 3 pinned/normal notices
  const recentNotices = await Notice.find({
    $or: [
      { expiryDate: { $exists: false } },
      { expiryDate: { $gt: new Date() } },
      { expiryDate: null }
    ]
  })
    .populate('author', 'name')
    .sort({ isPinned: -1, createdAt: -1 })
    .limit(3);

  // Get recent 5 notifications
  const recentNotifications = await Notification.find({ recipient: residentId })
    .sort('-createdAt')
    .limit(5);

  res.status(200).json({
    success: true,
    data: {
      stats: {
        total: totalRaised,
        open: openCount,
        inProgress: inProgressCount,
        resolved: resolvedCount,
        closed: closedCount,
      },
      notices: recentNotices,
      notifications: recentNotifications,
    },
  });
});

/**
 * @desc    Export complaints in Excel or PDF format
 * @route   GET /api/v1/analytics/export
 * @access  Private (Admin only)
 */
export const exportReports = asyncHandler(async (req, res, next) => {
  const { format = 'excel', status, priority, category, search } = req.query;

  const query = {};

  if (status) query.status = status;
  if (priority) query.priority = priority;
  if (category) query.category = category;
  if (search) query.$text = { $search: search };

  // Fetch populated complaints
  const complaints = await Complaint.find(query)
    .populate('resident', 'name flatNumber email phone')
    .populate('category', 'name')
    .populate('assignedStaff', 'name')
    .sort('-createdAt');

  if (format === 'pdf') {
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=complaints-report.pdf');
    generateComplaintsPDF(complaints, res);
  } else {
    // default excel
    await generateComplaintsExcel(complaints, res);
  }
});
