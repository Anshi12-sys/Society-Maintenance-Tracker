import cron from 'node-cron';
import Complaint from '../models/Complaint.js';
import ComplaintHistory from '../models/ComplaintHistory.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import { sendRealTimeNotification } from '../services/socketService.js';
import logger from '../utils/logger.js';

// Setup SLA Check & Auto Escalation Cron Job
export const startSlaCron = () => {
  // Run every night at midnight (0 0 * * *)
  // For development testing, we can run every hour (0 * * * *)
  const cronSchedule = process.env.NODE_ENV === 'development' ? '0 * * * *' : '0 0 * * *';
  
  cron.schedule(cronSchedule, async () => {
    logger.info('Running SLA Expiry & Auto-Escalation Checks...');

    try {
      const now = new Date();
      
      // Find complaints that are overdue, not resolved/closed, and not already escalated
      const overdueComplaints = await Complaint.find({
        status: { $in: ['open', 'assigned', 'in_progress', 'reopened'] },
        slaExpiry: { $lt: now },
        escalated: false,
      });

      if (overdueComplaints.length === 0) {
        logger.info('No overdue complaints found.');
        return;
      }

      logger.info(`Found ${overdueComplaints.length} overdue complaints. Escalating...`);

      // Find all admins to notify them
      const admins = await User.find({ role: 'admin' });

      for (const complaint of overdueComplaints) {
        const oldPriority = complaint.priority;
        
        // Update complaint
        complaint.priority = 'urgent';
        complaint.escalated = true;
        await complaint.save();

        // Create History Log
        await ComplaintHistory.create({
          complaint: complaint._id,
          previousStatus: complaint.status,
          newStatus: complaint.status, // Status remains the same, only priority/escalation changed
          updatedBy: admins[0] ? admins[0]._id : null, // System-triggered, attribute to primary admin
          remarks: `SLA Expired. System automatically escalated priority from ${oldPriority} to urgent.`,
          ipAddress: '127.0.0.1',
        });

        // Notify admins in-app and real-time
        for (const admin of admins) {
          const notification = await Notification.create({
            recipient: admin._id,
            title: 'SLA Escalation Alert',
            message: `Complaint #${complaint._id.toString().substring(18)}: "${complaint.title}" is overdue and has been escalated to Urgent.`,
            type: 'system',
            link: `/admin/complaints?id=${complaint._id}`,
          });

          sendRealTimeNotification(admin._id, {
            id: notification._id,
            title: notification.title,
            message: notification.message,
            type: notification.type,
            link: notification.link,
            createdAt: notification.createdAt,
          });
        }
      }

      logger.info('Auto-escalation run completed successfully.');
    } catch (error) {
      logger.error(`Error in SLA cron job: ${error.message}`);
    }
  });
  
  logger.info('SLA Check Cron Job Scheduled.');
};
