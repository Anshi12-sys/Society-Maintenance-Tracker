import mongoose from 'mongoose';

const complaintSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Please provide a complaint title'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Please provide a detailed description'],
      trim: true,
    },
    resident: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
      index: true,
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'medium',
      index: true,
    },
    status: {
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
      default: 'open',
      index: true,
    },
    assignedStaff: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User', // References the User account with role 'staff'
      index: true,
    },
    images: {
      type: [String],
      default: [],
    },
    resolutionImages: {
      type: [String],
      default: [],
    },
    internalNotes: {
      type: String,
      trim: true,
    },
    slaExpiry: {
      type: Date,
    },
    escalated: {
      type: Boolean,
      default: false,
      index: true,
    },
    qrCodeUrl: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

// Create compound text indexes for title & description searches
complaintSchema.index({ title: 'text', description: 'text' });

const Complaint = mongoose.model('Complaint', complaintSchema);
export default Complaint;
