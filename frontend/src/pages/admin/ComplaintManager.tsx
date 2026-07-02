import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import toast from 'react-hot-toast';
import {
  Search,
  SlidersHorizontal,
  UserCheck,
  MoreVertical,
  ClipboardList,
  AlertCircle,
  Calendar,
  Tag,
  CheckSquare,
  Square,
  FileSpreadsheet,
  X,
  FileText,
  UserPlus,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const AdminComplaintManager: React.FC = () => {
  const [complaints, setComplaints] = useState<any[]>([]);
  const [staffList, setStaffList] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  // Selection
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Assign Modal
  const [activeComplaint, setActiveComplaint] = useState<any>(null);
  const [selectedStaffId, setSelectedStaffId] = useState('');
  const [assignPriority, setAssignPriority] = useState('');
  const [internalNotes, setInternalNotes] = useState('');
  const [isAssigning, setIsAssigning] = useState(false);

  // Bulk Panel State
  const [bulkStatus, setBulkStatus] = useState('');
  const [bulkPriority, setBulkPriority] = useState('');
  const [isBulkUpdating, setIsBulkUpdating] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const params: any = {};
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      if (priorityFilter) params.priority = priorityFilter;
      if (categoryFilter) params.category = categoryFilter;

      const compRes = await api.get('/complaints', { params });
      const staffRes = await api.get('/staff');
      const catRes = await api.get('/complaints/categories');

      if (compRes.data.success) setComplaints(compRes.data.data);
      if (staffRes.data.success) setStaffList(staffRes.data.data);
      if (catRes.data.success) setCategories(catRes.data.data);
    } catch (err) {
      toast.error('Failed to load data registry');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [statusFilter, priorityFilter, categoryFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadData();
  };

  // Checkbox select
  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === complaints.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(complaints.map((c) => c._id));
    }
  };

  // Assign Staff Submit
  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStaffId) {
      toast.error('Please select a technician to assign');
      return;
    }

    setIsAssigning(true);
    try {
      await api.put(`/complaints/${activeComplaint._id}/assign`, {
        staffUserId: selectedStaffId,
        priority: assignPriority || undefined,
        internalNotes: internalNotes || undefined,
      });

      toast.success('Technician assigned successfully!');
      setActiveComplaint(null);
      setSelectedStaffId('');
      setAssignPriority('');
      setInternalNotes('');
      loadData();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Assignment failed');
    } finally {
      setIsAssigning(false);
    }
  };

  // Bulk actions
  const handleBulkUpdate = async () => {
    if (selectedIds.length === 0) return;
    if (!bulkStatus && !bulkPriority) {
      toast.error('Please specify a priority or status to update');
      return;
    }

    setIsBulkUpdating(true);
    try {
      await api.post('/complaints/bulk-update', {
        ids: selectedIds,
        status: bulkStatus || undefined,
        priority: bulkPriority || undefined,
      });

      toast.success(`Updated ${selectedIds.length} complaints!`);
      setSelectedIds([]);
      setBulkStatus('');
      setBulkPriority('');
      loadData();
    } catch (err) {
      toast.error('Bulk update failed');
    } finally {
      setIsBulkUpdating(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    if (!window.confirm(`Are you sure you want to delete ${selectedIds.length} complaints? This action is irreversible.`)) return;

    try {
      await api.post('/complaints/bulk-delete', { ids: selectedIds });
      toast.success('Successfully deleted selected complaints!');
      setSelectedIds([]);
      loadData();
    } catch (err) {
      toast.error('Bulk delete failed');
    }
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'open':
        return 'bg-blue-500/10 text-blue-500';
      case 'assigned':
        return 'bg-amber-500/10 text-amber-500';
      case 'in_progress':
        return 'bg-indigo-500/10 text-indigo-500';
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Complaints Manager</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Review housing tickets, assign technicians, update priorities, and audit details.
        </p>
      </div>

      {/* Advanced Filter Panel */}
      <div className="flex flex-col xl:flex-row gap-4 items-center justify-between p-4 glass-card rounded-2xl">
        <form onSubmit={handleSearchSubmit} className="relative w-full xl:max-w-xs">
          <input
            type="text"
            placeholder="Search title/desc..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-white/50 dark:bg-slate-900/50 dark:border-slate-800 text-xs outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
          />
          <button type="submit" className="absolute left-3 top-2.5 text-slate-400">
            <Search className="h-4 w-4" />
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto">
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

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white/50 dark:bg-slate-900/50 dark:border-slate-800 text-xs outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Bulk Action Overlay Banner */}
      <AnimatePresence>
        {selectedIds.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 15 }}
            className="p-4 bg-primary/10 border border-primary/20 rounded-2xl flex flex-wrap items-center justify-between gap-4"
          >
            <div className="text-xs font-bold text-slate-850 dark:text-slate-200">
              Selected: {selectedIds.length} complaints
            </div>
            
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={bulkStatus}
                onChange={(e) => setBulkStatus(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white/60 dark:bg-slate-900/60 dark:border-slate-800 text-xs outline-none"
              >
                <option value="">Update Status</option>
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>

              <select
                value={bulkPriority}
                onChange={(e) => setBulkPriority(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white/60 dark:bg-slate-900/60 dark:border-slate-800 text-xs outline-none"
              >
                <option value="">Update Priority</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>

              <button
                onClick={handleBulkUpdate}
                disabled={isBulkUpdating}
                className="px-4 py-1.5 bg-primary hover:bg-primary/95 text-white font-semibold rounded-xl text-xs"
              >
                Apply Updates
              </button>

              <button
                onClick={handleBulkDelete}
                className="px-4 py-1.5 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-xl text-xs"
              >
                Delete Selected
              </button>

              <button
                onClick={() => setSelectedIds([])}
                className="p-1 hover:bg-white/30 rounded"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Grid Datagrid List */}
      {loading ? (
        <div className="space-y-4 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 bg-slate-200 dark:bg-slate-800 rounded-xl"></div>
          ))}
        </div>
      ) : complaints.length === 0 ? (
        <div className="p-16 text-center glass-card rounded-2xl">
          <AlertCircle className="h-8 w-8 text-slate-400 mx-auto mb-2" />
          <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">No Complaints Found</span>
          <p className="text-[10px] text-slate-400 mt-1">There are no complaints matching the search criteria.</p>
        </div>
      ) : (
        <div className="overflow-x-auto glass-card rounded-2xl">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b text-slate-400 font-bold bg-slate-50/50 dark:bg-slate-900/30">
                <th className="p-4 w-10">
                  <button onClick={toggleSelectAll} className="text-slate-450">
                    {selectedIds.length === complaints.length ? (
                      <CheckSquare className="h-4.5 w-4.5" />
                    ) : (
                      <Square className="h-4.5 w-4.5" />
                    )}
                  </button>
                </th>
                <th className="py-3">Complaint</th>
                <th>Resident / Flat</th>
                <th>Category</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Assigned Staff</th>
                <th className="p-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-900 text-slate-700 dark:text-slate-350">
              {complaints.map((comp) => {
                const isSelected = selectedIds.includes(comp._id);
                return (
                  <tr
                    key={comp._id}
                    className={`hover:bg-slate-50/50 dark:hover:bg-slate-900/20 ${
                      isSelected ? 'bg-primary/5 dark:bg-primary/10' : ''
                    }`}
                  >
                    <td className="p-4">
                      <button onClick={() => toggleSelect(comp._id)} className="text-slate-400">
                        {isSelected ? <CheckSquare className="h-4.5 w-4.5" /> : <Square className="h-4.5 w-4.5" />}
                      </button>
                    </td>
                    <td className="py-3 max-w-xs">
                      <div>
                        <Link
                          to={`/resident/complaints/${comp._id}`}
                          className="font-bold text-slate-850 dark:text-slate-100 hover:text-primary hover:underline line-clamp-1 text-xs"
                        >
                          {comp.title}
                        </Link>
                        <span className="text-[10px] text-slate-400 block mt-0.5">
                          #{comp._id.substring(18)} | Raised: {new Date(comp.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </td>
                    <td>
                      <p className="font-semibold">{comp.resident?.name || 'Unknown'}</p>
                      <span className="text-[10px] text-slate-400">Flat {comp.resident?.flatNumber || 'N/A'}</span>
                    </td>
                    <td>
                      <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-900 font-medium">
                        {comp.category?.name || 'General'}
                      </span>
                    </td>
                    <td className="capitalize font-bold">
                      <span className={comp.priority === 'urgent' ? 'text-red-500' : comp.priority === 'high' ? 'text-orange-500' : ''}>
                        {comp.priority}
                      </span>
                    </td>
                    <td>
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${getStatusBadgeClass(comp.status)}`}>
                        {comp.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="font-semibold text-slate-800 dark:text-slate-300">
                      {comp.assignedStaff ? comp.assignedStaff.name : 'Unassigned'}
                    </td>
                    <td className="p-4 text-center">
                      <div className="flex justify-center gap-1.5">
                        <button
                          onClick={() => {
                            setActiveComplaint(comp);
                            setSelectedStaffId(comp.assignedStaff?._id || '');
                            setAssignPriority(comp.priority);
                            setInternalNotes(comp.internalNotes || '');
                          }}
                          className="p-2 hover:bg-slate-100 dark:hover:bg-slate-900 rounded-lg text-primary transition-colors flex items-center gap-1 text-[10px] font-bold"
                          title="Assign Staff"
                        >
                          <UserPlus className="h-4 w-4" />
                          Assign
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Assignment Modal Popup */}
      <AnimatePresence>
        {activeComplaint && (
          <>
            <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40" onClick={() => setActiveComplaint(null)} />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="fixed inset-x-4 top-20 max-w-lg mx-auto bg-white dark:bg-slate-950 p-6 rounded-2xl shadow-2xl border z-50 overflow-hidden space-y-4"
            >
              <div className="flex items-center justify-between border-b pb-3">
                <div>
                  <h3 className="font-bold text-slate-800 dark:text-slate-150 text-sm">Assign Maintenance Staff</h3>
                  <span className="text-[10px] text-slate-400 truncate block">Complaint: "{activeComplaint.title}"</span>
                </div>
                <button onClick={() => setActiveComplaint(null)} className="p-1 hover:bg-slate-100 rounded">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleAssignSubmit} className="space-y-4">
                {/* Specialty category filter hint */}
                <div className="p-2 bg-slate-50 dark:bg-slate-900/40 rounded-lg text-[10px] text-slate-500 leading-normal">
                  Category: <strong>{activeComplaint.category?.name}</strong>. Recommended technicians are highlighted by their specialty.
                </div>

                {/* Staff selection drop */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider block">Technician</label>
                  <select
                    value={selectedStaffId}
                    onChange={(e) => setSelectedStaffId(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border bg-white/50 text-sm focus:ring-2 focus:ring-primary focus:border-transparent outline-none"
                  >
                    <option value="">Select Staff Member</option>
                    {staffList.map((staff) => {
                      const matchesSpecialty = staff.specialtyCategory?._id === activeComplaint.category?._id;
                      return (
                        <option key={staff.user?._id} value={staff.user?._id}>
                          {staff.user?.name} [{staff.specialtyCategory?.name || 'General'}] {matchesSpecialty ? '★ Rec' : ''} (Rating: {staff.rating})
                        </option>
                      );
                    })}
                  </select>
                </div>

                {/* Priority Selection */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider block">Adjust Priority</label>
                  <select
                    value={assignPriority}
                    onChange={(e) => setAssignPriority(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border bg-white/50 text-sm focus:ring-2 focus:ring-primary focus:border-transparent outline-none"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>

                {/* Internal Notes */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider block">Internal Notes (Admin Only)</label>
                  <textarea
                    value={internalNotes}
                    onChange={(e) => setInternalNotes(e.target.value)}
                    placeholder="Enter private tracking details or diagnostic instructions..."
                    rows={3}
                    className="w-full px-3 py-2 rounded-xl border text-xs focus:ring-2 focus:ring-primary focus:border-transparent outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isAssigning}
                  className="w-full py-3 bg-primary hover:bg-primary/95 text-white font-semibold rounded-xl text-xs shadow-md disabled:opacity-50"
                >
                  {isAssigning ? 'Scheduling Assignment...' : 'Assign Staff Member'}
                </button>
              </form>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AdminComplaintManager;
