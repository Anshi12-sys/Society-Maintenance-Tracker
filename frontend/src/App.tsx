import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from './store/ThemeContext';
import { AuthProvider } from './store/AuthContext';
import { SocketProvider } from './store/SocketContext';
import { Toaster } from 'react-hot-toast';
import AppRoutes from './routes/AppRoutes';

// Create TanStack Query Client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <SocketProvider>
            <BrowserRouter>
              <AppRoutes />
              <Toaster
                toastOptions={{
                  className: 'bg-white dark:bg-slate-900 border border-slate-205 dark:border-slate-805 text-slate-805 dark:text-slate-105 rounded-xl shadow-lg text-xs font-semibold',
                }}
              />
            </BrowserRouter>
          </SocketProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
};

export default App;
