import { useNavigate } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';

export default function ServerErrorPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 px-4">
      <div className="text-center max-w-md">
        <AlertTriangle className="mx-auto h-20 w-20 text-gray-400 dark:text-gray-500" />
        <h1 className="mt-6 text-4xl font-bold text-gray-900 dark:text-gray-100">
          500
        </h1>
        <p className="mt-2 text-lg text-gray-600 dark:text-gray-400">
          Server Error
        </p>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-500">
          Something went wrong on our end. Please try again later.
        </p>
        <button
          onClick={() => navigate('/dashboard')}
          className="mt-6 px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors cursor-pointer"
        >
          Go to Dashboard
        </button>
      </div>
    </div>
  );
}
