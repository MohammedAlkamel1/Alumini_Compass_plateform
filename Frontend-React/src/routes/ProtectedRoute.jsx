import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import PageSkeleton from '../components/common/PageSkeleton';

export default function ProtectedRoute({ children, allowedRoles }) {
  const { isAuthenticated, loading, user } = useAuth();
  const location = useLocation();

  if (loading) {
    return <PageSkeleton />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const isStudent = user?.role?.toLowerCase?.() === 'student';
  const isMentor = user?.role?.toLowerCase?.() === 'mentor';
  const isProfileComplete = (user?.profile?.completion_score ?? 0) >= 100;

  if ((isStudent || isMentor) && !isProfileComplete && location.pathname !== '/profile' && location.pathname !== '/cv') {
    return <Navigate to="/profile" replace />;
  }

  if (allowedRoles && allowedRoles.length > 0) {
    const userRole = user?.role?.toLowerCase?.() || '';
    if (!allowedRoles.includes(userRole)) {
      return <Navigate to="/403" replace />;
    }
  }

  return children || <Outlet />;
}
