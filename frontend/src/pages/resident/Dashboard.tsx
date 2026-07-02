import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import {
  FilePlus,
  ClipboardList,
  CheckCircle,
  Clock,
  ChevronRight,
  Megaphone,
  AlertCircle,
  ShieldCheck,
} from 'lucide-react';
import { motion } from 'framer-motion';

const ResidentDashboard: React.FC = () => {
  const [stats, setStats] = useState<any>(null);
  const [notices, setNotices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const res = await api.get('/analytics/resident-dashboard');
        if (res.data.success) {
          setStats(res.data.data.stats);
          setNotices(res.data.data.notices);
        }
      } catch (err) {
        // Ignore
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <div className="space-y-8 animate-pulse">
        <div className="h-8 w-48 bg-slate-200 dark:bg-slate-800 rounded-lg"></div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-slate-200 dark:bg-slate-800 rounded-2xl"></div>
          ))}
        </div>
        <div className="grid md:grid-cols-3 gap-8">
          <div className="md:col-span-2 h-64 bg-slate-200 dark:bg-slate-800 rounded-2xl"></div>
          <div className="h-64 bg-slate-200 dark:bg-slate-800 rounded-2xl"></div>
        </div>
      </div>
    );
  }

  const statCards = [
    {
      title: 'Total Complaints',
      value: stats?.total || 0,
      icon: ClipboardList,
      color: 'bg-blue-500/10 text-blue-500',
    },
    {
      title: 'Open / Pending',
      value: stats?.open || 0,
      icon: AlertCircle,
      color: 'bg-amber-500/10 text-amber-500',
    },
    {
      title: 'In Progress',
      value: stats?.inProgress || 0,
      icon: Clock,
      color: 'bg-indigo-500/10 text-indigo-500',
    },
    {
      title: 'Resolved Tickets',
      value: stats?.resolved || 0,
      icon: CheckCircle,
      color: 'bg-green-500/10 text-green-500',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Resident Dashboard</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Track maintenance tasks and view announcement logs.
          </p>
        </div>
        <Link
          to="/resident/complaints/new"
          className="inline-flex items-center gap-2 px-5 py-3 bg-primary hover:bg-primary/95 text-white font-semibold rounded-xl text-xs shadow-lg shadow-primary/20 hover:scale-[1.01] transition-all self-start sm:self-auto"
        >
          <FilePlus className="h-4 w-4" />
          Raise New Complaint
        </Link>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.title}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className="p-6 glass-card rounded-2xl flex items-center justify-between"
            >
              <div className="space-y-1">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{card.title}</span>
                <p className="text-2xl font-extrabold text-slate-800 dark:text-slate-100">{card.value}</p>
              </div>
              <div className={`p-3.5 rounded-xl ${card.color}`}>
                <Icon className="h-6 w-6" />
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Main Dashboard Split */}
      <div className="grid md:grid-cols-3 gap-8">
        {/* Notice Board Summary */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="md:col-span-2 p-6 glass-card rounded-2xl space-y-6"
        >
          <div className="flex items-center justify-between border-b pb-4">
            <h2 className="font-bold text-slate-800 dark:text-slate-200 text-sm flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-primary" />
              Latest Notices & Updates
            </h2>
            <Link
              to="/resident/notices"
              className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
            >
              View Board
              <ChevronRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="space-y-4">
            {notices.length === 0 ? (
              <div className="p-12 text-center text-xs text-slate-500 dark:text-slate-400">
                No active announcements on the notice board.
              </div>
            ) : (
              notices.map((notice) => (
                <div
                  key={notice._id}
                  className={`p-5 rounded-2xl border ${
                    notice.isPinned
                      ? 'bg-amber-500/5 border-amber-500/20'
                      : 'bg-slate-50/50 border-slate-200/50 dark:bg-slate-900/30 dark:border-slate-850'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                        {notice.isPinned && <span className="text-amber-500">📌</span>}
                        {notice.title}
                      </h3>
                      <p className="text-xs text-slate-650 dark:text-slate-400 mt-2 leading-relaxed whitespace-pre-wrap">
                        {notice.content}
                      </p>
                    </div>
                    <span className="text-[10px] text-slate-400 shrink-0 font-medium">
                      {new Date(notice.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </motion.div>

        {/* Quick Actions / Info */}
        <div className="space-y-8">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-6 glass-card rounded-2xl space-y-4"
          >
            <h2 className="font-bold text-slate-800 dark:text-slate-200 text-sm">Society Information</h2>
            <div className="space-y-3">
              <div className="p-3 bg-slate-50 dark:bg-slate-900/40 rounded-xl flex items-center gap-3">
                <ShieldCheck className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-[10px] font-bold text-slate-500 uppercase">Managing Body</p>
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-350">Society Management Board</p>
                </div>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-900/40 rounded-xl">
                <p className="text-[10px] font-bold text-slate-500 uppercase">Emergency Helpdesk</p>
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-350 mt-1">+1 (555) 123-4567</p>
                <span className="text-[9px] text-slate-400">Available 24/7 for security or utility emergencies.</span>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-6 glass-card rounded-2xl space-y-4"
          >
            <h2 className="font-bold text-slate-800 dark:text-slate-200 text-sm">Complaint Timeline Guide</h2>
            <div className="space-y-3.5 text-xs text-slate-650 dark:text-slate-400 leading-normal">
              <div className="flex gap-2.5">
                <span className="h-5 w-5 shrink-0 rounded-full bg-blue-500 text-white font-bold text-[10px] flex items-center justify-center">1</span>
                <span>File complaint with pictures. AI auto-assigns categories.</span>
              </div>
              <div className="flex gap-2.5">
                <span className="h-5 w-5 shrink-0 rounded-full bg-blue-500 text-white font-bold text-[10px] flex items-center justify-center">2</span>
                <span>Admin schedules priority & assigns specialist technician.</span>
              </div>
              <div className="flex gap-2.5">
                <span className="h-5 w-5 shrink-0 rounded-full bg-blue-500 text-white font-bold text-[10px] flex items-center justify-center">3</span>
                <span>Work begins. Resident accepts resolution details or reopens.</span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default ResidentDashboard;
