import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Response interceptor to handle expired access tokens
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    
    // If error is 401 and we haven't retried yet
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        // Attempt token refresh
        const res = await axios.post(
          `${api.defaults.baseURL}/auth/refresh-token`,
          {},
          { withCredentials: true }
        );

        if (res.data.success) {
          // Retry original request
          return api(originalRequest);
        }
      } catch (refreshError) {
        // Refresh token failed - session expired
        // Clear tokens/cookies or dispatch event to logout if needed
        return Promise.reject(refreshError);
      }
    }
    return Promise.reject(error);
  }
);

export default api;
