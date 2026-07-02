import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../store/AuthContext';
import toast from 'react-hot-toast';
import { Eye, EyeOff, Mail, Lock, User, Phone, Home, ShieldAlert } from 'lucide-react';
import { motion } from 'framer-motion';

const registerSchema = z
  .object({
    name: z.string().min(2, 'Name must be at least 2 characters long'),
    email: z.string().email('Please provide a valid email address'),
    phone: z.string().optional(),
    role: z.enum(['resident', 'staff']).default('resident'),
    flatNumber: z.string().optional(),
    password: z.string().min(6, 'Password must be at least 6 characters long'),
    confirmPassword: z.string(),
  })
  .refine(
    (data) => {
      if (data.role === 'resident' && (!data.flatNumber || data.flatNumber.trim() === '')) {
        return false;
      }
      return true;
    },
    {
      message: 'Flat number is required for residents',
      path: ['flatNumber'],
    }
  )
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

const Register: React.FC = () => {
  const { register: signup } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedRole, setSelectedRole] = useState<'resident' | 'staff'>('resident');

  const {
    register: formRegister,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      role: 'resident',
    },
  });

  const onSubmit = async (data: RegisterFormValues) => {
    setIsSubmitting(true);
    try {
      await signup({
        name: data.name,
        email: data.email,
        phone: data.phone,
        password: data.password,
        role: data.role,
        flatNumber: data.role === 'resident' ? data.flatNumber : undefined,
      });

      toast.success('Registration successful! Verification email sent.');
      navigate('/login');
    } catch (err: any) {
      const errMsg = err.response?.data?.error || 'Registration failed. Try again.';
      toast.error(errMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid md:grid-cols-2 bg-slate-50 dark:bg-slate-950 transition-colors duration-200">
      {/* Left Pane - Showcase */}
      <div className="hidden md:flex flex-col justify-between p-12 bg-primary text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-cover opacity-10 bg-[url('https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1000&q=80')]" />
        
        <div className="relative z-10 flex items-center gap-3">
          <div className="h-10 w-10 bg-white text-primary rounded-xl flex items-center justify-center font-extrabold text-base shadow-lg">
            SMT
          </div>
          <div>
            <h1 className="font-bold tracking-tight text-lg leading-tight">Society</h1>
            <span className="text-[10px] text-blue-200 font-bold uppercase tracking-widest">Maintenance Tracker</span>
          </div>
        </div>

        <div className="relative z-10 my-auto max-w-md space-y-6">
          <h2 className="text-4xl font-extrabold tracking-tight leading-tight">
            Join your residential community board today.
          </h2>
          <p className="text-blue-100 text-sm leading-relaxed">
            Report breakdowns, coordinate directly with verified technicians, and stay updated with live notices. Register in minutes!
          </p>
        </div>

        <div className="relative z-10 text-xs text-blue-200">
          &copy; {new Date().getFullYear()} Society Heights Co-Op. All rights reserved.
        </div>
      </div>

      {/* Right Pane - Form Card */}
      <div className="flex items-center justify-center p-8 bg-grid overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-lg space-y-8 p-8 glass-card rounded-3xl"
        >
          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Create Account</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Register as a Resident to lodge complaints, or as Staff to service requests.
            </p>
          </div>

          {/* Role selector buttons */}
          <div className="grid grid-cols-2 gap-2 bg-slate-100 dark:bg-slate-900 p-1.5 rounded-xl border border-slate-200/50 dark:border-slate-800/50">
            <button
              type="button"
              onClick={() => {
                setSelectedRole('resident');
                setValue('role', 'resident');
              }}
              className={`py-2 text-xs font-semibold rounded-lg transition-all ${
                selectedRole === 'resident'
                  ? 'bg-white dark:bg-slate-850 text-primary shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800'
              }`}
            >
              Resident
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedRole('staff');
                setValue('role', 'staff');
              }}
              className={`py-2 text-xs font-semibold rounded-lg transition-all ${
                selectedRole === 'staff'
                  ? 'bg-white dark:bg-slate-850 text-primary shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800'
              }`}
            >
              Maintenance Staff
            </button>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Full Name */}
            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Full Name</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                  <User className="h-4 w-4" />
                </span>
                <input
                  {...formRegister('name')}
                  type="text"
                  placeholder="John Doe"
                  className={`w-full pl-10 pr-4 py-2.5 rounded-xl border bg-white/50 dark:bg-slate-900/50 dark:border-slate-800 focus:ring-2 focus:ring-primary focus:border-transparent text-sm transition-all outline-none ${
                    errors.name ? 'border-red-500 focus:ring-red-400' : 'border-slate-200'
                  }`}
                />
              </div>
              {errors.name && (
                <p className="text-xs text-red-500 font-medium flex items-center gap-1 mt-1">
                  <ShieldAlert className="h-3 w-3" /> {errors.name.message}
                </p>
              )}
            </div>

            {/* Email */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Email Address</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                  <Mail className="h-4 w-4" />
                </span>
                <input
                  {...formRegister('email')}
                  type="email"
                  placeholder="john@example.com"
                  className={`w-full pl-10 pr-4 py-2.5 rounded-xl border bg-white/50 dark:bg-slate-900/50 dark:border-slate-800 focus:ring-2 focus:ring-primary focus:border-transparent text-sm transition-all outline-none ${
                    errors.email ? 'border-red-500 focus:ring-red-400' : 'border-slate-200'
                  }`}
                />
              </div>
              {errors.email && (
                <p className="text-xs text-red-500 font-medium flex items-center gap-1 mt-1">
                  <ShieldAlert className="h-3 w-3" /> {errors.email.message}
                </p>
              )}
            </div>

            {/* Phone */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Phone (Optional)</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                  <Phone className="h-4 w-4" />
                </span>
                <input
                  {...formRegister('phone')}
                  type="text"
                  placeholder="+1 (555) 123-4567"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border bg-white/50 dark:bg-slate-900/50 dark:border-slate-800 focus:ring-2 focus:ring-primary focus:border-transparent text-sm transition-all border-slate-200 outline-none"
                />
              </div>
            </div>

            {/* Flat Number (Conditional) */}
            {selectedRole === 'resident' && (
              <div className="space-y-1.5 sm:col-span-2 animate-fadeIn">
                <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Flat Number</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                    <Home className="h-4 w-4" />
                  </span>
                  <input
                    {...formRegister('flatNumber')}
                    type="text"
                    placeholder="Block-A, Flat 101"
                    className={`w-full pl-10 pr-4 py-2.5 rounded-xl border bg-white/50 dark:bg-slate-900/50 dark:border-slate-800 focus:ring-2 focus:ring-primary focus:border-transparent text-sm transition-all outline-none ${
                      errors.flatNumber ? 'border-red-500 focus:ring-red-400' : 'border-slate-200'
                    }`}
                  />
                </div>
                {errors.flatNumber && (
                  <p className="text-xs text-red-500 font-medium flex items-center gap-1 mt-1">
                    <ShieldAlert className="h-3 w-3" /> {errors.flatNumber.message}
                  </p>
                )}
              </div>
            )}

            {/* Password */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Password</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                  <Lock className="h-4 w-4" />
                </span>
                <input
                  {...formRegister('password')}
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  className={`w-full pl-10 pr-10 py-2.5 rounded-xl border bg-white/50 dark:bg-slate-900/50 dark:border-slate-800 focus:ring-2 focus:ring-primary focus:border-transparent text-sm transition-all outline-none ${
                    errors.password ? 'border-red-500 focus:ring-red-400' : 'border-slate-200'
                  }`}
                />
              </div>
              {errors.password && (
                <p className="text-xs text-red-500 font-medium flex items-center gap-1 mt-1">
                  <ShieldAlert className="h-3 w-3" /> {errors.password.message}
                </p>
              )}
            </div>

            {/* Confirm Password */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Confirm Password</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                  <Lock className="h-4 w-4" />
                </span>
                <input
                  {...formRegister('confirmPassword')}
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  className={`w-full pl-10 pr-10 py-2.5 rounded-xl border bg-white/50 dark:bg-slate-900/50 dark:border-slate-800 focus:ring-2 focus:ring-primary focus:border-transparent text-sm transition-all outline-none ${
                    errors.confirmPassword ? 'border-red-500 focus:ring-red-400' : 'border-slate-200'
                  }`}
                />
              </div>
              {errors.confirmPassword && (
                <p className="text-xs text-red-500 font-medium flex items-center gap-1 mt-1">
                  <ShieldAlert className="h-3 w-3" /> {errors.confirmPassword.message}
                </p>
              )}
            </div>

            {/* Show Password Check */}
            <div className="sm:col-span-2 flex items-center gap-2">
              <input
                id="show-pass"
                type="checkbox"
                onChange={(e) => setShowPassword(e.target.checked)}
                className="rounded border-slate-300 text-primary focus:ring-primary h-4 w-4"
              />
              <label htmlFor="show-pass" className="text-xs text-slate-500 dark:text-slate-400 select-none">
                Show passwords
              </label>
            </div>

            {/* Submit Button */}
            <div className="sm:col-span-2 pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 bg-primary hover:bg-primary/95 text-white font-semibold rounded-xl transition-all shadow-lg shadow-primary/25 disabled:opacity-50 hover:scale-[1.01]"
              >
                {isSubmitting ? (
                  <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent mx-auto"></div>
                ) : (
                  'Register'
                )}
              </button>
            </div>
          </form>

          <div className="text-center">
            <span className="text-xs text-slate-500 dark:text-slate-400">Already registered? </span>
            <Link
              to="/login"
              className="text-xs font-bold text-primary hover:underline"
            >
              Sign in instead
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Register;
