import api from './axios.js';

export const register = (data) => api.post('/auth/register', data);
export const login = (data) => api.post('/auth/login', data);
export const me = () => api.get('/auth/me');
export const logout = () => api.post('/auth/logout');
export const issueOtp = (data) => api.post('/auth/otp/issue', data);
export const verifyOtp = (data) => api.post('/auth/otp/verify', data);
export const resendOtp = (data) => api.post('/auth/otp/resend', data);
export const forgotPassword = (data) => api.post('/auth/forgot-password', data);
export const resetPassword = (data) => api.post('/auth/reset-password', data);
export const changePassword = (data) => api.patch('/auth/change-password', data);
