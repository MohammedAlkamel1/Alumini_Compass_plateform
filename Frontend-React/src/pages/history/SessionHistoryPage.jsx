import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { format, formatDuration, intervalToDuration } from 'date-fns';
import {
  Clock,
  Search,
  History,
  Video,
  ChevronRight,
  User,
} from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Input from '../../components/common/Input';
import LoadingSkeleton from '../../components/feedback/LoadingSkeleton';
import ErrorState from '../../components/feedback/ErrorState';
import EmptyState from '../../components/feedback/EmptyState';
import { getHistory } from '../../api/webrtc';
import { extractArray } from '../../utils/extract';

const STATUS_FILTERS = [
  { id: '', label: 'All' },
  { id: 'completed', label: 'Completed' },
  { id: 'cancelled', label: 'Cancelled' },
];

function SessionSkeleton() {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 space-y-3">
      <div className="flex items-center gap-3">
        <div className="animate-pulse rounded-full bg-gray-200 dark:bg-gray-700 h-10 w-10" />
        <div className="flex-1 space-y-2">
          <div className="animate-pulse rounded bg-gray-200 dark:bg-gray-700 h-4 w-1/3" />
          <div className="animate-pulse rounded bg-gray-200 dark:bg-gray-700 h-3 w-1/4" />
        </div>
      </div>
      <div className="animate-pulse rounded bg-gray-200 dark:bg-gray-700 h-3 w-1/2" />
      <div className="animate-pulse rounded bg-gray-200 dark:bg-gray-700 h-3 w-2/3" />
    </div>
  );
}

function formatDurationMinutes(start, end) {
  if (!start || !end) return '—';
  try {
    const s = new Date(start);
    const e = new Date(end);
    if (isNaN(s.getTime()) || isNaN(e.getTime())) return '—';
    const dur = intervalToDuration({ start: s, end: e });
    if (dur.hours && dur.minutes) return `${dur.hours}h ${dur.minutes}m`;
    if (dur.hours) return `${dur.hours}h`;
    return `${dur.minutes || 0}m`;
  } catch {
    return '—';
  }
}

function getStatusBadgeVariant(status) {
  switch (status) {
    case 'completed':
      return 'success';
    case 'cancelled':
      return 'danger';
    default:
      return 'warning';
  }
}

export default function SessionHistoryPage() {
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['video-history'],
    queryFn: () => getHistory(),
  });

  const sessions = extractArray(data);

  const filtered = sessions.filter((s) => {
    if (statusFilter && s.status !== statusFilter) return false;
    if (search) {
      const name = (s.student?.name || s.mentor?.name || '').toLowerCase();
      if (!name.includes(search.toLowerCase())) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Session History"
        description="Review your past mentoring sessions"
      />

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex gap-2">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setStatusFilter(f.id)}
              className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                statusFilter === f.id
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="relative max-w-sm flex-1">
          <Input
            leftIcon={Search}
            placeholder="Search by student name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <SessionSkeleton key={i} />
          ))}
        </div>
      ) : error ? (
        <ErrorState
          title="Failed to load session history"
          message="Please try again later."
          onRetry={() => refetch()}
        />
      ) : sessions.length === 0 ? (
        <EmptyState
          icon={History}
          title="No sessions yet"
          description="Your completed video sessions will appear here."
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No sessions match your search"
          description="Try adjusting your filters or search query."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((session) => {
            const student = session.student || {};
            const sessionDate = session.created_at || session.date;
            const parsedDate = sessionDate ? new Date(sessionDate) : null;
            const isValidDate = parsedDate && !isNaN(parsedDate.getTime());

            return (
              <Card key={session.id} hover padding="lg">
                <div className="flex items-start gap-3 mb-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-sm font-bold shrink-0">
                    {student.avatar ? (
                      <img
                        src={student.avatar}
                        alt={student.name}
                        className="w-full h-full rounded-full object-cover"
                      />
                    ) : (
                      student.name?.charAt(0) || <User className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">
                      {student.name || 'Student'}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {isValidDate ? format(parsedDate, 'MMM d, yyyy') : '—'}
                    </p>
                  </div>
                  <Badge variant={getStatusBadgeVariant(session.status)} size="sm">
                    {session.status || 'unknown'}
                  </Badge>
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                    <Clock className="w-4 h-4 shrink-0" />
                    <span>
                      {isValidDate ? format(parsedDate, 'h:mm a') : '—'}
                      {session.duration_minutes
                        ? ` · ${session.duration_minutes}min`
                        : session.start_time && session.end_time
                          ? ` · ${formatDurationMinutes(session.start_time, session.end_time)}`
                          : ''}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                    <Video className="w-4 h-4 shrink-0" />
                    <span className="text-xs">
                      {session.status === 'active' ? 'Live Session' : 'Video Session'}
                    </span>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-700">
                  <Link
                    to={`/bookings/${session.booking_id || session.id}`}
                    className="inline-flex items-center gap-1 text-sm text-blue-600 dark:text-blue-400 hover:underline font-medium"
                  >
                    View Details
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
