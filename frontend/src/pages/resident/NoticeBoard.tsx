import React, { useEffect, useState } from 'react';
import { useAuth } from '../../store/AuthContext';
import api from '../../services/api';
import toast from 'react-hot-toast';
import {
  Megaphone,
  Pin,
  Heart,
  MessageSquare,
  Send,
  Trash2,
  Calendar,
  Paperclip,
  PlusCircle,
  X,
  RefreshCw,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const NoticeBoard: React.FC = () => {
  const { user } = useAuth();

  const [notices, setNotices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Admin announcement compose state
  const [showCompose, setShowCompose] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [expiryDate, setExpiryDate] = useState('');
  const [attachments, setAttachments] = useState<File[]>([]);
  const [isPosting, setIsPosting] = useState(false);

  // Active comment entry state (keyed by noticeId)
  const [commentText, setCommentText] = useState<{ [key: string]: string }>({});
  const [expandedComments, setExpandedComments] = useState<{ [key: string]: boolean }>({});

  const fetchNotices = async () => {
    try {
      const params = search ? { search } : {};
      const res = await api.get('/notices', { params });
      if (res.data.success) {
        setNotices(res.data.data);
      }
    } catch (err) {
      toast.error('Failed to load notices');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotices();
  }, [search]);

  const handleLike = async (noticeId: string) => {
    try {
      const res = await api.post(`/notices/${noticeId}/like`);
      if (res.data.success) {
        setNotices((prev) =>
          prev.map((n) => {
            if (n._id === noticeId) {
              const likes = [...n.likes];
              const likedIndex = likes.indexOf(user?.id);
              if (likedIndex > -1) {
                likes.splice(likedIndex, 1);
              } else {
                likes.push(user?.id);
              }
              return { ...n, likes };
            }
            return n;
          })
        );
      }
    } catch (err) {
      toast.error('Failed to update like status');
    }
  };

  const handleAddComment = async (e: React.FormEvent, noticeId: string) => {
    e.preventDefault();
    const text = commentText[noticeId];
    if (!text || text.trim() === '') return;

    try {
      const res = await api.post(`/notices/${noticeId}/comments`, { text });
      if (res.data.success) {
        setNotices((prev) =>
          prev.map((n) => {
            if (n._id === noticeId) {
              return { ...n, comments: [...n.comments, res.data.comment] };
            }
            return n;
          })
        );
        setCommentText((prev) => ({ ...prev, [noticeId]: '' }));
        // Auto expand comments
        setExpandedComments((prev) => ({ ...prev, [noticeId]: true }));
      }
    } catch (err) {
      toast.error('Failed to add comment');
    }
  };

  const handleDeleteComment = async (noticeId: string, commentId: string) => {
    try {
      const res = await api.delete(`/notices/${noticeId}/comments/${commentId}`);
      if (res.data.success) {
        setNotices((prev) =>
          prev.map((n) => {
            if (n._id === noticeId) {
              return { ...n, comments: n.comments.filter((c: any) => c._id !== commentId) };
            }
            return n;
          })
        );
        toast.success('Comment deleted');
      }
    } catch (err) {
      toast.error('Failed to delete comment');
    }
  };

  const handleDeleteNotice = async (noticeId: string) => {
    if (!window.confirm('Are you sure you want to delete this notice?')) return;

    try {
      const res = await api.delete(`/notices/${noticeId}`);
      if (res.data.success) {
        setNotices((prev) => prev.filter((n) => n._id !== noticeId));
        toast.success('Announcement deleted');
      }
    } catch (err) {
      toast.error('Failed to delete announcement');
    }
  };

  const handleComposeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !content) {
      toast.error('Please provide a title and announcement content');
      return;
    }

    setIsPosting(true);
    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('content', content);
      formData.append('isPinned', String(isPinned));
      if (expiryDate) {
        formData.append('expiryDate', expiryDate);
      }

      attachments.forEach((file) => {
        formData.append('attachments', file);
      });

      const res = await api.post('/notices', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (res.data.success) {
        toast.success('Announcement posted successfully!');
        setTitle('');
        setContent('');
        setIsPinned(false);
        setExpiryDate('');
        setAttachments([]);
        setShowCompose(false);
        fetchNotices(); // reload board
      }
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to post announcement');
    } finally {
      setIsPosting(false);
    }
  };

  const toggleComments = (noticeId: string) => {
    setExpandedComments((prev) => ({ ...prev, [noticeId]: !prev[noticeId] }));
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <RefreshCw className="h-8 w-8 text-primary animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header board */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <Megaphone className="h-6 w-6 text-primary" />
            Notice Board
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Official announcements, clean directives, and discussion.
          </p>
        </div>

        {user?.role === 'admin' && (
          <button
            onClick={() => setShowCompose(!showCompose)}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary hover:bg-primary/95 text-white font-semibold rounded-xl text-xs shadow-lg shadow-primary/20 hover:scale-[1.01] transition-all self-start sm:self-auto"
          >
            {showCompose ? <X className="h-4 w-4" /> : <PlusCircle className="h-4 w-4" />}
            {showCompose ? 'Close Composer' : 'Post Announcement'}
          </button>
        )}
      </div>

      {/* Admin Compose Area */}
      <AnimatePresence>
        {showCompose && user?.role === 'admin' && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="p-6 glass-card rounded-2xl overflow-hidden border-primary/20 bg-primary/5"
          >
            <form onSubmit={handleComposeSubmit} className="space-y-4">
              <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm">Post New Notice</h3>
              
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider block">Notice Title</label>
                <input
                  type="text"
                  placeholder="e.g. Schedule for water tank cleaning"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white/50 text-sm focus:ring-2 focus:ring-primary focus:border-transparent outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider block">Content Message</label>
                <textarea
                  placeholder="Write the announcement details here..."
                  rows={4}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white/50 text-sm focus:ring-2 focus:ring-primary focus:border-transparent outline-none"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                {/* Expiry Date */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider block">Expiry Date (Optional)</label>
                  <input
                    type="date"
                    value={expiryDate}
                    onChange={(e) => setExpiryDate(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white/50 text-sm focus:ring-2 focus:ring-primary focus:border-transparent outline-none text-slate-700"
                  />
                </div>

                {/* File attachment */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider block">Attach PDF/Images</label>
                  <div className="relative">
                    <input
                      type="file"
                      multiple
                      onChange={(e) => {
                        if (e.target.files) {
                          setAttachments(Array.from(e.target.files));
                        }
                      }}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <button
                      type="button"
                      className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white/55 text-xs text-slate-600 font-semibold"
                    >
                      <Paperclip className="h-4 w-4" />
                      {attachments.length > 0 ? `${attachments.length} files selected` : 'Choose Files'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Pin notice */}
              <div className="flex items-center gap-2">
                <input
                  id="pin-check"
                  type="checkbox"
                  checked={isPinned}
                  onChange={(e) => setIsPinned(e.target.checked)}
                  className="rounded border-slate-350 text-primary focus:ring-primary h-4 w-4"
                />
                <label htmlFor="pin-check" className="text-xs text-slate-700 dark:text-slate-300 font-bold select-none">
                  Pin Pinned / Important (Sends automated emails)
                </label>
              </div>

              <button
                type="submit"
                disabled={isPosting}
                className="w-full py-3 bg-primary hover:bg-primary/95 text-white font-semibold rounded-xl text-xs shadow-md disabled:opacity-50"
              >
                {isPosting ? 'Posting Announcement...' : 'Broadcast Notice'}
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Notices Feed */}
      <div className="space-y-6">
        {notices.length === 0 ? (
          <div className="p-16 text-center glass-card rounded-2xl text-slate-500">
            No active announcements found.
          </div>
        ) : (
          notices.map((notice) => {
            const hasLiked = notice.likes.includes(user?.id);
            const isCommentsExpanded = !!expandedComments[notice._id];

            return (
              <motion.div
                key={notice._id}
                layout
                className={`glass-card rounded-2xl p-6 space-y-4 border ${
                  notice.isPinned ? 'border-amber-500/25 bg-amber-500/5' : 'border-slate-200/50 dark:border-slate-800/40'
                }`}
              >
                {/* Header detail */}
                <div className="flex items-center justify-between border-b pb-3">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 bg-primary/10 rounded-full flex items-center justify-center text-primary font-bold text-sm">
                      {notice.author?.name.substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800 dark:text-slate-100 text-xs flex items-center gap-2">
                        {notice.author?.name}
                        <span className="px-1.5 py-0.5 rounded bg-primary/10 text-[9px] font-bold text-primary capitalize">
                          {notice.author?.role}
                        </span>
                      </h3>
                      <span className="text-[10px] text-slate-400">
                        Posted {new Date(notice.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {notice.isPinned && (
                      <span className="px-2 py-1 bg-amber-500/10 text-amber-600 rounded-lg text-[9px] font-bold flex items-center gap-1">
                        <Pin className="h-3 w-3 fill-current" />
                        PINNED
                      </span>
                    )}
                    {user?.role === 'admin' && (
                      <button
                        onClick={() => handleDeleteNotice(notice._id)}
                        className="p-1.5 hover:bg-red-50 dark:hover:bg-red-950/20 text-red-600 rounded-lg transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Content */}
                <div className="space-y-3">
                  <h2 className="font-bold text-slate-850 dark:text-slate-150 text-sm leading-tight">
                    {notice.title}
                  </h2>
                  <p className="text-xs text-slate-650 dark:text-slate-400 leading-relaxed whitespace-pre-wrap">
                    {notice.content}
                  </p>

                  {/* Attachments */}
                  {notice.attachments?.length > 0 && (
                    <div className="pt-2 flex flex-wrap gap-2">
                      {notice.attachments.map((fileUrl: string, idx: number) => (
                        <a
                          key={idx}
                          href={fileUrl.startsWith('http') ? fileUrl : `http://localhost:5000${fileUrl}`}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 text-[10px] font-bold text-slate-650 dark:text-slate-400 hover:text-primary transition-colors flex items-center gap-1.5"
                        >
                          <Paperclip className="h-3.5 w-3.5 text-slate-450" />
                          View Attachment {idx + 1}
                        </a>
                      ))}
                    </div>
                  )}
                </div>

                {/* Action Counters (Likes, Comments) */}
                <div className="flex items-center gap-6 border-t pt-3 text-xs text-slate-500 dark:text-slate-450 font-medium">
                  <button
                    onClick={() => handleLike(notice._id)}
                    className={`flex items-center gap-1.5 transition-colors ${
                      hasLiked ? 'text-red-500' : 'hover:text-red-400'
                    }`}
                  >
                    <Heart className={`h-4.5 w-4.5 ${hasLiked ? 'fill-current' : ''}`} />
                    {notice.likes?.length || 0} Likes
                  </button>

                  <button
                    onClick={() => toggleComments(notice._id)}
                    className="flex items-center gap-1.5 hover:text-primary transition-colors"
                  >
                    <MessageSquare className="h-4.5 w-4.5" />
                    {notice.comments?.length || 0} Comments
                  </button>
                </div>

                {/* Collapsible Comments Area */}
                <AnimatePresence>
                  {isCommentsExpanded && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="border-t pt-4 space-y-4 overflow-hidden"
                    >
                      {/* Comments feed */}
                      <div className="space-y-3">
                        {notice.comments.map((comment: any) => (
                          <div key={comment._id} className="p-3 bg-slate-50/50 border dark:bg-slate-900/30 dark:border-slate-850 rounded-xl flex items-start justify-between gap-3">
                            <div>
                              <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300">
                                {comment.user?.name}
                                {comment.user?.flatNumber && (
                                  <span className="text-slate-400 font-normal ml-1">
                                    (Flat {comment.user.flatNumber})
                                  </span>
                                )}
                              </span>
                              <p className="text-xs text-slate-600 dark:text-slate-450 mt-1 leading-normal">
                                {comment.text}
                              </p>
                              <span className="text-[9px] text-slate-400 mt-1 block">
                                {new Date(comment.timestamp).toLocaleDateString()}
                              </span>
                            </div>

                            {/* Delete comments buttons */}
                            {(user?.role === 'admin' || comment.user?._id === user?.id) && (
                              <button
                                onClick={() => handleDeleteComment(notice._id, comment._id)}
                                className="text-slate-400 hover:text-red-500 p-1 rounded transition-colors"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>

                      {/* Comment Input form */}
                      <form
                        onSubmit={(e) => handleAddComment(e, notice._id)}
                        className="flex gap-2"
                      >
                        <input
                          type="text"
                          placeholder="Write a comment..."
                          value={commentText[notice._id] || ''}
                          onChange={(e) =>
                            setCommentText((prev) => ({ ...prev, [notice._id]: e.target.value }))
                          }
                          className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white/50 text-xs focus:ring-2 focus:ring-primary focus:border-transparent outline-none"
                        />
                        <button
                          type="submit"
                          className="p-2 bg-primary hover:bg-primary/95 text-white rounded-xl shadow transition-all hover:scale-105"
                        >
                          <Send className="h-4 w-4" />
                        </button>
                      </form>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default NoticeBoard;
