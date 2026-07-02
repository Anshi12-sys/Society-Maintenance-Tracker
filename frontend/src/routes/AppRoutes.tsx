import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import DashboardLayout from '../layouts/DashboardLayout';

// Auth Pages
import Login from '../pages/auth/Login';
import Register from '../pages/auth/Register';
import ForgotPassword from '../pages/auth/ForgotPassword';
import ResetPassword from '../pages/auth/ResetPassword';
import VerifyEmail from '../pages/auth/VerifyEmail';

// Shared Pages
import Unauthorized from '../pages/shared/Unauthorized';
import Profile from '../pages/shared/Profile';

// Resident Pages
import ResidentDashboard from '../pages/resident/Dashboard';
import ComplaintForm from '../pages/resident/ComplaintForm';
import ResidentComplaintList from '../pages/resident/ComplaintList';
import ComplaintDetail from '../pages/resident/ComplaintDetail';
import NoticeBoard from '../pages/resident/NoticeBoard';

// Admin Pages
import AdminDashboard from '../pages/admin/Dashboard';
import AdminComplaintManager from '../pages/admin/ComplaintManager';
import AdminStaffManager from '../pages/admin/StaffManager';

// Staff Pages
import StaffDashboard from '../pages/staff/Dashboard';
import StaffTaskList from '../pages/staff/TaskList';

const AppRoutes: React.FC = () => {
  return (
    <Routes>
      {/* Public / Auth Routes */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/verify-email" element={<VerifyEmail />} />
      <Route path="/unauthorized" element={<Unauthorized />} />

      {/* Resident Portal Routes */}
      <Route
        path="/resident"
        element={
          <ProtectedRoute allowedRoles={['resident']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<ResidentDashboard />} />
        <Route path="complaints" element={<ResidentComplaintList />} />
        <Route path="complaints/new" element={<ComplaintForm />} />
        <Route path="complaints/:id" element={<ComplaintDetail />} />
        <Route path="notices" element={<NoticeBoard />} />
        <Route path="profile" element={<Profile />} />
        <Route path="" element={<Navigate to="dashboard" replace />} />
      </Route>

      {/* Admin Portal Routes */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="complaints" element={<AdminComplaintManager />} />
        <Route path="notices" element={<NoticeBoard />} />
        <Route path="staff" element={<AdminStaffManager />} />
        <Route path="profile" element={<Profile />} />
        <Route path="" element={<Navigate to="dashboard" replace />} />
      </Route>

      {/* Staff Portal Routes */}
      <Route
        path="/staff"
        element={
          <ProtectedRoute allowedRoles={['staff']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<StaffDashboard />} />
        <Route path="tasks" element={<StaffTaskList />} />
        <Route path="tasks/:id" element={<ComplaintDetail />} />
        <Route path="profile" element={<Profile />} />
        <Route path="" element={<Navigate to="dashboard" replace />} />
      </Route>

      {/* Default Fallbacks */}
      <Route path="/complaints/:id" element={
        <ProtectedRoute>
          <Navigate to="/login" replace />
        </ProtectedRoute>
      } />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
};

export default AppRoutes;
