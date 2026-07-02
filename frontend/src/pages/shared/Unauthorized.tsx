import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { motion } from 'framer-motion';

const Unauthorized: React.FC = () => {
  const navigate = useNavigate();

  const handleGoBack = () => {
    // If we have history go back, else redirect home
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/login');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6 bg-grid">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md p-8 glass-card rounded-3xl text-center space-y-6"
      >
        <div className="flex justify-center">
          <div className="h-16 w-16 bg-red-100 dark:bg-red-950/20 text-red-600 dark:text-red-400 rounded-2xl flex items-center justify-center shadow-lg">
            <ShieldAlert className="h-8 w-8" />
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Access Denied</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Your user account role is not authorized to access this section of the portal. This event has been logged for security auditing.
          </p>
        </div>

        <div className="pt-4">
          <button
            onClick={handleGoBack}
            className="inline-flex items-center justify-center gap-2 w-full py-3 bg-slate-800 hover:bg-slate-900 dark:bg-slate-800 dark:hover:bg-slate-700 text-white font-semibold rounded-xl text-xs transition-all shadow-md"
          >
            <ArrowLeft className="h-4 w-4" />
            Go Back
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export default Unauthorized;
