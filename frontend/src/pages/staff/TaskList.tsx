import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import {
  SlidersHorizontal,
  ChevronRight,
  Calendar,
  AlertCircle,
  Tag,
  Clock,
  Home,
  User,
} from 'lucide-react';
import { motion } from 'framer-motion';

const StaffTaskList: React.FC = () => {
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const params: any = {};
      if (statusFilter) params.status = statusFilter;

      const res = await api.get('/complaints', { params });
      if (res.data.success) {
        setTasks(res.data.data);
      }
    } catch (err) {
      // Ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, [statusFilter]);

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'assigned':
        return 'bg-blue-500/10 text-blue-500';
      case 'in_progress':
        return 'bg-indigo-500/10 text-indigo-500';
      case 'waiting_for_resident':
        return 'bg-purple-500/10 text-purple-500';
      case 'resolved':
        return 'bg-green-500/10 text-green-500';
      case 'closed':
        return 'bg-slate-500/10 text-slate-500';
      case 'reopened':
        return 'bg-red-500/10 text-red-500';
      default:
        return 'bg-slate-100 text-slate-650';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent':
        return 'bg-red-500';
      case 'high':
        return 'bg-orange-500';
      case 'medium':
        return 'bg-amber-500';
      default:
        return 'bg-blue-500';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">My Assignments</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Review details, record before/after logs, and mark status completed.
        </p>
      </div>

      {/* Filter panel */}
      <div className="flex items-center justify-between p-4 glass-card rounded-2xl">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <SlidersHorizontal className="h-4.5 w-4.5 text-slate-400 shrink-0" />
          <span className="text-xs font-semibold text-slate-505 shrink-0">Filter Status:</span>
          
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white/50 dark:bg-slate-900/50 dark:border-slate-800 text-xs outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
          >
            <option value="">All Tasks</option>
            <option value="assigned">Assigned</option>
            <option value="in_progress">In Progress</option>
            <option value="waiting_for_resident">Waiting for Resident</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
            <option value="reopened">Reopened</option>
          </select>
        </div>
      </div>

      {/* List cards */}
      {loading ? (
        <div className="space-y-4 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 bg-slate-200 dark:bg-slate-800 rounded-2xl"></div>
          ))}
        </div>
      ) : tasks.length === 0 ? (
        <div className="p-16 text-center glass-card rounded-2xl">
          <AlertCircle className="h-8 w-8 text-slate-400 mx-auto mb-2 animate-bounce" />
          <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">No Tasks Found</span>
          <p className="text-[10px] text-slate-400 mt-1">You do not have any active tasks matching the filter.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {tasks.map((task) => (
            <motion.div
              key={task._id}
              layout
              className="glass-card rounded-2xl p-5 flex flex-col md:flex-row justify-between md:items-center gap-4 relative overflow-hidden group border border-slate-200/50 dark:border-slate-800/40"
            >
              {/* Priority Ribbon */}
              <div className={`absolute top-0 left-0 w-1.5 h-full ${getPriorityColor(task.priority)}`} />

              <div className="space-y-2.5 max-w-xl">
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${getStatusBadgeClass(task.status)}`}>
                    {task.status.replace('_', ' ')}
                  </span>
                  <span className="text-[9px] text-slate-400">#{task._id.substring(18)}</span>
                </div>

                <h3 className="font-bold text-slate-850 dark:text-slate-100 text-sm leading-tight">
                  {task.title}
                </h3>

                <div className="flex flex-wrap items-center gap-4 text-[10px] text-slate-450 dark:text-slate-500 font-medium">
                  <div className="flex items-center gap-1">
                    <Home className="h-3.5 w-3.5 text-slate-400" />
                    Flat: <strong>{task.resident?.flatNumber || 'N/A'}</strong>
                  </div>
                  <div className="flex items-center gap-1">
                    <User className="h-3.5 w-3.5 text-slate-400" />
                    Resident: <strong>{task.resident?.name}</strong>
                  </div>
                  <div className="flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                    Scheduled: {new Date(task.createdAt).toLocaleDateString()}
                  </div>
                </div>
              </div>

              {/* Action track */}
              <div className="flex items-center justify-between md:justify-end gap-6 pt-3 md:pt-0 border-t md:border-t-0 border-slate-100">
                <div className="text-[10px] text-slate-400">
                  Priority: <strong className="capitalize text-slate-700 dark:text-slate-350">{task.priority}</strong>
                </div>
                <Link
                  to={`/staff/tasks/${task._id}`}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-850 text-slate-700 dark:text-slate-300 font-bold rounded-xl text-xs flex items-center gap-1 group transition-colors"
                >
                  Manage Task
                  <ChevronRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
                </Link>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};

export default StaffTaskList;
