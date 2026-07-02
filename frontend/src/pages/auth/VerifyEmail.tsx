import React, { useEffect, useState, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import api from '../../services/api';
import { CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';

const VerifyEmail: React.FC = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying');
  const [message, setMessage] = useState('');
  const hasCalled = useRef(false);

  useEffect(() => {
    const verify = async () => {
      if (!token) {
        setStatus('error');
        setMessage('Verification token is missing.');
        return;
      }

      try {
        const res = await api.get(`/auth/verify-email?token=${token}`);
        if (res.data.success) {
          setStatus('success');
          setMessage(res.data.message || 'Your email has been verified successfully!');
        }
      } catch (err: any) {
        setStatus('error');
        setMessage(err.response?.data?.error || 'Email verification failed or link has expired.');
      }
    };

    if (!hasCalled.current) {
      hasCalled.current = true;
      verify();
    }
  }, [token]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6 bg-grid">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md p-8 glass-card rounded-3xl text-center space-y-6"
      >
        <div className="flex justify-center">
          <div className="h-10 w-10 bg-primary text-white rounded-xl flex items-center justify-center font-extrabold text-base shadow-lg">
            SMT
          </div>
        </div>

        {status === 'verifying' && (
          <div className="py-6 space-y-4">
            <Loader2 className="h-12 w-12 text-primary animate-spin mx-auto" />
            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">Verifying Email</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Communicating with society registrar database. Please stand by...
            </p>
          </div>
        )}

        {status === 'success' && (
          <div className="py-6 space-y-4">
            <CheckCircle2 className="h-12 w-12 text-green-500 mx-auto" />
            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">Verified Successfully!</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {message}
            </p>
            <div className="pt-4">
              <Link
                to="/login"
                className="inline-block px-6 py-2.5 bg-primary hover:bg-primary/95 text-white font-semibold rounded-xl text-xs transition-all shadow-md shadow-primary/25"
              >
                Go to Portal Login
              </Link>
            </div>
          </div>
        )}

        {status === 'error' && (
          <div className="py-6 space-y-4">
            <XCircle className="h-12 w-12 text-red-500 mx-auto" />
            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">Verification Failed</h3>
            <p className="text-xs text-red-500 font-medium leading-relaxed">
              {message}
            </p>
            <div className="pt-4">
              <Link
                to="/login"
                className="text-xs font-bold text-primary hover:underline"
              >
                Return to Login screen
              </Link>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default VerifyEmail;
