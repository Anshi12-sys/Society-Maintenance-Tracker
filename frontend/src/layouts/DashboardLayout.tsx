import React, { useState, useEffect } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../store/AuthContext';
import { useTheme } from '../store/ThemeContext';
import api from '../services/api';
import {
  LayoutDashboard,
  ClipboardList,
  FilePlus,
  Megaphone,
  User,
  LogOut,
  Bell,
  Sun,
  Moon,
  Menu,
  X,
  Users,
  CheckCircle,
  AlertTriangle,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const DashboardLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  // Fetch notifications
  const fetchNotifications = async () => {
    try {
      const res = await api.get('/notifications');
      if (res.data.success) {
        setNotifications(res.data.data);
        setUnreadCount(res.data.unreadCount);
      }
    } catch (err) {
      // Ignore
    }
  };

  useEffect(() => {
    if (user) {
      fetchNotifications();
      // Poll notifications every 30 seconds as fallback, socket handles instant additions
      const interval = setInterval(fetchNotifications, 30000);
      return () => clearInterval(interval);
    }
  }, [user]);

  const handleMarkAllRead = async () => {
    try {
      await api.put('/notifications/read-all');
      setUnreadCount(0);
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    } catch (err) {
      // Ignore
    }
  };

  const handleMarkRead = async (id: string) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setUnreadCount(prev => Math.max(0, prev - 1));
      setNotifications(prev =>
        prev.map(n => (n._id === id ? { ...n, isRead: true } : n))
      );
    } catch (err) {
      // Ignore
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const getNavigationLinks = () => {
    if (!user) return [];

    switch (user.role) {
      case 'resident':
        return [
          { name: 'Dashboard', path: '/resident/dashboard', icon: LayoutDashboard },
          { name: 'Raise Complaint', path: '/resident/complaints/new', icon: FilePlus },
          { name: 'My Complaints', path: '/resident/complaints', icon: ClipboardList },
          { name: 'Notice Board', path: '/resident/notices', icon: Megaphone },
          { name: 'My Profile', path: '/resident/profile', icon: User },
        ];
      case 'admin':
        return [
          { name: 'Analytics', path: '/admin/dashboard', icon: LayoutDashboard },
          { name: 'Complaints', path: '/admin/complaints', icon: ClipboardList },
          { name: 'Notice Board', path: '/admin/notices', icon: Megaphone },
          { name: 'Staff Specialties', path: '/admin/staff', icon: Users },
          { name: 'Settings Profile', path: '/admin/profile', icon: User },
        ];
      case 'staff':
        return [
          { name: 'Task Dashboard', path: '/staff/dashboard', icon: LayoutDashboard },
          { name: 'My Assignments', path: '/staff/tasks', icon: ClipboardList },
          { name: 'My Profile', path: '/staff/profile', icon: User },
        ];
      default:
        return [];
    }
  };

  const links = getNavigationLinks();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex transition-colors duration-200">
      {/* Sidebar - Desktop */}
      <aside className="hidden md:flex flex-col w-64 glass-card border-r border-slate-200/50 dark:border-slate-800/50 sticky top-0 h-screen z-20">
        <div className="p-6 border-b border-slate-200/50 dark:border-slate-800/50 flex items-center gap-3">
          <div className="h-9 w-9 bg-primary rounded-lg flex items-center justify-center text-white font-extrabold text-base shadow-lg shadow-primary/30">
            SMT
          </div>
          <div>
            <h1 className="font-bold text-slate-800 dark:text-slate-100 text-sm leading-tight font-sans">Society</h1>
            <span className="text-[10px] text-primary font-semibold tracking-widest uppercase">Maintenance</span>
          </div>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-1">
          {links.map((link) => {
            const Icon = link.icon;
            const isActive = location.pathname === link.path;
            return (
              <Link
                key={link.path}
                to={link.path}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-primary text-white shadow-md shadow-primary/20'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="h-5 w-5" />
                {link.name}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200/50 dark:border-slate-800/50">
          <div className="flex items-center gap-3 p-3 bg-slate-100/50 dark:bg-slate-900/50 rounded-xl mb-3">
            <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
              {user?.name.substring(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">{user?.name}</p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 capitalize">{user?.role}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center justify-center gap-2 w-full px-4 py-2.5 bg-red-50 hover:bg-red-100 dark:bg-red-950/20 dark:hover:bg-red-950/40 text-red-600 dark:text-red-400 rounded-xl text-sm font-medium transition-colors"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>
      </aside>

      {/* Sidebar - Mobile Navigation Menu */}
      <AnimatePresence>
        {isSidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSidebarOpen(false)}
              className="fixed inset-0 bg-black/40 backdrop-blur-sm z-30 md:hidden"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed top-0 bottom-0 left-0 w-72 bg-white dark:bg-slate-950 z-40 p-6 flex flex-col shadow-2xl md:hidden"
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-850 pb-4">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 bg-primary rounded-lg flex items-center justify-center text-white font-extrabold text-base">
                    SMT
                  </div>
                  <div>
                    <h1 className="font-bold text-slate-800 dark:text-slate-100 text-sm">Society</h1>
                    <span className="text-[10px] text-primary font-semibold tracking-widest uppercase">Maintenance</span>
                  </div>
                </div>
                <button
                  onClick={() => setIsSidebarOpen(false)}
                  className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-900"
                >
                  <X className="h-6 w-6 text-slate-500" />
                </button>
              </div>

              <nav className="flex-1 py-8 space-y-2">
                {links.map((link) => {
                  const Icon = link.icon;
                  const isActive = location.pathname === link.path;
                  return (
                    <Link
                      key={link.path}
                      to={link.path}
                      onClick={() => setIsSidebarOpen(false)}
                      className={`flex items-center gap-3 px-4 py-3.5 rounded-xl text-sm font-medium transition-all ${
                        isActive
                          ? 'bg-primary text-white shadow-md shadow-primary/20'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                      {link.name}
                    </Link>
                  );
                })}
              </nav>

              <div className="border-t border-slate-100 dark:border-slate-900 pt-4">
                <button
                  onClick={handleLogout}
                  className="flex items-center justify-center gap-2 w-full px-4 py-3 bg-red-50 hover:bg-red-100 dark:bg-red-950/20 dark:hover:bg-red-950/40 text-red-600 dark:text-red-400 rounded-xl text-sm font-medium transition-colors"
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Workspace Wrapper */}
      <div className="flex-1 flex flex-col min-w-0 overflow-x-hidden">
        {/* Header Bar */}
        <header className="glass-navbar flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="p-2 -ml-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-900 md:hidden"
            >
              <Menu className="h-6 w-6" />
            </button>
            <div className="hidden sm:block">
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Welcome back,</p>
              <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100">{user?.name}</h2>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="p-2.5 rounded-xl border border-slate-200/50 dark:border-slate-800/50 text-slate-600 dark:text-slate-400 hover:bg-slate-100/50 dark:hover:bg-slate-900/50 transition-colors"
            >
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>

            {/* Notification Center */}
            <div className="relative">
              <button
                onClick={() => setIsNotifOpen(!isNotifOpen)}
                className="p-2.5 rounded-xl border border-slate-200/50 dark:border-slate-800/50 text-slate-600 dark:text-slate-400 hover:bg-slate-100/50 dark:hover:bg-slate-900/50 transition-colors relative"
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-5 w-5 bg-red-500 text-white font-extrabold text-[9px] rounded-full flex items-center justify-center border-2 border-white dark:border-slate-950 animate-pulse">
                    {unreadCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {isNotifOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setIsNotifOpen(false)} />
                    <motion.div
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 15 }}
                      className="absolute right-0 mt-3 w-80 sm:w-96 glass-card rounded-2xl shadow-xl z-50 border border-slate-200/60 dark:border-slate-800/60 py-2 overflow-hidden"
                    >
                      <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-900 flex items-center justify-between">
                        <span className="font-bold text-sm text-slate-800 dark:text-slate-200">Notifications</span>
                        {unreadCount > 0 && (
                          <button
                            onClick={handleMarkAllRead}
                            className="text-xs text-primary font-semibold hover:underline"
                          >
                            Mark all read
                          </button>
                        )}
                      </div>

                      <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-900 scrollbar-hidden">
                        {notifications.length === 0 ? (
                          <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                            No notifications to display
                          </div>
                        ) : (
                          notifications.map((notif) => (
                            <div
                              key={notif._id}
                              onClick={() => {
                                handleMarkRead(notif._id);
                                setIsNotifOpen(false);
                                if (notif.link) navigate(notif.link);
                              }}
                              className={`p-4 flex items-start gap-3 hover:bg-slate-50 dark:hover:bg-slate-900/50 cursor-pointer transition-colors ${
                                !notif.isRead ? 'bg-slate-100/30 dark:bg-slate-900/10' : ''
                              }`}
                            >
                              <div className="mt-0.5">
                                {notif.title.includes('Escalation') || notif.title.includes('Locked') ? (
                                  <AlertTriangle className="h-5 w-5 text-red-500" />
                                ) : (
                                  <CheckCircle className="h-5 w-5 text-green-500" />
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center justify-between">
                                  {notif.title}
                                  {!notif.isRead && (
                                    <span className="h-1.5 w-1.5 bg-primary rounded-full shrink-0" />
                                  )}
                                </p>
                                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-2">{notif.message}</p>
                                <span className="text-[10px] text-slate-400 mt-1 block">
                                  {new Date(notif.createdAt).toLocaleDateString()} at {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

            {/* User Profile Summary */}
            <div className="h-10 w-10 rounded-full border border-slate-200/50 dark:border-slate-800/50 bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
              {user?.name.substring(0, 2).toUpperCase()}
            </div>
          </div>
        </header>

        {/* Content Outlet */}
        <main className="flex-1 p-6 md:p-8 bg-grid">
          {/* Email Unverified Warning banner */}
          {user && !user.isEmailVerified && (
            <div className="mb-6 p-4 bg-orange-50 border border-orange-200 dark:bg-orange-950/20 dark:border-orange-900 rounded-2xl flex items-center justify-between gap-4 animate-bounce">
              <div className="flex items-center gap-3">
                <AlertTriangle className="h-5 w-5 text-orange-600 shrink-0" />
                <p className="text-xs font-semibold text-orange-700 dark:text-orange-400">
                  Please verify your email address to enable notifications and download official reports. We sent a verification email to <span className="underline">{user.email}</span>.
                </p>
              </div>
            </div>
          )}

          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
