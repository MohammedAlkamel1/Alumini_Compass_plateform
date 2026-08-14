export const API_URL = import.meta.env.VITE_API_URL || '/api/v1';
export const APP_NAME = import.meta.env.VITE_APP_NAME || 'Alumni Compass';
export const APP_VERSION = import.meta.env.VITE_APP_VERSION || '1.0.0';

export const ROLES = { STUDENT: 'student', MENTOR: 'mentor', ADMIN: 'admin' };

export const BOOKING_STATUS = {
  PENDING: 'pending', CONFIRMED: 'confirmed', REJECTED: 'rejected',
  CANCELLED: 'cancelled', COMPLETED: 'completed',
};

export const VERIFICATION_STATUS = {
  UNVERIFIED: 'unverified', PENDING: 'pending', VERIFIED: 'verified', REJECTED: 'rejected',
};
