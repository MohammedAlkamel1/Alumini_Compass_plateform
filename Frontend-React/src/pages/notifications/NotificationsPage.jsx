import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { formatDistanceToNow, format } from 'date-fns';
import toast from 'react-hot-toast';
import {
  Bell,
  CheckCheck,
  Calendar,
  Sparkles,
  FileText,
  UserCheck,
  Settings,
  MessageSquare,
  Trash2,
  Check,
} from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import LoadingSkeleton from '../../components/feedback/LoadingSkeleton';
import ErrorState from '../../components/feedback/ErrorState';
import EmptyState from '../../components/feedback/EmptyState';
import Pagination from '../../components/common/Pagination';
import * as notificationApi from '../../api/notification';
import { extractArray, extractMeta } from '../../utils/extract';

const TYPE_ICONS = {
  booking:        Calendar,
  recommendation: Sparkles,
  cv:             FileText,
  mentor:         UserCheck,
  message:        MessageSquare,
  system:         Settings,
  default:        Bell,
};

const TYPE_COLORS = {
  booking:        'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400',
  recommendation: 'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400',
  cv:             'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400',
  mentor:         'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400',
  message:        'bg-indigo-100 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400',
  system:         'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400',
  default:        'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400',
};

const FILTERS = [
  { key: 'all',    label: 'All' },
  { key: 'unread', label: 'Unread' },
  { key: 'read',   label: 'Read' },
];

function NotificationCard({ notification, onRead, onDelete }) {
  const navigate  = useNavigate();
  const Icon      = TYPE_ICONS[notification.type] || TYPE_ICONS.default;
  const colorClass = TYPE_COLORS[notification.type] || TYPE_COLORS.default;
  const isUnread  = !notification.is_read;

  const getTargetUrl = () => {
    const url = notification.data?.url;
    if (!url) return null;
    const messageId = notification.data?.message_id;
    if (!messageId) return url;
    const separator = url.includes('?') ? '&' : '?';
    return `${url}${separator}message_id=${encodeURIComponent(messageId)}`;
  };

  const handleClick = () => {
    if (isUnread) onRead(notification.id);
    const targetUrl = getTargetUrl();
    if (targetUrl) navigate(targetUrl);
  };

  return (
    <Card
      padding="md"
      className={`relative transition-all hover:shadow-md group ${
        isUnread
          ? 'bg-blue-50/50 dark:bg-blue-900/10 border-l-4 border-l-blue-500'
          : 'border-l-4 border-l-transparent'
      }`}
    >
      <div className="flex items-start gap-3">
        <div className={`flex-shrink-0 p-2 rounded-lg ${colorClass}`}>
          <Icon className="w-4 h-4" />
        </div>
        <div
          className={`flex-1 min-w-0 ${notification.data?.url ? 'cursor-pointer' : ''}`}
          onClick={notification.data?.url || isUnread ? handleClick : undefined}
        >
          <div className="flex items-start justify-between gap-2">
            <p
              className={`text-sm ${
                isUnread
                  ? 'font-semibold text-gray-900 dark:text-gray-100'
                  : 'text-gray-700 dark:text-gray-300'
              }`}
            >
              {notification.title}
            </p>
            <div className="flex items-center gap-1 flex-shrink-0">
              {isUnread && (
                <span className="w-2 h-2 mt-1 rounded-full bg-blue-500" />
              )}
            </div>
          </div>
          {notification.body && (
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">
              {notification.body}
            </p>
          )}
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1.5">
            {notification.created_at
              ? `${formatDistanceToNow(new Date(notification.created_at), { addSuffix: true })} · ${format(new Date(notification.created_at), 'MMM d, yyyy HH:mm')}`
              : ''}
          </p>
        </div>

        {/* Action buttons */}
        <div className="flex-shrink-0 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {isUnread && (
            <button
              onClick={(e) => { e.stopPropagation(); onRead(notification.id); }}
              title="Mark as read"
              className="p-1.5 rounded-md text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            onClick={(e) => { e.stopPropagation(); onDelete(notification.id); }}
            title="Delete"
            className="p-1.5 rounded-md text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </Card>
  );
}

export default function NotificationsPage() {
  const queryClient = useQueryClient();
  const [page,   setPage]   = useState(1);
  const [filter, setFilter] = useState('all');

  const handleFilterChange = (newFilter) => {
    setFilter(newFilter);
    setPage(1);
  };

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['notifications', 'page', page, filter],
    queryFn:  () => notificationApi.list({ page, per_page: 15, filter }),
    staleTime: 30_000,
  });

  const notifs      = extractArray(data);
  const meta        = extractMeta(data);
  const unreadCount = notifs.filter((n) => !n.is_read).length;

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
    queryClient.invalidateQueries({ queryKey: ['notifications-unread-count'] });
  };

  const markReadMutation = useMutation({
    mutationFn: (id) => notificationApi.markAsRead(id),
    onSuccess: invalidate,
    onError:   () => toast.error('Failed to mark as read'),
  });

  const markAllReadMutation = useMutation({
    mutationFn: () => notificationApi.markAllAsRead(),
    onSuccess: () => {
      invalidate();
      toast.success('All notifications marked as read');
    },
    onError: () => toast.error('Failed to mark all as read'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => notificationApi.deleteNotification(id),
    onSuccess: invalidate,
    onError:   () => toast.error('Failed to delete notification'),
  });

  // Unread count from dedicated endpoint for the badge in the header
  const { data: unreadData } = useQuery({
    queryKey: ['notifications-unread-count'],
    queryFn:  () => notificationApi.unreadCount(),
    staleTime: 30_000,
  });
  const totalUnread = unreadData?.data?.data?.unread_count ?? 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        description="Stay updated with your activity"
        actions={
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="sm"
              icon={CheckCheck}
              onClick={() => markAllReadMutation.mutate()}
              disabled={totalUnread === 0 || markAllReadMutation.isPending}
              loading={markAllReadMutation.isPending}
            >
              Mark All Read
            </Button>
          </div>
        }
      />

      {/* Filter Tabs */}
      <div className="flex gap-1 border-b border-gray-200 dark:border-gray-700 overflow-x-auto">
        {FILTERS.map(({ key, label }) => {
          const isActive = filter === key;
          return (
            <button
              key={key}
              onClick={() => handleFilterChange(key)}
              className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
                  : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
              }`}
            >
              {key === 'all' && <Bell className="w-4 h-4" />}
              {label}
              {key === 'all' && totalUnread > 0 && (
                <span className="ml-1 inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-bold bg-blue-500 text-white">
                  {totalUnread > 99 ? '99+' : totalUnread}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {isLoading ? (
        <LoadingSkeleton rows={5} />
      ) : error ? (
        <ErrorState
          message="Failed to load notifications"
          onRetry={refetch}
        />
      ) : notifs.length === 0 ? (
        <EmptyState
          title={filter === 'unread' ? 'No unread notifications' : filter === 'read' ? 'No read notifications' : 'No notifications'}
          description={filter === 'all' ? "You're all caught up!" : `No ${filter} notifications at this time.`}
          icon={Bell}
        />
      ) : (
        <>
          <div className="space-y-2">
            {notifs.map((n) => (
              <NotificationCard
                key={n.id}
                notification={n}
                onRead={(id) => markReadMutation.mutate(id)}
                onDelete={(id) => deleteMutation.mutate(id)}
              />
            ))}
          </div>
          {meta?.last_page > 1 && (
            <div className="flex items-center justify-between pt-4">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Page {meta.current_page} of {meta.last_page}
                {meta.total ? ` (${meta.total} total)` : ''}
              </p>
              <Pagination
                currentPage={meta.current_page}
                lastPage={meta.last_page}
                total={meta.total}
                onPageChange={setPage}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}
