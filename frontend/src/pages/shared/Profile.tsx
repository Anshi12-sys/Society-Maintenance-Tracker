import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useAuth } from '../../store/AuthContext';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { User, Phone, Home, Lock, Eye, EyeOff, ShieldAlert } from 'lucide-react';
import { motion } from 'framer-motion';

const profileSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters long'),
  phone: z.string().optional(),
  flatNumber: z.string().optional(),
});

const passwordSchema = z
  .object({
    oldPassword: z.string().min(1, 'Current password is required'),
    newPassword: z.string().min(6, 'New password must be at least 6 characters'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'New passwords do not match',
    path: ['confirmPassword'],
  });

type ProfileFormValues = z.infer<typeof profileSchema>;
type PasswordFormValues = z.infer<typeof passwordSchema>;

const Profile: React.FC = () => {
  const { user, updateProfile } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  const {
    register: registerProfile,
    handleSubmit: handleProfileSubmit,
    formState: { errors: profileErrors },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name || '',
      phone: user?.phone || '',
      flatNumber: user?.flatNumber || '',
    },
  });

  const {
    register: registerPassword,
    handleSubmit: handlePasswordSubmit,
    reset: resetPasswordForm,
    formState: { errors: passwordErrors },
  } = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordSchema),
  });

  const onProfileUpdate = async (data: ProfileFormValues) => {
    setIsUpdatingProfile(true);
    try {
      await updateProfile({
        name: data.name,
        phone: data.phone,
        flatNumber: user?.role === 'resident' ? data.flatNumber : undefined,
      });
      toast.success('Profile details updated successfully');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to update profile');
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  const onPasswordUpdate = async (data: PasswordFormValues) => {
    setIsUpdatingPassword(true);
    try {
      await api.put('/auth/change-password', {
        oldPassword: data.oldPassword,
        newPassword: data.newPassword,
      });
      toast.success('Password changed successfully');
      resetPasswordForm();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to change password');
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">My Profile</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Manage your contact credentials and password logs.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        {/* Profile Card Form */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-6 glass-card rounded-2xl space-y-6"
        >
          <h2 className="font-bold text-slate-800 dark:text-slate-200 text-sm border-b pb-3">Personal Details</h2>
          <form onSubmit={handleProfileSubmit(onProfileUpdate)} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Full Name</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                  <User className="h-4 w-4" />
                </span>
                <input
                  {...registerProfile('name')}
                  type="text"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white/50 dark:bg-slate-900/50 dark:border-slate-850 text-sm focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                />
              </div>
              {profileErrors.name && (
                <p className="text-xs text-red-500 font-semibold">{profileErrors.name.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Email Address</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-450">
                  <User className="h-4 w-4" />
                </span>
                <input
                  type="email"
                  disabled
                  value={user?.email}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200/50 bg-slate-100/50 dark:bg-slate-900/20 dark:border-slate-900 text-sm text-slate-500 outline-none cursor-not-allowed"
                />
              </div>
              <span className="text-[10px] text-slate-400">Email addresses are unique and audited.</span>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Phone Number</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                  <Phone className="h-4 w-4" />
                </span>
                <input
                  {...registerProfile('phone')}
                  type="text"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white/50 dark:bg-slate-900/50 dark:border-slate-850 text-sm focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                />
              </div>
            </div>

            {user?.role === 'resident' && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Flat Number</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                    <Home className="h-4 w-4" />
                  </span>
                  <input
                    {...registerProfile('flatNumber')}
                    type="text"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white/50 dark:bg-slate-900/50 dark:border-slate-850 text-sm focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                  />
                </div>
                {profileErrors.flatNumber && (
                  <p className="text-xs text-red-500 font-semibold">{profileErrors.flatNumber.message}</p>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={isUpdatingProfile}
              className="w-full py-2.5 bg-primary text-white font-semibold rounded-xl text-xs shadow-md shadow-primary/20 hover:scale-[1.01] transition-all disabled:opacity-50"
            >
              {isUpdatingProfile ? 'Saving Changes...' : 'Save Profile Changes'}
            </button>
          </form>
        </motion.div>

        {/* Change Password Card */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="p-6 glass-card rounded-2xl space-y-6"
        >
          <h2 className="font-bold text-slate-800 dark:text-slate-200 text-sm border-b pb-3">Update Password</h2>
          <form onSubmit={handlePasswordSubmit(onPasswordUpdate)} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Current Password</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                  <Lock className="h-4 w-4" />
                </span>
                <input
                  {...registerPassword('oldPassword')}
                  type={showPassword ? 'text' : 'password'}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white/50 dark:bg-slate-900/50 dark:border-slate-850 text-sm focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                />
              </div>
              {passwordErrors.oldPassword && (
                <p className="text-xs text-red-500 font-semibold">{passwordErrors.oldPassword.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">New Password</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                  <Lock className="h-4 w-4" />
                </span>
                <input
                  {...registerPassword('newPassword')}
                  type={showPassword ? 'text' : 'password'}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white/50 dark:bg-slate-900/50 dark:border-slate-850 text-sm focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                />
              </div>
              {passwordErrors.newPassword && (
                <p className="text-xs text-red-500 font-semibold">{passwordErrors.newPassword.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Confirm New Password</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                  <Lock className="h-4 w-4" />
                </span>
                <input
                  {...registerPassword('confirmPassword')}
                  type={showPassword ? 'text' : 'password'}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white/50 dark:bg-slate-900/50 dark:border-slate-850 text-sm focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all"
                />
              </div>
              {passwordErrors.confirmPassword && (
                <p className="text-xs text-red-500 font-semibold">{passwordErrors.confirmPassword.message}</p>
              )}
            </div>

            {/* Toggle Show Password */}
            <div className="flex items-center gap-2">
              <input
                id="show-profile-pass"
                type="checkbox"
                onChange={(e) => setShowPassword(e.target.checked)}
                className="rounded border-slate-350 text-primary focus:ring-primary h-4 w-4"
              />
              <label htmlFor="show-profile-pass" className="text-xs text-slate-500 dark:text-slate-400 select-none">
                Show passwords
              </label>
            </div>

            <button
              type="submit"
              disabled={isUpdatingPassword}
              className="w-full py-2.5 bg-primary text-white font-semibold rounded-xl text-xs shadow-md shadow-primary/20 hover:scale-[1.01] transition-all disabled:opacity-50"
            >
              {isUpdatingPassword ? 'Changing Password...' : 'Change Password'}
            </button>
          </form>
        </motion.div>
      </div>
    </div>
  );
};

export default Profile;
