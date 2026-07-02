import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { Users, Star, ClipboardCheck, Phone, Mail, Award, CheckCircle2, XCircle } from 'lucide-react';
import { motion } from 'framer-motion';

const AdminStaffManager: React.FC = () => {
  const [staffList, setStaffList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStaff = async () => {
      try {
        const res = await api.get('/staff');
        if (res.data.success) {
          setStaffList(res.data.data);
        }
      } catch (err) {
        toast.error('Failed to load staff list');
      } finally {
        setLoading(false);
      }
    };
    fetchStaff();
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
          <Users className="h-6 w-6 text-primary" />
          Maintenance Staff Specialties
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Monitor technician ratings, check availability status, and review specialties.
        </p>
      </div>

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-48 bg-slate-200 dark:bg-slate-800 rounded-2xl"></div>
          ))}
        </div>
      ) : staffList.length === 0 ? (
        <div className="p-16 text-center glass-card rounded-2xl text-slate-500">
          No staff specialty profiles registered in the system.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {staffList.map((staff, idx) => (
            <motion.div
              key={staff._id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className="glass-card rounded-2xl p-6 border border-slate-200/50 dark:border-slate-800/40 hover:shadow-lg transition-shadow relative overflow-hidden"
            >
              {/* Header profile info */}
              <div className="flex items-start justify-between border-b pb-4">
                <div>
                  <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm">{staff.user?.name}</h3>
                  <span className="inline-block px-2 py-0.5 mt-1 rounded bg-primary/10 text-[9px] font-bold text-primary uppercase tracking-wide">
                    {staff.specialtyCategory?.name || 'General'} Specialist
                  </span>
                </div>
                
                {/* Availability status badge */}
                <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold flex items-center gap-1 ${
                  staff.availability
                    ? 'bg-green-500/10 text-green-500'
                    : 'bg-slate-500/10 text-slate-500'
                }`}>
                  {staff.availability ? (
                    <>
                      <CheckCircle2 className="h-3 w-3" />
                      AVAILABLE
                    </>
                  ) : (
                    <>
                      <XCircle className="h-3 w-3" />
                      UNAVAILABLE
                    </>
                  )}
                </span>
              </div>

              {/* Stats rows */}
              <div className="grid grid-cols-2 gap-4 py-4 border-b text-xs">
                <div className="flex items-center gap-2">
                  <Star className="h-4 w-4 text-amber-400 fill-current" />
                  <div>
                    <span className="text-[10px] text-slate-400 block font-bold uppercase">Rating</span>
                    <strong className="text-slate-700 dark:text-slate-350">{staff.rating || '5.0'} / 5.0</strong>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <ClipboardCheck className="h-4 w-4 text-primary" />
                  <div>
                    <span className="text-[10px] text-slate-400 block font-bold uppercase">Completed</span>
                    <strong className="text-slate-700 dark:text-slate-350">{staff.completedTasksCount || 0} Jobs</strong>
                  </div>
                </div>
              </div>

              {/* Contact info row */}
              <div className="pt-4 space-y-2 text-xs text-slate-650 dark:text-slate-400">
                <div className="flex items-center gap-2 truncate">
                  <Mail className="h-3.5 w-3.5 text-slate-450" />
                  <span>{staff.user?.email || 'N/A'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 text-slate-450" />
                  <span>{staff.user?.phone || 'N/A'}</span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminStaffManager;
