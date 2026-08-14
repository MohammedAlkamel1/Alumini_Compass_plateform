import api from './axios.js';

export const list = (params) => api.get('/bookings', { params });
export const show = (id) => api.get(`/bookings/${id}`);
export const create = (data) => api.post('/bookings', data);
export const getMentorSlots = (mentorId) => api.get(`/bookings/mentors/${mentorId}/slots`);
export const confirm = (id) => api.post(`/bookings/${id}/confirm`);
export const cancel = (id) => api.post(`/bookings/${id}/cancel`);
export const reschedule = (id, data) => api.post(`/bookings/${id}/reschedule`, data);
