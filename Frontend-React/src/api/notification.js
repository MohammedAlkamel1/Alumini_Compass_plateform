import api from './axios.js';

export const list = (params) => api.get('/messages/notifications', { params });
export const unreadCount = () => api.get('/messages/notifications/unread-count');
export const markAsRead = (id) => api.post(`/messages/notifications/${id}/read`);
export const markAllAsRead = () => api.post('/messages/notifications/mark-all-read');
export const deleteNotification = (id) => api.delete(`/messages/notifications/${id}`);
