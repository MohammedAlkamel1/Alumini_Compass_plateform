import api from './axios.js';

export const listUsers = (params) => api.get('/admin/users', { params });
export const listMentors = (params) => api.get('/admin/mentors', { params });
export const approveMentor = (userId, data) => api.put(`/admin/mentors/${userId}/approval`, data);
export const getAuditLogs = (params) => api.get('/admin/audit-logs', { params });
export const getKpis = (params) => api.get('/analytics/kpis', { params });
export const getSnapshots = (params) => api.get('/analytics/snapshots', { params });

// Added missing exports
export const deleteUser = (id) => api.delete(`/admin/users/${id}`);
export const updateUser = (id, data) => api.put(`/admin/users/${id}`, data);
export const updateUserRole = (id, data) => api.put(`/admin/users/${id}/role`, data);
export const toggleUserStatus = (id, data) => api.put(`/admin/users/${id}/status`, data);

export const listBookings = (params) => api.get(`/admin/bookings`, { params });

export const getReports = (type) => api.get(`/admin/reports`, { params: { type } });
export const exportReport = (data) => api.post(`/admin/reports/export`, data, { responseType: 'blob' });

export const listPendingMentors = () => api.get(`/admin/mentors/pending`);
export const verifyMentor = (id, data) => api.put(`/admin/mentors/${id}/verify`, data);

export const getSystemHealth = () => api.get(`/admin/system/health`);

export const getSettings = () => api.get(`/admin/settings`);
export const updateSettings = (data) => api.put(`/admin/settings`, data);
export const getNotificationSettings = () => api.get(`/admin/settings/notifications`);
export const updateNotificationSettings = (data) => api.put(`/admin/settings/notifications`, data);
export const clearCache = () => api.post(`/admin/system/clear-cache`);
export const clearLogs = () => api.post(`/admin/system/clear-logs`);
