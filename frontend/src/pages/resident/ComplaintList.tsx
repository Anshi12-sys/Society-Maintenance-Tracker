import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import {
  Search,
  SlidersHorizontal,
  ChevronRight,
  Calendar,
  Tag,
  AlertCircle,
  Eye,
} from 'lucide-react';
import { motion } from 'framer-motion';

const ResidentComplaintList: React.FC = () => {
  const [complaints, setComplaints] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');

  const fetchComplaints = async () => {
    setLoading(true);
    try {
      const params: any = {};
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      if (priorityFilter) params.priority = priorityFilter;

      const res = await api.get('/complaints', { params });
      if (res.data.success) {
        setComplaints(res.data.data);
      }
    } catch (err) {
      // Ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComplaints();
  }, [statusFilter, priorityFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchComplaints();
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'open':
        return 'bg-blue-500/10 text-blue-500';
      case 'assigned':
        return 'bg-amber-500/10 text-amber-500';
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
        return 'bg-slate-100 text-slate-600';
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
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">My Complaints</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Track and manage your submitted maintenance tickets.
          </p>
        </div>
        <Link
          to="/resident/complaints/new"
          className="px-5 py-2.5 bg-primary hover:bg-primary/95 text-white font-semibold rounded-xl text-xs shadow-lg shadow-primary/20 hover:scale-[1.01] transition-all self-start sm:self-auto"
        >
          File New Complaint
        </Link>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between p-4 glass-card rounded-2xl">
        <form onSubmit={handleSearchSubmit} className="relative w-full md:max-w-xs">
          <input
            type="text"
            placeholder="Search complaints..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-white/50 dark:bg-slate-900/50 dark:border-slate-800 text-xs focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
          />
          <button type="submit" className="absolute left-3 top-2.5 text-slate-400">
            <Search className="h-4 w-4" />
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="flex items-center gap-2 text-xs text-slate-500 font-semibold shrink-0">
            <SlidersHorizontal className="h-4 w-4 text-slate-400" />
            Filters:
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white/50 dark:bg-slate-900/50 dark:border-slate-800 text-xs outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
          >
            <option value="">All Statuses</option>
            <option value="open">Open</option>
            <option value="assigned">Assigned</option>
            <option value="in_progress">In Progress</option>
            <option value="waiting_for_resident">Waiting for Resident</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
            <option value="reopened">Reopened</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white/50 dark:bg-slate-900/50 dark:border-slate-800 text-xs outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
          >
            <option value="">All Priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </select>
        </div>
      </div>

      {/* Complaints Grid */}
      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-48 bg-slate-200 dark:bg-slate-800 rounded-2xl"></div>
          ))}
        </div>
      ) : complaints.length === 0 ? (
        <div className="p-16 text-center glass-card rounded-2xl space-y-4">
          <AlertCircle className="h-10 w-10 text-slate-350 dark:text-slate-700 mx-auto animate-bounce" />
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">No Complaints Found</span>
          <p className="text-[10px] text-slate-450 dark:text-slate-500 max-w-sm mx-auto leading-normal">
            We couldn't find any complaints matching your filters. You can raise a new ticket by clicking the button above.
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {complaints.map((comp) => (
            <motion.div
              key={comp._id}
              layout
              className="glass-card rounded-2xl p-6 flex flex-col justify-between hover:shadow-xl hover:scale-[1.01] transition-all relative overflow-hidden group border border-slate-200/50 dark:border-slate-800/40"
            >
              {/* Priority Ribbon indicator */}
              <div className={`absolute top-0 left-0 w-1.5 h-full ${getPriorityColor(comp.priority)}`} />

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold capitalize ${getStatusBadgeClass(comp.status)}`}>
                    {comp.status.replace('_', ' ')}
                  </span>
                  <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                    #{comp._id.substring(18)}
                  </span>
                </div>

                <div>
                  <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm leading-tight line-clamp-1">
                    {comp.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 line-clamp-2 leading-relaxed">
                    {comp.description}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t text-[10px] text-slate-450 dark:text-slate-500 font-medium">
                  <div className="flex items-center gap-1.5 truncate">
                    <Tag className="h-3.5 w-3.5 text-slate-400" />
                    {comp.category?.name || 'General'}
                  </div>
                  <div className="flex items-center gap-1.5 justify-end">
                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                    {new Date(comp.createdAt).toLocaleDateString()}
                  </div>
                </div>
              </div>

              <div className="pt-4 flex items-center justify-between">
                <span className="text-[10px] text-slate-400">
                  Priority: <strong className="capitalize text-slate-700 dark:text-slate-350">{comp.priority}</strong>
                </span>
                <Link
                  to={`/resident/complaints/${comp._id}`}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline"
                >
                  Track details
                  <ChevronRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                </Link>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ResidentComplaintList;
