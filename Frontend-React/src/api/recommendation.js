import api from './axios.js';

export const getPersonalized = (params) =>
  api.post('/ai/infer', { operation: 'recommend', payload: { tab: 'personalized', ...params } });

export const getMentors = (params) =>
  api.post('/ai/infer', {
    operation: 'recommend',
    payload: { tab: 'mentors', skills: ['Software Engineering', 'Architecture', 'Mentorship'], ...params },
  });

export const getPeers = (params) =>
  api.post('/ai/infer', {
    operation: 'recommend',
    payload: { tab: 'peers', skills: ['Student Collaboration', 'Computer Science', 'Peer Learning'], ...params },
  });

export const getTrending = (params) =>
  api.post('/ai/infer', {
    operation: 'recommend',
    payload: { tab: 'trending', skills: ['Trending', 'Machine Learning', 'Fullstack'], ...params },
  });
