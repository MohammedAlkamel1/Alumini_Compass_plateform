import axios from 'axios';
import toast from 'react-hot-toast';

const instance = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api/v1',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

instance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token_session');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

instance.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const currentPath = window.location.pathname;

    if (status === 401) {
      const authPaths = ['/login', '/register', '/forgot-password', '/reset-password', '/verify-otp'];
      const isAuthPage = authPaths.some((path) => currentPath.startsWith(path));
      if (!isAuthPage) {
        localStorage.removeItem('auth_token');
        localStorage.removeItem('auth_user');
        sessionStorage.removeItem('auth_token_session');
        sessionStorage.removeItem('auth_user_session');
        window.location.href = '/login';
      }
    } else if (status === 403) {
      toast.error('You do not have permission to perform this action.');
    } else if (status === 404 && !currentPath.startsWith('/404')) {
      const reqUrl = `${error.config?.baseURL || ''}${error.config?.url || ''}`;
      if (!reqUrl.includes('/api/')) {
        window.location.href = '/404';
      }
    } else if (status === 422) {
      const errors = error.response?.data?.errors;
      if (errors) {
        const firstError = Object.values(errors)[0]?.[0];
        toast.error(firstError || 'Validation error');
      } else {
        toast.error(error.response?.data?.message || 'Validation error');
      }
    } else if (status === 429) {
      toast.error('Too many requests. Please wait a moment and try again.');
    } else if (status >= 500) {
      toast.error('Server error. Please try again later.');
    }

    return Promise.reject(error);
  },
);

export default instance;
