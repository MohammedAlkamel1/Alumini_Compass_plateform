import { Routes, Route, Navigate } from 'react-router-dom';
import GuestRoute from './GuestRoute';
import ProtectedRoute from './ProtectedRoute';
import AuthLayout from '../layouts/AuthLayout';
import MainLayout from '../layouts/MainLayout';
import AdminLayout from '../layouts/AdminLayout';

import LandingPage from '../pages/LandingPage';
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import ForgotPasswordPage from '../pages/auth/ForgotPasswordPage';
import VerifyOtpPage from '../pages/auth/VerifyOtpPage';
import ResetPasswordPage from '../pages/auth/ResetPasswordPage';

import DashboardPage from '../pages/dashboard/DashboardPage';
import ProfilePage from '../pages/profile/ProfilePage';
import MentorsPage from '../pages/mentors/MentorsPage';
import MentorDetailPage from '../pages/mentors/MentorDetailPage';
import BookingsPage from '../pages/booking/BookingsPage';
import BookingDetailPage from '../pages/booking/BookingDetailPage';
import RecommendationsPage from '../pages/recommendations/RecommendationsPage';
import CvPage from '../pages/cv/CvPage';
import NotificationsPage from '../pages/notifications/NotificationsPage';
import VideoPage from '../pages/video/VideoPage';
import SettingsPage from '../pages/settings/SettingsPage';
import AvailabilityPage from '../pages/availability/AvailabilityPage';
import StudentsPage from '../pages/students/StudentsPage';
import ChatPage from '../pages/chat/ChatPage';
import SessionHistoryPage from '../pages/history/SessionHistoryPage';

import AdminDashboardPage from '../pages/admin/AdminDashboardPage';
import AdminUsersPage from '../pages/admin/AdminUsersPage';
import AdminPendingMentorsPage from '../pages/admin/AdminPendingMentorsPage';
import AdminBookingsPage from '../pages/admin/AdminBookingsPage';
import AdminReportsPage from '../pages/admin/AdminReportsPage';
import AdminSettingsPage from '../pages/admin/AdminSettingsPage';
import AdminAuditLogsPage from '../pages/admin/AdminAuditLogsPage';
import AdminSystemHealthPage from '../pages/admin/AdminSystemHealthPage';

import ForbiddenPage from '../pages/errors/ForbiddenPage';
import NotFoundPage from '../pages/errors/NotFoundPage';
import ServerErrorPage from '../pages/errors/ServerErrorPage';

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />

      <Route element={<GuestRoute><AuthLayout /></GuestRoute>}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/verify-otp" element={<VerifyOtpPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['student', 'mentor']}><MainLayout /></ProtectedRoute>}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/mentors" element={<MentorsPage />} />
        <Route path="/mentors/:id" element={<MentorDetailPage />} />
        <Route path="/bookings" element={<BookingsPage />} />
        <Route path="/bookings/:id" element={<BookingDetailPage />} />
        <Route path="/recommendations" element={<RecommendationsPage />} />
        <Route path="/cv" element={<CvPage />} />
        <Route path="/video" element={<VideoPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/chat" element={<ChatPage />} />
        <Route path="/chat/:conversationId" element={<ChatPage />} />
        <Route path="/session-history" element={<SessionHistoryPage />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['student', 'mentor', 'admin']}><MainLayout /></ProtectedRoute>}>
        <Route path="/notifications" element={<NotificationsPage />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['mentor']}><MainLayout /></ProtectedRoute>}>
        <Route path="/availability" element={<AvailabilityPage />} />
        <Route path="/students" element={<StudentsPage />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['admin']}><AdminLayout /></ProtectedRoute>}>
        <Route path="/admin" element={<AdminDashboardPage />} />
        <Route path="/admin/users" element={<AdminUsersPage />} />
        <Route path="/admin/mentors/pending" element={<AdminPendingMentorsPage />} />
        <Route path="/admin/bookings" element={<AdminBookingsPage />} />
        <Route path="/admin/reports" element={<AdminReportsPage />} />
        <Route path="/admin/settings" element={<AdminSettingsPage />} />
        <Route path="/admin/audit-logs" element={<AdminAuditLogsPage />} />
        <Route path="/admin/system-health" element={<AdminSystemHealthPage />} />
      </Route>

      <Route path="/403" element={<ForbiddenPage />} />
      <Route path="/404" element={<NotFoundPage />} />
      <Route path="/500" element={<ServerErrorPage />} />
      <Route path="*" element={<Navigate to="/404" replace />} />
    </Routes>
  );
}
