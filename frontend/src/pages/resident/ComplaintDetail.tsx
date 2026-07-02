import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../store/AuthContext';
import api from '../../services/api';
import toast from 'react-hot-toast';
import {
  ChevronLeft,
  Calendar,
  Clock,
  User,
  Tag,
  AlertTriangle,
  CheckCircle,
  XCircle,
  FileImage,
  Upload,
  Star,
  RefreshCw,
} from 'lucide-react';
import { motion } from 'framer-motion';

const ComplaintDetail: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [complaint, setComplaint] = useState<any>(null);
  const [timeline, setTimeline] = useState<any[]>([]);
  const [feedback, setFeedback] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // SLA counter state
  const [slaCountdown, setSlaCountdown] = useState('');
  const [isOverdue, setIsOverdue] = useState(false);

  // Star rating state for closing complaint
  const [rating, setRating] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [isClosing, setIsClosing] = useState(false);

  // Reopen state
  const [reopenRemarks, setReopenRemarks] = useState('');
  const [isReopening, setIsReopening] = useState(false);

  // Staff files upload state
  const [resolutionFiles, setResolutionFiles] = useState<File[]>([]);
  const [resPreviews, setResPreviews] = useState<string[]>([]);
  const [isResolving, setIsResolving] = useState(false);

  const fetchDetails = async () => {
    try {
      const res = await api.get(`/complaints/${id}`);
      if (res.data.success) {
        setComplaint(res.data.data);
        setTimeline(res.data.timeline);
        setFeedback(res.data.feedback);
      }
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to load details');
      navigate(-1);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetails();
  }, [id]);

  // SLA Timer logic
  useEffect(() => {
    if (!complaint || !complaint.slaExpiry || ['resolved', 'closed'].includes(complaint.status)) {
      return;
    }

    const updateTimer = () => {
      const expiry = new Date(complaint.slaExpiry).getTime();
      const diff = expiry - Date.now();

      if (diff <= 0) {
        setIsOverdue(true);
        setSlaCountdown('SLA Breached (Overdue)');
      } else {
        setIsOverdue(false);
        const hours = Math.floor(diff / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        setSlaCountdown(`${hours}h ${minutes}m remaining`);
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 60000);
    return () => clearInterval(interval);
  }, [complaint]);

  const handleStartWork = async () => {
    try {
      await api.put(`/complaints/${id}/status`, {
        status: 'in_progress',
        remarks: 'Technician started working on site.',
      });
      toast.success('Work started!');
      fetchDetails();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to update');
    }
  };

  const handleWaitingResident = async () => {
    try {
      await api.put(`/complaints/${id}/status`, {
        status: 'waiting_for_resident',
        remarks: 'Technician requested resident confirmation or access.',
      });
      toast.success('Status updated!');
      fetchDetails();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to update');
    }
  };

  const handleResFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files);
      setResolutionFiles(filesArray);
      setResPreviews(filesArray.map(f => URL.createObjectURL(f)));
    }
  };

  const handleMarkResolved = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsResolving(true);
    try {
      const formData = new FormData();
      formData.append('status', 'resolved');
      formData.append('remarks', 'Technician completed service tasks.');
      
      resolutionFiles.forEach((file) => {
        formData.append('resolutionImages', file);
      });

      await api.put(`/complaints/${id}/status`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      toast.success('Complaint resolved!');
      setResolutionFiles([]);
      setResPreviews([]);
      fetchDetails();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to resolve');
    } finally {
      setIsResolving(false);
    }
  };

  const handleClose = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsClosing(true);
    try {
      await api.put(`/complaints/${id}/status`, {
        status: 'closed',
        remarks: 'Resident verified and closed the ticket.',
        rating,
        feedbackComments: feedbackComment,
      });
      toast.success('Complaint closed. Thank you for feedback!');
      fetchDetails();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to close');
    } finally {
      setIsClosing(false);
    }
  };

  const handleReopen = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reopenRemarks) {
      toast.error('Reopen explanation remarks is required');
      return;
    }

    setIsReopening(true);
    try {
      await api.put(`/complaints/${id}/status`, {
        status: 'reopened',
        remarks: `Resident rejected resolution: ${reopenRemarks}`,
      });
      toast.success('Complaint reopened');
      setReopenRemarks('');
      fetchDetails();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to reopen');
    } finally {
      setIsReopening(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 text-primary animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Back button header */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate(-1)}
          className="p-2 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-xl text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <div>
          <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100">
            Complaint Details
          </h1>
          <span className="text-[10px] text-slate-400 font-semibold tracking-wide">
            ID: #{complaint?._id}
          </span>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-8">
        {/* Left Side: General Info, Photos, and action panels */}
        <div className="md:col-span-2 space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-6 glass-card rounded-2xl space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
              <h2 className="text-lg font-bold text-slate-800 dark:text-slate-150">{complaint?.title}</h2>
              <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                complaint?.status === 'resolved' ? 'bg-green-500/10 text-green-500' : 'bg-slate-500/10 text-slate-500'
              }`}>
                {complaint?.status.replace('_', ' ')}
              </span>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed whitespace-pre-wrap">
              {complaint?.description}
            </p>

            <div className="grid sm:grid-cols-2 gap-3 pt-3 text-xs text-slate-500 dark:text-slate-400 font-medium">
              <div className="flex items-center gap-2">
                <Tag className="h-4 w-4 text-slate-400" />
                Category: <strong>{complaint?.category?.name}</strong>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-slate-400" />
                Raised on: <strong>{new Date(complaint?.createdAt).toLocaleDateString()}</strong>
              </div>
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-slate-400" />
                Flat No: <strong>{complaint?.resident?.flatNumber || 'N/A'}</strong> ({complaint?.resident?.name})
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-slate-400" />
                Priority: <strong className="capitalize">{complaint?.priority}</strong>
              </div>
            </div>

            {/* SLA countdown info */}
            {!['resolved', 'closed'].includes(complaint?.status) && complaint?.slaExpiry && (
              <div className={`p-3 rounded-xl flex items-center gap-2.5 text-xs font-semibold ${
                isOverdue ? 'bg-red-500/10 text-red-500' : 'bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300'
              }`}>
                <AlertTriangle className="h-4 w-4" />
                Resolution SLA: {slaCountdown}
              </div>
            )}
          </motion.div>

          {/* QR Code tracking card */}
          {complaint?.qrCodeUrl && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-6 glass-card rounded-2xl flex flex-col sm:flex-row items-center gap-6"
            >
              <img src={complaint.qrCodeUrl} alt="tracking qr code" className="h-28 w-28 object-contain bg-white p-1 rounded-lg border" />
              <div className="space-y-1.5 text-center sm:text-left">
                <h4 className="font-bold text-slate-800 dark:text-slate-200 text-sm">QR Code Tracker</h4>
                <p className="text-xs text-slate-500 dark:text-slate-450 leading-relaxed max-w-sm">
                  Technicians or auditors can scan this QR code to view real-time status updates directly on their mobile device.
                </p>
              </div>
            </motion.div>
          )}

          {/* Resident complaint attachments */}
          {complaint?.images?.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-6 glass-card rounded-2xl space-y-4"
            >
              <h3 className="font-bold text-slate-800 dark:text-slate-250 text-sm border-b pb-3">Resident Attachments</h3>
              <div className="grid grid-cols-3 gap-4">
                {complaint.images.map((url: string, index: number) => (
                  <a
                    key={index}
                    href={url.startsWith('http') ? url : `http://localhost:5000${url}`}
                    target="_blank"
                    rel="noreferrer"
                    className="aspect-square rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 hover:scale-[1.01] transition-transform"
                  >
                    <img src={url.startsWith('http') ? url : `http://localhost:5000${url}`} alt="complaint attach" className="w-full h-full object-cover" />
                  </a>
                ))}
              </div>
            </motion.div>
          )}

          {/* Resolution attachments */}
          {complaint?.resolutionImages?.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-6 glass-card rounded-2xl space-y-4"
            >
              <h3 className="font-bold text-slate-800 dark:text-slate-250 text-sm border-b pb-3">Resolution Attachments</h3>
              <div className="grid grid-cols-3 gap-4">
                {complaint.resolutionImages.map((url: string, index: number) => (
                  <a
                    key={index}
                    href={url.startsWith('http') ? url : `http://localhost:5000${url}`}
                    target="_blank"
                    rel="noreferrer"
                    className="aspect-square rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 hover:scale-[1.01] transition-transform"
                  >
                    <img src={url.startsWith('http') ? url : `http://localhost:5000${url}`} alt="resolution attach" className="w-full h-full object-cover" />
                  </a>
                ))}
              </div>
            </motion.div>
          )}

          {/* ACTION PANELS BASED ON ROLE AND TICKET STATUS */}

          {/* 1. Staff Action panel */}
          {user?.role === 'staff' && complaint?.assignedStaff?._id === user?.id && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-6 glass-card rounded-2xl space-y-5 border-indigo-500/20 bg-indigo-500/5"
            >
              <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm">Task Control Panel</h3>
              
              {complaint.status === 'assigned' && (
                <div className="flex gap-4">
                  <button
                    onClick={handleStartWork}
                    className="flex-1 py-3 bg-indigo-650 hover:bg-indigo-700 text-white font-semibold rounded-xl text-xs transition-colors shadow-md"
                  >
                    Mark Work Started
                  </button>
                  <button
                    onClick={handleWaitingResident}
                    className="flex-1 py-3 border border-slate-300 text-slate-600 dark:text-slate-450 hover:bg-slate-100/50 rounded-xl text-xs font-semibold"
                  >
                    Awaiting Access
                  </button>
                </div>
              )}

              {['in_progress', 'waiting_for_resident'].includes(complaint.status) && (
                <form onSubmit={handleMarkResolved} className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                      Upload Resolution Photos (Max 3)
                    </label>
                    <div className="border border-dashed border-indigo-200 dark:border-indigo-900 rounded-xl p-4 text-center cursor-pointer relative bg-white/20">
                      <input
                        type="file"
                        multiple
                        accept="image/*"
                        onChange={handleResFileChange}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                      <div className="flex flex-col items-center gap-1.5">
                        <Upload className="h-6 w-6 text-indigo-400" />
                        <span className="text-xs font-bold text-indigo-700 dark:text-indigo-400">Add resolve pictures</span>
                      </div>
                    </div>

                    {resPreviews.length > 0 && (
                      <div className="grid grid-cols-4 gap-2 pt-2">
                        {resPreviews.map((p, idx) => (
                          <div key={idx} className="aspect-square rounded-lg overflow-hidden border">
                            <img src={p} alt="res preview" className="w-full h-full object-cover" />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isResolving}
                    className="w-full py-3 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-xl text-xs shadow-md transition-all disabled:opacity-50"
                  >
                    {isResolving ? 'Submitting Resolution...' : 'Mark Task Completed'}
                  </button>
                </form>
              )}

              {['resolved', 'closed'].includes(complaint.status) && (
                <p className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold flex items-center gap-1.5">
                  <CheckCircle className="h-4 w-4" /> This task has been marked as resolved.
                </p>
              )}
            </motion.div>
          )}

          {/* 2. Resident Feedback / Close panel */}
          {user?.role === 'resident' && complaint?.status === 'resolved' && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-6 glass-card rounded-2xl grid md:grid-cols-2 gap-8 border-green-500/25 bg-green-500/5"
            >
              {/* Close Complaint form */}
              <form onSubmit={handleClose} className="space-y-4">
                <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm">Verify and Close Ticket</h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-normal">
                  Are you satisfied with the technician's resolution? Rate the service to close the ticket.
                </p>
                
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider block">Service Rating</label>
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        type="button"
                        key={star}
                        onClick={() => setRating(star)}
                        className="text-amber-400 hover:scale-110 transition-transform"
                      >
                        <Star className={`h-6 w-6 ${rating >= star ? 'fill-current' : ''}`} />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider block">Comments (Optional)</label>
                  <textarea
                    value={feedbackComment}
                    onChange={(e) => setFeedbackComment(e.target.value)}
                    placeholder="Provide comments about service quality..."
                    rows={3}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white/50 text-xs focus:ring-2 focus:ring-primary focus:border-transparent outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isClosing}
                  className="w-full py-2.5 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-xl text-xs shadow-md disabled:opacity-50"
                >
                  Accept & Close Complaint
                </button>
              </form>

              {/* Reopen Complaint Form */}
              <form onSubmit={handleReopen} className="space-y-4 border-t md:border-t-0 md:border-l md:pl-8 pt-4 md:pt-0">
                <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm">Reopen Complaint</h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-normal">
                  If the work was not completed properly, reopen the ticket and explain the deficiencies.
                </p>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider block">Reason for Reopening</label>
                  <textarea
                    value={reopenRemarks}
                    onChange={(e) => setReopenRemarks(e.target.value)}
                    placeholder="Describe what is still broken..."
                    rows={4}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white/50 text-xs focus:ring-2 focus:ring-primary focus:border-transparent outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isReopening}
                  className="w-full py-2.5 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-xl text-xs shadow-md disabled:opacity-50"
                >
                  Reject & Reopen Ticket
                </button>
              </form>
            </motion.div>
          )}

          {/* Feedback details if already closed */}
          {feedback && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-6 glass-card rounded-2xl space-y-4 border-green-500/20 bg-green-500/5"
            >
              <h3 className="font-bold text-slate-800 dark:text-slate-150 text-sm border-b pb-3 flex items-center gap-1.5">
                <CheckCircle className="h-5 w-5 text-green-500" /> Resident Closure Feedback
              </h3>
              <div className="space-y-3 text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-slate-505 uppercase">Service Rating:</span>
                  <div className="flex text-amber-450">
                    {[1, 2, 3, 4, 5].map(s => (
                      <Star key={s} className={`h-4 w-4 ${feedback.rating >= s ? 'fill-current text-amber-400' : 'text-slate-300'}`} />
                    ))}
                  </div>
                </div>
                {feedback.comments && (
                  <div>
                    <span className="font-bold text-slate-505 uppercase">Remarks:</span>
                    <p className="text-slate-700 dark:text-slate-300 mt-1 leading-normal italic">
                      "{feedback.comments}"
                    </p>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </div>

        {/* Right Side: Timeline Steps Visualizer */}
        <div className="space-y-6">
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="p-6 glass-card rounded-2xl space-y-5"
          >
            <h3 className="font-bold text-slate-850 dark:text-slate-200 text-sm border-b pb-3">
              Complaint History Timeline
            </h3>

            <div className="relative border-l-2 border-slate-100 dark:border-slate-850 pl-6 ml-2 space-y-6 text-xs">
              {timeline.map((step, idx) => (
                <div key={step._id} className="relative">
                  {/* Stepper Dot */}
                  <span className="absolute -left-[31px] top-0.5 h-4 w-4 rounded-full border-2 border-white dark:border-slate-900 bg-primary flex items-center justify-center shadow-sm">
                    <span className="h-1.5 w-1.5 rounded-full bg-white" />
                  </span>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-800 dark:text-slate-200 capitalize">
                        {step.newStatus.replace('_', ' ')}
                      </span>
                      <span className="text-[10px] text-slate-400 font-medium shrink-0">
                        {new Date(step.timestamp).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-slate-500 dark:text-slate-400 text-[11px]">
                      By {step.updatedBy?.name || 'System'} ({step.updatedBy?.role || 'system'})
                    </p>
                    {step.remarks && (
                      <p className="p-2 bg-slate-100/50 dark:bg-slate-900/50 rounded-lg text-slate-650 dark:text-slate-400 mt-1 leading-normal">
                        {step.remarks}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default ComplaintDetail;
// Missing Loader2 loader placeholder resolver
const Loader2: React.FC<{ className?: string }> = ({ className }) => (
  <RefreshCw className={`animate-spin ${className}`} />
);
