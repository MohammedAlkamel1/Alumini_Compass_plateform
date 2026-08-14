import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  BarChart3,
  Download,
  Users,
  Calendar,
  CheckCircle,
  TrendingUp,
  Clock,
  UserCheck,
  FileText,
  Star,
  Award,
  Shield,
} from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import LoadingSkeleton from '../../components/feedback/LoadingSkeleton';
import ErrorState from '../../components/feedback/ErrorState';
import * as adminApi from '../../api/admin';
import { extractObject } from '../../utils/extract';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'bookings', label: 'Bookings' },
  { id: 'users', label: 'Users' },
  { id: 'mentors', label: 'Mentors' },
];

const STAT_ICONS = {
  total_users: Users,
  total_bookings: Calendar,
  completed_bookings: CheckCircle,
  active_users: TrendingUp,
  new_registrations: Clock,
  total_mentors: UserCheck,
  verified_mentors: Shield,
  pending_mentors: Clock,
  average_rating: Star,
  top_mentors: Award,
};

const STAT_GRADIENTS = {
  total_users: 'from-blue-500 to-blue-600',
  total_bookings: 'from-amber-500 to-amber-600',
  completed_bookings: 'from-emerald-500 to-emerald-600',
  active_users: 'from-violet-500 to-violet-600',
  new_registrations: 'from-cyan-500 to-cyan-600',
  total_mentors: 'from-emerald-500 to-emerald-600',
  verified_mentors: 'from-green-500 to-green-600',
  pending_mentors: 'from-amber-500 to-amber-600',
  average_rating: 'from-yellow-500 to-yellow-600',
  top_mentors: 'from-pink-500 to-pink-600',
};

export default function AdminReportsPage() {
  const [reportType, setReportType] = useState('overview');

  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-reports', reportType],
    queryFn: () => adminApi.getReports(reportType),
  });

  const report = extractObject(data);

  const statEntries = Object.entries(report).filter(
    ([key]) => !['period_from', 'period_to', 'top_mentors'].includes(key) && typeof report[key] !== 'object'
  );

  const exportMutation = useMutation({
    mutationFn: (format) => adminApi.exportReport({ type: reportType, format }),
    onSuccess: (response, format) => {
      const blob = new Blob([response.data], {
        type: format === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${reportType}-report.${format === 'pdf' ? 'pdf' : 'xlsx'}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success(`${reportType.charAt(0).toUpperCase() + reportType.slice(1)} report exported as ${format.toUpperCase()}`);
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Failed to export'),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports"
        description="Platform analytics and insights"
      />

      {/* Tabs */}
      <div className="flex gap-1 rounded-xl bg-gray-100 dark:bg-gray-800 p-1">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setReportType(tab.id)}
            className={`flex-1 rounded-lg px-4 py-2.5 text-sm font-semibold transition-all cursor-pointer ${
              reportType === tab.id
                ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 shadow-sm'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <LoadingSkeleton rows={6} />
      ) : error ? (
        <ErrorState message="Failed to load reports" />
      ) : (
        <div className="space-y-6">
          {/* Period indicator */}
          {report.period_from && report.period_to && (
            <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
              <Clock className="h-4 w-4" />
              <span>Period: {report.period_from} to {report.period_to}</span>
            </div>
          )}

          {/* Stat Cards Grid */}
          {statEntries.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {statEntries.map(([key, value]) => {
                const Icon = STAT_ICONS[key] || BarChart3;
                const gradient = STAT_GRADIENTS[key] || 'from-gray-500 to-gray-600';
                return (
                  <div
                    key={key}
                    className="relative overflow-hidden rounded-xl bg-white dark:bg-gray-800 p-5 shadow-sm ring-1 ring-gray-900/5"
                  >
                    <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${gradient}`} />
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
                          {key.replace(/_/g, ' ')}
                        </p>
                        <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-gray-100">
                          {typeof value === 'number' ? value.toLocaleString() : value}
                        </p>
                      </div>
                      <div className={`rounded-lg bg-gradient-to-br ${gradient} p-2.5 shadow-sm`}>
                        <Icon className="h-5 w-5 text-white" />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Detailed Report */}
          <div className="rounded-xl bg-white dark:bg-gray-800 shadow-sm ring-1 ring-gray-900/5 overflow-hidden">
            <div className="border-b border-gray-100 dark:border-gray-700 px-6 py-4">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {reportType === 'overview' ? 'Platform Overview' : `${reportType.charAt(0).toUpperCase() + reportType.slice(1)} Report`}
              </h3>
            </div>
            <div className="divide-y divide-gray-50 dark:divide-gray-700/50">
              {Object.entries(report)
                .filter(([key]) => !['period_from', 'period_to'].includes(key) && typeof report[key] !== 'object')
                .map(([key, value]) => (
                  <div key={key} className="flex items-center justify-between px-6 py-3.5 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                    <span className="text-sm text-gray-600 dark:text-gray-400 capitalize">
                      {key.replace(/_/g, ' ')}
                    </span>
                    <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {typeof value === 'number' ? value.toLocaleString() : value}
                    </span>
                  </div>
                ))}
            </div>
          </div>

          {/* Chart Placeholder */}
          <div className="rounded-xl bg-white dark:bg-gray-800 shadow-sm ring-1 ring-gray-900/5 p-8">
            <div className="flex flex-col items-center justify-center py-12">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-600 mb-4">
                <BarChart3 className="h-8 w-8 text-gray-400 dark:text-gray-500" />
              </div>
              <p className="text-sm font-medium text-gray-900 dark:text-gray-100">Chart visualization</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Coming soon</p>
            </div>
          </div>

          {/* Top Mentors List for Mentors tab */}
          {reportType === 'mentors' && report.top_mentors && Array.isArray(report.top_mentors) && report.top_mentors.length > 0 && (
            <div className="rounded-xl bg-white dark:bg-gray-800 shadow-sm ring-1 ring-gray-900/5 overflow-hidden">
              <div className="border-b border-gray-100 dark:border-gray-700 px-6 py-4">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Top Rated Mentors</h3>
              </div>
              <div className="divide-y divide-gray-50 dark:divide-gray-700/50">
                {report.top_mentors.map((mentor, idx) => (
                  <div key={mentor.id || idx} className="flex items-center justify-between px-6 py-3.5 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-bold text-gray-400 dark:text-gray-500 w-6">#{idx + 1}</span>
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-violet-100 to-fuchsia-100 dark:from-violet-900/40 dark:to-fuchsia-900/40 text-xs font-semibold text-violet-700 dark:text-violet-300">
                        {mentor.name?.charAt(0)?.toUpperCase() || '?'}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{mentor.name}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{mentor.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Star className="h-4 w-4 text-amber-400 fill-amber-400" />
                      <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">{mentor.rating?.toFixed(1) || 'N/A'}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Per-tab Export Buttons */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              onClick={() => exportMutation.mutate('pdf')}
              disabled={exportMutation.isPending}
              className="flex items-center gap-2 rounded-xl bg-white dark:bg-gray-800 px-4 py-2.5 text-sm font-semibold text-gray-700 dark:text-gray-300 ring-1 ring-gray-200 dark:ring-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 transition-all cursor-pointer"
            >
              <Download className="h-4 w-4" />
              Export PDF
            </button>
            <button
              onClick={() => exportMutation.mutate('excel')}
              disabled={exportMutation.isPending}
              className="flex items-center gap-2 rounded-xl bg-white dark:bg-gray-800 px-4 py-2.5 text-sm font-semibold text-gray-700 dark:text-gray-300 ring-1 ring-gray-200 dark:ring-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 transition-all cursor-pointer"
            >
              <FileText className="h-4 w-4" />
              Export Excel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
