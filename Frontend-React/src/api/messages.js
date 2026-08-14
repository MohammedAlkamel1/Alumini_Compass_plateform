import api from './axios.js';

export const getConversations = (params) => api.get('/messages/conversations', { params });
export const createConversation = (data) => api.post('/messages/conversations', data);
export const getMessages = (conversationId, params) => api.get(`/messages/conversations/${conversationId}/messages`, { params });
export const sendMessage = (conversationId, data) => api.post(`/messages/conversations/${conversationId}/messages`, data);
export const markConversationAsRead = (conversationId) => api.post(`/messages/conversations/${conversationId}/read`);
