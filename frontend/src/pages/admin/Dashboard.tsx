import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import {
  FileText,
  TrendingUp,
  Clock,
  AlertTriangle,
  ClipboardList,
  CheckCircle,
  FileSpreadsheet,
  Download,
  Users,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  LineChart,
  Line,
} from 'recharts';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';

const COLORS = ['#3182ce', '#38a169', '#dd6b20', '#e53e3e', '#805ad5', '#718096'];

const AdminDashboard: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    try {
      const res = await api.get('/analytics/admin-dashboard');
      if (res.data.success) {
        setData(res.data.data);
      }
    } catch (err) {
      toast.error('Failed to load dashboard metrics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const handleExport = async (format: 'excel' | 'pdf') => {
    try {
      toast.loading(`Preparing ${format.toUpperCase()} report download...`, { id: 'export' });
      const response = await api.get(`/analytics/export?format=${format}`, {
        responseType: 'blob',
      });

      // Create blob download link
      const blob = new Blob([response.data], {
        type:
          format === 'pdf'
            ? 'application/pdf'
            : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `complaints-report-${Date.now()}.${format === 'pdf' ? 'pdf' : 'xlsx'}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
      toast.success(`${format.toUpperCase()} report downloaded!`, { id: 'export' });
    } catch (err) {
      toast.error('Failed to export report', { id: 'export' });
    }
  };

  if (loading) {
    return (
      <div className="space-y-8 animate-pulse">
        <div className="h-8 w-48 bg-slate-200 dark:bg-slate-800 rounded-lg"></div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-slate-200 dark:bg-slate-800 rounded-2xl"></div>
          ))}
        </div>
        <div className="grid md:grid-cols-2 gap-8">
          <div className="h-80 bg-slate-200 dark:bg-slate-800 rounded-2xl"></div>
          <div className="h-80 bg-slate-200 dark:bg-slate-800 rounded-2xl"></div>
        </div>
      </div>
    );
  }

  const statusSummary = data?.statusSummary || {};
  const stats = [
    { title: 'Total Tickets', value: statusSummary.total || 0, icon: ClipboardList, color: 'bg-blue-500/10 text-blue-500' },
    { title: 'Open / Pending', value: statusSummary.open || 0, icon: Clock, color: 'bg-amber-500/10 text-amber-500' },
    { title: 'Resolved', value: statusSummary.resolved || 0, icon: CheckCircle, color: 'bg-green-500/10 text-green-500' },
    { title: 'SLA Breached', value: statusSummary.overdue || 0, icon: AlertTriangle, color: 'bg-red-500/10 text-red-500' },
  ];

  // Pie chart priority formatter
  const priorityData = data?.prioritySummary
    ? Object.entries(data.prioritySummary).map(([key, val]) => ({
        name: key.toUpperCase(),
        value: val,
      }))
    : [];

  return (
    <div className="space-y-8">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <TrendingUp className="h-6 w-6 text-primary" />
            Society Analytics
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Aggregate resolution trends, technician ratings, and audit records.
          </p>
        </div>

        {/* Exports Panel */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => handleExport('excel')}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-green-50 hover:bg-green-100 dark:bg-green-950/20 dark:hover:bg-green-950/30 text-green-600 dark:text-green-400 font-semibold rounded-xl text-xs transition-colors"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Export Excel
          </button>
          <button
            onClick={() => handleExport('pdf')}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-red-50 hover:bg-red-100 dark:bg-red-950/20 dark:hover:bg-red-950/30 text-red-600 dark:text-red-400 font-semibold rounded-xl text-xs transition-colors"
          >
            <FileText className="h-4 w-4" />
            Export PDF
          </button>
        </div>
      </div>

      {/* KPI Counters */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <motion.div
              key={stat.title}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className="p-6 glass-card rounded-2xl flex items-center justify-between"
            >
              <div className="space-y-1">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{stat.title}</span>
                <p className="text-2xl font-extrabold text-slate-800 dark:text-slate-100">{stat.value}</p>
              </div>
              <div className={`p-3.5 rounded-xl ${stat.color}`}>
                <Icon className="h-6 w-6" />
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* SLA Metric Box */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        className="p-5 glass-card rounded-2xl border-primary/10 bg-primary/5 flex items-center justify-between flex-wrap gap-4"
      >
        <div>
          <h3 className="font-bold text-slate-800 dark:text-slate-200 text-sm">Average Resolution Time</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Average duration to successfully close raised complaints.</p>
        </div>
        <div className="flex items-center gap-3">
          <Clock className="h-8 w-8 text-primary" />
          <span className="text-3xl font-extrabold text-primary">{data?.averageResolutionHours || 0} Hours</span>
        </div>
      </motion.div>

      {/* Charts Split */}
      <div className="grid lg:grid-cols-2 gap-8">
        {/* Monthly Trend Chart */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          className="p-6 glass-card rounded-2xl space-y-4 h-[350px]"
        >
          <h3 className="font-bold text-slate-800 dark:text-slate-200 text-sm">Monthly Complaint Trends</h3>
          <ResponsiveContainer width="100%" height="85%">
            <LineChart data={data?.monthlyTrends || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" opacity={0.3} />
              <XAxis dataKey="month" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip />
              <Line type="monotone" dataKey="count" stroke="#2563eb" strokeWidth={3} activeDot={{ r: 8 }} />
            </LineChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Category distribution bar chart */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          className="p-6 glass-card rounded-2xl space-y-4 h-[350px]"
        >
          <h3 className="font-bold text-slate-800 dark:text-slate-200 text-sm">Category-wise Share</h3>
          <ResponsiveContainer width="100%" height="85%">
            <BarChart data={data?.categoryDistribution || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" opacity={0.3} />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip />
              <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]}>
                {(data?.categoryDistribution || []).map((entry: any, index: number) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Priority distribution pie chart */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          className="p-6 glass-card rounded-2xl space-y-4 h-[350px] flex flex-col justify-between"
        >
          <h3 className="font-bold text-slate-800 dark:text-slate-200 text-sm">Priority Breakdown</h3>
          <div className="flex-1 min-h-0">
            {priorityData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={priorityData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {priorityData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend verticalAlign="bottom" height={36} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-slate-500">No priority data</div>
            )}
          </div>
        </motion.div>

        {/* Staff specialties / ratings list */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          className="p-6 glass-card rounded-2xl space-y-4 h-[350px] overflow-y-auto"
        >
          <h3 className="font-bold text-slate-800 dark:text-slate-200 text-sm flex items-center gap-2 border-b pb-3">
            <Users className="h-4.5 w-4.5 text-primary" />
            Staff Performance Board
          </h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-900 text-xs">
            {data?.staffPerformance?.map((staff: any, idx: number) => (
              <div key={idx} className="py-2.5 flex items-center justify-between">
                <div>
                  <p className="font-bold text-slate-800 dark:text-slate-250">{staff.name}</p>
                  <span className="text-[10px] text-slate-400 capitalize">{staff.specialty} Specialist</span>
                </div>
                <div className="text-right">
                  <p className="font-bold text-slate-800 dark:text-slate-200">★ {staff.rating || '5.0'}</p>
                  <span className="text-[9px] text-slate-400">{staff.completedTasks} Tasks Completed</span>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Administrative Audit Logs list */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        className="p-6 glass-card rounded-2xl space-y-4"
      >
        <h3 className="font-bold text-slate-800 dark:text-slate-200 text-sm border-b pb-3">Recent Security Audit Logs</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b text-slate-400 font-bold">
                <th className="py-2">Timestamp</th>
                <th>Actor</th>
                <th>Role</th>
                <th>Action</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-900 text-slate-650 dark:text-slate-400">
              {data?.recentLogs?.map((log: any) => (
                <tr key={log.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/30">
                  <td className="py-3 whitespace-nowrap">{new Date(log.timestamp).toLocaleString()}</td>
                  <td className="font-semibold text-slate-800 dark:text-slate-200">{log.actorName}</td>
                  <td className="capitalize">{log.actorRole}</td>
                  <td>
                    <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-900 font-mono text-[10px]">
                      {log.action}
                    </span>
                  </td>
                  <td className="max-w-xs truncate">{JSON.stringify(log.details)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>
    </div>
  );
};

export default AdminDashboard;
