import api from './axios.js';

export const getMyProfile = () => api.get('/profiles/me');
export const updateMyProfile = (data) => api.put('/profiles/me', data);
export const updateMentorProfile = (data) => api.put('/profiles/me/mentor', data);
export const getPublicProfile = (userId) => api.get(`/profiles/${userId}`);
export const getCompletion = () => api.get('/profiles/me/completion');
export const uploadAvatar = (formData) => api.post('/profiles/me/avatar', formData, {
  headers: { 'Content-Type': 'multipart/form-data' },
});
export const uploadCv = (formData) => api.post('/profiles/me/cv', formData, {
  headers: { 'Content-Type': 'multipart/form-data' },
});
export const deleteAccount = (data) => api.post('/profiles/me/delete', data);

