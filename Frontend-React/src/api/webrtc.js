import api from './axios.js';

export const createToken = (data) => api.post('/video/token', data);
export const createSession = (data) => api.post('/video/session', data);
export const joinSession = (sessionId) => api.post(`/video/session/${sessionId}/join`);
export const leaveSession = (sessionId) => api.post(`/video/session/${sessionId}/leave`);
export const endSession = (sessionId) => api.post(`/video/session/${sessionId}/end`);
export const completeSession = (data) => api.post('/video/complete', data);
export const getHistory = (params) => api.get('/video/history', { params });
export const getSessionByBooking = (bookingId) => api.get(`/video/session/${bookingId}`);
export const getParticipants = (sessionId) => api.get(`/video/session/${sessionId}/participants`);
export const sendChat = (data) => api.post('/video/chat', data);
export const getChatHistory = (sessionId) => api.get(`/video/chat/${sessionId}`, { timeout: 30000 });
export const getStatistics = (sessionId) => api.get(`/video/session/${sessionId}/statistics`);
export const signal = (data) => api.post('/video/signal', data);
export const pollSignals = (sessionId, after) => api.get(`/video/signal/${sessionId}/poll`, { params: { after }, timeout: 30000 });
