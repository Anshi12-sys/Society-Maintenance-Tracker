import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import toast from 'react-hot-toast';
import {
  ClipboardList,
  CheckCircle,
  Clock,
  Star,
  UserCheck,
  AlertTriangle,
  Play,
  Check,
} from 'lucide-react';
import { motion } from 'framer-motion';

const StaffDashboard: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [availability, setAvailability] = useState(true);
  const [isToggling, setIsToggling] = useState(false);

  const fetchDashboard = async () => {
    try {
      const res = await api.get('/staff/dashboard-stats');
      if (res.data.success) {
        setData(res.data.data);
        setAvailability(res.data.data.profile.availability ?? true);
      }
    } catch (err) {
      toast.error('Failed to load task dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const handleToggleAvailability = async () => {
    setIsToggling(true);
    try {
      const targetVal = !availability;
      const res = await api.put('/staff/availability', { availability: targetVal });
      if (res.data.success) {
        setAvailability(targetVal);
        toast.success(`Status set to ${targetVal ? 'Available' : 'Unavailable'}`);
      }
    } catch (err) {
      toast.error('Failed to toggle availability status');
    } finally {
      setIsToggling(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-8 animate-pulse">
        <div className="h-8 w-48 bg-slate-200 dark:bg-slate-800 rounded-lg"></div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-slate-200 dark:bg-slate-800 rounded-2xl"></div>
          ))}
        </div>
      </div>
    );
  }

  const profile = data?.profile || {};
  const stats = data?.stats || {};

  const statCards = [
    { title: 'Assigned Jobs', value: stats.assigned || 0, icon: ClipboardList, color: 'bg-blue-500/10 text-blue-500' },
    { title: 'In Progress', value: stats.inProgress || 0, icon: Clock, color: 'bg-indigo-500/10 text-indigo-500' },
    { title: 'Awaiting Access', value: stats.waitingForResident || 0, icon: AlertTriangle, color: 'bg-amber-500/10 text-amber-500' },
    { title: 'Completed Tasks', value: stats.resolved + stats.closed || 0, icon: CheckCircle, color: 'bg-green-500/10 text-green-500' },
  ];

  return (
    <div className="space-y-8">
      {/* Header Banner with Switcher */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Tasks Dashboard</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Manage your daily tasks, start maintenance on site, and view completed jobs.
          </p>
        </div>

        {/* Availability Switch */}
        <div className="flex items-center gap-3 p-3 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-2xl">
          <span className="text-xs font-bold text-slate-650 dark:text-slate-300">Duty Availability:</span>
          <button
            onClick={handleToggleAvailability}
            disabled={isToggling}
            className={`w-12 h-6 flex items-center rounded-full p-0.5 transition-colors duration-300 focus:outline-none ${
              availability ? 'bg-green-500' : 'bg-slate-350 dark:bg-slate-805'
            }`}
          >
            <motion.div
              layout
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              className="bg-white w-5 h-5 rounded-full shadow-md"
              style={{ x: availability ? 24 : 0 }}
            />
          </button>
          <span className={`text-xs font-semibold ${availability ? 'text-green-600' : 'text-slate-500'}`}>
            {availability ? 'Active' : 'Offline'}
          </span>
        </div>
      </div>

      {/* Profile Overview */}
      <div className="grid md:grid-cols-3 gap-6">
        {/* Specialty Details Card */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          className="p-6 glass-card rounded-2xl flex items-center justify-between"
        >
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-500 uppercase">Specialty Role</span>
            <p className="text-lg font-bold text-slate-850 dark:text-slate-200">{profile.specialty} Technician</p>
          </div>
          <div className="p-3 bg-primary/10 text-primary rounded-xl">
            <UserCheck className="h-6 w-6" />
          </div>
        </motion.div>

        {/* Completed Task count Card */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          transition={{ delay: 0.05 }}
          className="p-6 glass-card rounded-2xl flex items-center justify-between"
        >
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-500 uppercase">Completed Workorders</span>
            <p className="text-lg font-bold text-slate-850 dark:text-slate-200">{profile.completedTasks} Tasks</p>
          </div>
          <div className="p-3 bg-green-500/10 text-green-500 rounded-xl">
            <CheckCircle className="h-6 w-6" />
          </div>
        </motion.div>

        {/* Rating Score Card */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          transition={{ delay: 0.1 }}
          className="p-6 glass-card rounded-2xl flex items-center justify-between"
        >
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-500 uppercase">Average Customer Rating</span>
            <p className="text-lg font-bold text-slate-850 dark:text-slate-200">★ {profile.rating} / 5.0</p>
          </div>
          <div className="p-3 bg-amber-500/10 text-amber-500 rounded-xl">
            <Star className="h-6 w-6 fill-current" />
          </div>
        </motion.div>
      </div>

      {/* KPI Stats counters */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.title}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 + 0.15 }}
              className="p-6 glass-card rounded-2xl flex items-center justify-between"
            >
              <div className="space-y-1">
                <span className="text-xs font-semibold text-slate-505 dark:text-slate-400">{card.title}</span>
                <p className="text-2xl font-extrabold text-slate-800 dark:text-slate-100">{card.value}</p>
              </div>
              <div className={`p-3.5 rounded-xl ${card.color}`}>
                <Icon className="h-6 w-6" />
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Task board guides */}
      <div className="grid md:grid-cols-2 gap-8 pt-4">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          className="p-6 glass-card rounded-2xl space-y-4"
        >
          <h3 className="font-bold text-slate-800 dark:text-slate-200 text-sm">Quick Action Center</h3>
          <p className="text-xs text-slate-500 dark:text-slate-450 leading-relaxed">
            Click on "My Assignments" in the sidebar to view your detailed task dashboard. You can click on any assigned card to track flat locations, view pictures submitted by residents, upload resolution snapshots, and mark tasks complete.
          </p>
          <Link
            to="/staff/tasks"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary hover:bg-primary/95 text-white font-semibold rounded-xl text-xs transition-colors"
          >
            Open Assignments
          </Link>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 15 }}
          className="p-6 glass-card rounded-2xl space-y-4"
        >
          <h3 className="font-bold text-slate-800 dark:text-slate-200 text-sm">SLA Resolution Guidelines</h3>
          <div className="space-y-2 text-xs text-slate-650 dark:text-slate-400">
            <p className="flex items-center gap-2 font-medium">
              <Play className="h-4 w-4 text-indigo-500 shrink-0" />
              Start work immediately to clock in location access.
            </p>
            <p className="flex items-center gap-2 font-medium mt-2">
              <Check className="h-4 w-4 text-green-500 shrink-0" />
              Upload clear before/after photos upon completing the repairs.
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default StaffDashboard;
