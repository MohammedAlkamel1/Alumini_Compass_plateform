import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import PageSkeleton from '../components/common/PageSkeleton';

export default function GuestRoute({ children }) {
  const { isAuthenticated, loading, user } = useAuth();

  if (loading) {
    return <PageSkeleton />;
  }

  if (isAuthenticated) {
    const role = user?.role?.toLowerCase?.();
    if (role === 'admin') {
      return <Navigate to="/admin" replace />;
    }
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}
