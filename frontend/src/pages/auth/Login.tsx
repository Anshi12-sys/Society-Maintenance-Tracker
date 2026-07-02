import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../store/AuthContext';
import toast from 'react-hot-toast';
import { Eye, EyeOff, Mail, Lock, ShieldAlert } from 'lucide-react';
import { motion } from 'framer-motion';

const loginSchema = z.object({
  email: z.string().email('Please provide a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

const Login: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginFormValues) => {
    setIsSubmitting(true);
    try {
      await login(data.email, data.password);
      toast.success('Logged in successfully!');
      
      // Fetch user profile and redirect based on role
      const userRes = await import('../../services/api').then((m) => m.default.get('/auth/me'));
      const role = userRes.data.user.role;
      if (role === 'admin') navigate('/admin/dashboard');
      else if (role === 'staff') navigate('/staff/dashboard');
      else navigate('/resident/dashboard');
    } catch (err: any) {
      const errMsg = err.response?.data?.error || 'Invalid email or password';
      toast.error(errMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid md:grid-cols-2 bg-slate-50 dark:bg-slate-950 transition-colors duration-200">
      {/* Left Pane - Branding & Showcase */}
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
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-4xl font-extrabold tracking-tight leading-tight"
          >
            Manage housing complaints, announcements & SLAs with ease.
          </motion.h2>
          <p className="text-blue-100 text-sm leading-relaxed">
            Enterprise-grade workflows for residents, administrators, and maintenance staff. Keep your residential community operating smoothly.
          </p>
        </div>

        <div className="relative z-10 text-xs text-blue-200">
          &copy; {new Date().getFullYear()} Society Heights Co-Op. All rights reserved.
        </div>
      </div>

      {/* Right Pane - Form Card */}
      <div className="flex items-center justify-center p-8 bg-grid">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md space-y-8 p-8 glass-card rounded-3xl"
        >
          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Portal Login</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Sign in to manage complaints, read notices, and update assignments.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Email Address</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                  <Mail className="h-4 w-4" />
                </span>
                <input
                  {...register('email')}
                  type="email"
                  placeholder="name@society.com"
                  className={`w-full pl-10 pr-4 py-3 rounded-xl border bg-white/50 dark:bg-slate-900/50 dark:border-slate-800 focus:ring-2 focus:ring-primary focus:border-transparent text-sm transition-all outline-none ${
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

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Password</label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                  <Lock className="h-4 w-4" />
                </span>
                <input
                  {...register('password')}
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  className={`w-full pl-10 pr-10 py-3 rounded-xl border bg-white/50 dark:bg-slate-900/50 dark:border-slate-800 focus:ring-2 focus:ring-primary focus:border-transparent text-sm transition-all outline-none ${
                    errors.password ? 'border-red-500 focus:ring-red-400' : 'border-slate-200'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-red-500 font-medium flex items-center gap-1 mt-1">
                  <ShieldAlert className="h-3 w-3" /> {errors.password.message}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 bg-primary hover:bg-primary/95 text-white font-semibold rounded-xl transition-all shadow-lg shadow-primary/25 disabled:opacity-50 hover:scale-[1.01]"
            >
              {isSubmitting ? (
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent mx-auto"></div>
              ) : (
                'Sign In'
              )}
            </button>
          </form>

          <div className="text-center pt-2">
            <span className="text-xs text-slate-500 dark:text-slate-400">New Resident? </span>
            <Link
              to="/register"
              className="text-xs font-bold text-primary hover:underline"
            >
              Register here
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Login;
