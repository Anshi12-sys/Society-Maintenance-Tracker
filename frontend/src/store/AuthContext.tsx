import React, { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';

export interface UserType {
  id: string;
  name: string;
  email: string;
  role: 'resident' | 'admin' | 'staff';
  phone?: string;
  flatNumber?: string;
  isEmailVerified: boolean;
}

interface AuthContextType {
  user: UserType | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: any) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (data: { name: string; phone?: string; flatNumber?: string }) => Promise<void>;
  verifyEmail: (token: string) => Promise<void>;
  triggerAuthReload: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserType | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const checkAuth = async () => {
    try {
      const res = await api.get('/auth/me');
      if (res.data.success) {
        setUser(res.data.user);
      }
    } catch (err) {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    checkAuth();
  }, []);

  const login = async (email: string, password: string) => {
    const res = await api.post('/auth/login', { email, password });
    if (res.data.success) {
      setUser(res.data.user);
    }
  };

  const register = async (data: any) => {
    await api.post('/auth/register', data);
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (err) {
      // Proceed with clearing state even if request fails
    } finally {
      setUser(null);
    }
  };

  const updateProfile = async (data: { name: string; phone?: string; flatNumber?: string }) => {
    const res = await api.put('/auth/profile', data);
    if (res.data.success) {
      setUser(res.data.user);
    }
  };

  const verifyEmail = async (token: string) => {
    await api.get(`/auth/verify-email?token=${token}`);
    await checkAuth(); // Reload profile details
  };

  const triggerAuthReload = async () => {
    await checkAuth();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        register,
        logout,
        updateProfile,
        verifyEmail,
        triggerAuthReload,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
