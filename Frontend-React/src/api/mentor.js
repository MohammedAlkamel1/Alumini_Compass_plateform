import api from './axios.js';

// GET /mentors — list + search (no separate /mentors/search endpoint exists)
// Accepted params: q, country, city, skills[], min_years_experience,
//   max_hourly_rate_cents, accepting_new_mentees, day_of_week, sort, per_page, page
export const list = (params) => api.get('/mentors', { params });

// GET /mentors/{user_id} — single mentor public profile
export const show = (id) => api.get(`/mentors/${id}`);

// GET /mentors/{id}/availability — public active slots (for students booking)
export const getAvailability = (id) => api.get(`/mentors/${id}/availability`);

// GET /mentors/me/availability — authenticated mentor's own slots (all, including disabled)
export const getMyAvailability = () => api.get('/mentors/me/availability');

// PUT /mentors/me/availability — replace all slots
export const updateAvailability = (data) => api.put('/mentors/me/availability', data);

// DELETE /mentors/me/availability/{slotId} — remove a slot
export const deleteAvailabilitySlot = (slotId) => api.delete(`/mentors/me/availability/${slotId}`);

// PATCH /mentors/me/availability/{slotId}/toggle — enable / disable a slot
export const toggleAvailabilitySlot = (slotId) => api.patch(`/mentors/me/availability/${slotId}/toggle`);

// GET /mentors/me/bookings — mentor's own sessions for availability dashboard
export const getMyBookings = () => api.get('/mentors/me/bookings');

// GET /mentors/me/students — mentor's student list
export const getMyStudents = () => api.get('/mentors/me/students');
