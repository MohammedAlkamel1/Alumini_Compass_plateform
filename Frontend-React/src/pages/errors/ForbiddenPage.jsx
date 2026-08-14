import { useNavigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

export default function ForbiddenPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role?.toLowerCase?.() === 'admin';
  const homePath = isAdmin ? '/admin' : '/dashboard';

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 px-4">
      <div className="text-center max-w-md">
        <ShieldAlert className="mx-auto h-20 w-20 text-gray-400 dark:text-gray-500" />
        <h1 className="mt-6 text-4xl font-bold text-gray-900 dark:text-gray-100">
          403
        </h1>
        <p className="mt-2 text-lg text-gray-600 dark:text-gray-400">
          Access Forbidden
        </p>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-500">
          You do not have permission to access this page.
        </p>
        <button
          onClick={() => navigate(homePath)}
          className="mt-6 px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors cursor-pointer"
        >
          Go to {isAdmin ? 'Admin Dashboard' : 'Dashboard'}
        </button>
      </div>
    </div>
  );
}
