import mongoose from 'mongoose';

const complaintHistorySchema = new mongoose.Schema({
  complaint: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Complaint',
    required: true,
    index: true,
  },
  previousStatus: {
    type: String,
    enum: [
      'open',
      'assigned',
      'in_progress',
      'waiting_for_resident',
      'resolved',
      'closed',
      'reopened',
      'created', // For initial state creation
    ],
    required: true,
  },
  newStatus: {
    type: String,
    enum: [
      'open',
      'assigned',
      'in_progress',
      'waiting_for_resident',
      'resolved',
      'closed',
      'reopened',
    ],
    required: true,
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  remarks: {
    type: String,
    trim: true,
  },
  ipAddress: {
    type: String,
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
});

const ComplaintHistory = mongoose.model('ComplaintHistory', complaintHistorySchema);
export default ComplaintHistory;
