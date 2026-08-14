import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Calendar, ChevronRight, BookOpen } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import Avatar from '../../components/common/Avatar';
import Badge from '../../components/common/Badge';
import LoadingSkeleton from '../../components/feedback/LoadingSkeleton';
import ErrorState from '../../components/feedback/ErrorState';
import EmptyState from '../../components/feedback/EmptyState';
import Pagination from '../../components/common/Pagination';
import Button from '../../components/common/Button';
import * as bookingApi from '../../api/booking';
import { extractArray, extractObject, extractMeta } from '../../utils/extract';
import { useAuth } from '../../contexts/AuthContext';

const STATUS_STYLES = {
  pending: {
    border: 'border-l-yellow-400 dark:border-l-yellow-500',
    badge: 'warning',
  },
  confirmed: {
    border: 'border-l-green-400 dark:border-l-green-500',
    badge: 'success',
  },
  completed: {
    border: 'border-l-blue-400 dark:border-l-blue-500',
    badge: 'info',
  },
  cancelled: {
    border: 'border-l-red-400 dark:border-l-red-500',
    badge: 'danger',
  },
};

const FILTER_TABS = [
  { id: '', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'confirmed', label: 'Confirmed' },
  { id: 'completed', label: 'Completed' },
  { id: 'cancelled', label: 'Cancelled' },
];

export default function BookingsPage() {
  const { isStudent } = useAuth();
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading, error } = useQuery({
    queryKey: ['bookings', statusFilter, page],
    queryFn: () => bookingApi.list({ status: statusFilter || undefined, page, per_page: 10 }),
  });

  const rawBookings = extractArray(data);
  const bookings = statusFilter
    ? rawBookings.filter((b) => b?.status?.toLowerCase?.() === statusFilter.toLowerCase())
    : rawBookings;
  const meta = extractMeta(data);

  if (isLoading) return <LoadingSkeleton rows={5} />;
  if (error) return <ErrorState message="Failed to load bookings" />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Bookings"
        description={isStudent ? 'Manage your mentoring sessions' : 'Manage your student bookings'}
      />

      <div className="flex flex-wrap gap-2">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => { setStatusFilter(tab.id); setPage(1); }}
            className={`px-4 py-2 text-sm font-medium rounded-full transition-all duration-200 cursor-pointer ${
              statusFilter === tab.id
                ? 'bg-blue-600 text-white shadow-md dark:bg-blue-500'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {bookings.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No bookings found"
          description={
            statusFilter
              ? `No ${statusFilter} bookings to display`
              : isStudent
              ? 'Browse mentors to book a session'
              : 'Waiting for student bookings'
          }
          action={
            !statusFilter && isStudent ? (
              <Link to="/mentors">
                <Button>Find Mentors</Button>
              </Link>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="space-y-3">
            {bookings.map((b) => {
              const otherParty = isStudent ? b.mentor : b.mentee;
              const style = STATUS_STYLES[b.status] || STATUS_STYLES.pending;
              
              const startDate = new Date(b.starts_at);
              const endDate = new Date(b.ends_at);
              const dateStr = startDate.toLocaleDateString();
              const timeStr = startDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' - ' + endDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

              return (
                <Link key={b.id} to={`/bookings/${b.id}`}>
                  <div
                    className={`bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md hover:border-gray-300 dark:hover:border-gray-600 transition-all duration-200 border-l-4 ${style.border} p-4 cursor-pointer`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 min-w-0">
                        <Avatar
                          src={otherParty?.avatar}
                          name={otherParty?.name}
                          size="md"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-gray-900 dark:text-gray-100 truncate">
                            {otherParty?.name || (isStudent ? 'Mentor' : 'Student')}
                          </p>
                          <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                            <Calendar className="w-3.5 h-3.5" />
                            <span>{dateStr}</span>
                            <span className="text-gray-300 dark:text-gray-600">|</span>
                            <span>{timeStr}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <Badge variant={style.badge}>{b.status}</Badge>
                        <ChevronRight className="w-4 h-4 text-gray-400" />
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>

          {meta?.last_page > 1 && (
            <Pagination
              currentPage={meta.current_page}
              lastPage={meta.last_page}
              total={meta.total}
              onPageChange={setPage}
            />
          )}
        </>
      )}
    </div>
  );
}
