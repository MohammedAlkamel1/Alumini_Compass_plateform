import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  Calendar,
  Clock,
  CheckCircle,
  XCircle,
  Ban,
  Check,
  User,
  ExternalLink,
  FileText,
  RefreshCw,
  Video,
} from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Avatar from '../../components/common/Avatar';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Modal from '../../components/common/Modal';
import LoadingSkeleton from '../../components/feedback/LoadingSkeleton';
import ErrorState from '../../components/feedback/ErrorState';
import Dialog from '../../components/common/Dialog';
import * as bookingApi from '../../api/booking';
import { extractObject } from '../../utils/extract';
import { useAuth } from '../../contexts/AuthContext';

const STATUS_BANNER = {
  pending: {
    bg: 'bg-yellow-50 dark:bg-yellow-900/20',
    border: 'border-yellow-200 dark:border-yellow-800',
    text: 'text-yellow-800 dark:text-yellow-300',
    icon: Clock,
    label: 'Pending',
  },
  confirmed: {
    bg: 'bg-green-50 dark:bg-green-900/20',
    border: 'border-green-200 dark:border-green-800',
    text: 'text-green-800 dark:text-green-300',
    icon: CheckCircle,
    label: 'Confirmed',
  },
  completed: {
    bg: 'bg-blue-50 dark:bg-blue-900/20',
    border: 'border-blue-200 dark:border-blue-800',
    text: 'text-blue-800 dark:text-blue-300',
    icon: CheckCircle,
    label: 'Completed',
  },
  cancelled: {
    bg: 'bg-red-50 dark:bg-red-900/20',
    border: 'border-red-200 dark:border-red-800',
    text: 'text-red-800 dark:text-red-300',
    icon: Ban,
    label: 'Cancelled',
  },
};

export default function BookingDetailPage() {
  const { id } = useParams();
  const { isMentor, isStudent } = useAuth();
  const queryClient = useQueryClient();
  const [confirmAction, setConfirmAction] = useState(null);
  const [showReschedule, setShowReschedule] = useState(false);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleStartTime, setRescheduleStartTime] = useState('');
  const [rescheduleEndTime, setRescheduleEndTime] = useState('');

  const { data, isLoading, error } = useQuery({
    queryKey: ['booking', id],
    queryFn: () => bookingApi.show(id),
  });

  const booking = extractObject(data);

  const mutation = useMutation({
    mutationFn: ({ action }) => {
      const actions = {
        confirm: () => bookingApi.confirm(id),
        cancel: () => bookingApi.cancel(id),
      };
      return actions[action]();
    },
    onSuccess: (_, { action }) => {
      queryClient.invalidateQueries({ queryKey: ['booking', id] });
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      const labels = {
        confirm: 'confirmed',
        cancel: 'cancelled',
      };
      toast.success(`Booking ${labels[action] || action} successfully`);
      setConfirmAction(null);
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Action failed'),
  });

  const rescheduleMutation = useMutation({
    mutationFn: (data) =>
      bookingApi.reschedule(id, {
        starts_at: `${data.date} ${data.start_time}:00`,
        ends_at: `${data.date} ${data.end_time}:00`,
      }),
    onSuccess: () => {
      toast.success('Booking rescheduled successfully');
      setShowReschedule(false);
      setRescheduleDate('');
      setRescheduleStartTime('');
      setRescheduleEndTime('');
      queryClient.invalidateQueries({ queryKey: ['booking', id] });
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Reschedule failed'),
  });

  if (isLoading) return <LoadingSkeleton rows={6} />;
  if (error) return <ErrorState message="Failed to load booking" />;

  const banner = STATUS_BANNER[booking.status] || STATUS_BANNER.pending;
  const BannerIcon = banner.icon;

  const getDialogConfig = () => {
    const configs = {
      confirm: { title: 'Confirm Booking', message: 'Are you sure you want to confirm this booking?', variant: 'primary', confirmText: 'Confirm' },
      cancel: { title: 'Cancel Booking', message: 'Are you sure you want to cancel this booking?', variant: 'danger', confirmText: 'Cancel Booking' },
    };
    return configs[confirmAction] || configs.cancel;
  };

  const dialogConfig = getDialogConfig();
  
  const startDate = booking ? new Date(booking.starts_at) : null;
  const endDate = booking ? new Date(booking.ends_at) : null;
  const dateStr = startDate ? startDate.toLocaleDateString() : '';
  const startTimeStr = startDate ? startDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
  const endTimeStr = endDate ? endDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';

  return (
    <div className="space-y-6">
      <Link
        to="/bookings"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> Back to bookings
      </Link>

      <div className={`rounded-xl border ${banner.bg} ${banner.border} p-6`}>
        <div className="flex items-center gap-3">
          <div className={`p-2.5 rounded-lg ${banner.bg}`}>
            <BannerIcon className={`w-6 h-6 ${banner.text}`} />
          </div>
          <div>
            <h2 className={`text-lg font-bold ${banner.text}`}>{banner.label}</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Booking Details
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card padding="lg">
          <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-4">
            Session Info
          </h3>
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-900/20">
                <Calendar className="w-5 h-5 text-blue-500" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Date</p>
                <p className="font-medium text-gray-900 dark:text-gray-100">{dateStr}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-purple-50 dark:bg-purple-900/20">
                <Clock className="w-5 h-5 text-purple-500" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Time</p>
                <p className="font-medium text-gray-900 dark:text-gray-100">
                  {startTimeStr} - {endTimeStr}
                </p>
              </div>
            </div>
            {startDate && endDate && (
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-green-50 dark:bg-green-900/20">
                  <Clock className="w-5 h-5 text-green-500" />
                </div>
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Duration</p>
                  <p className="font-medium text-gray-900 dark:text-gray-100">
                    {(() => {
                      const diff = (endDate - startDate) / 60000;
                      return `${Math.floor(diff / 60)}h ${diff % 60}m`;
                    })()}
                  </p>
                </div>
              </div>
            )}
          </div>
        </Card>

        <Card padding="lg">
          <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-4">
            Participants
          </h3>
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-900/30">
              <Avatar src={booking.mentee?.avatar} name={booking.mentee?.name} size="md" />
              <div className="min-w-0">
                <p className="text-xs text-gray-500 dark:text-gray-400">Student</p>
                <p className="font-medium text-gray-900 dark:text-gray-100 truncate">
                  {booking.mentee?.name || `Student #${booking.mentee_user_id}`}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-900/30">
              <Avatar src={booking.mentor?.avatar} name={booking.mentor?.name} size="md" />
              <div className="min-w-0">
                <p className="text-xs text-gray-500 dark:text-gray-400">Mentor</p>
                <p className="font-medium text-gray-900 dark:text-gray-100 truncate">
                  {booking.mentor?.name || `Mentor #${booking.mentor_id}`}
                </p>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {booking.agenda && (
        <Card padding="lg">
          <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">
            Notes
          </h3>
          <div className="flex items-start gap-3">
            <FileText className="w-5 h-5 text-gray-400 mt-0.5 shrink-0" />
            <p className="text-sm text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-900/30 p-3 rounded-lg w-full">
              {booking.agenda}
            </p>
          </div>
        </Card>
      )}

      {booking.meeting_link && (
        <Card padding="lg">
          <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">
            Meeting Link
          </h3>
          <a
            href={booking.meeting_link}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 text-sm font-medium transition-colors"
          >
            <ExternalLink className="w-4 h-4" />
            {booking.meeting_link}
          </a>
        </Card>
      )}

      {booking.status === 'pending' && isMentor && (
        <Card padding="lg">
          <div className="flex gap-3">
            <Button onClick={() => setConfirmAction('confirm')} icon={Check} className="flex-1">
              Confirm
            </Button>
            <Button onClick={() => setConfirmAction('cancel')} variant="danger" icon={XCircle} className="flex-1">
              Reject
            </Button>
            <Button onClick={() => setShowReschedule(true)} variant="outline" icon={RefreshCw} className="flex-1">
              Reschedule
            </Button>
          </div>
        </Card>
      )}

      {booking.status === 'confirmed' && isMentor && (
        <Card padding="lg">
          <div className="flex gap-3">
            <Link to={`/video?booking=${id}`} className="flex-1">
              <Button icon={Video} className="w-full">Join Video Session</Button>
            </Link>
            <Button onClick={() => setConfirmAction('cancel')} variant="danger" icon={Ban} className="flex-1">
              Cancel
            </Button>
          </div>
        </Card>
      )}

      {booking.status === 'confirmed' && isStudent && (
        <Card padding="lg">
          <div className="flex gap-3">
            <Link to={`/video?booking=${id}`} className="flex-1">
              <Button icon={Video} className="w-full">Join Video Session</Button>
            </Link>
            <Button onClick={() => setConfirmAction('cancel')} variant="danger" icon={Ban} className="flex-1">
              Cancel
            </Button>
          </div>
        </Card>
      )}

      {booking.status === 'pending' && isStudent && (
        <Card padding="lg">
          <Button onClick={() => setConfirmAction('cancel')} variant="danger" icon={Ban} className="w-full">
            Cancel Request
          </Button>
        </Card>
      )}

      <Modal
        isOpen={showReschedule}
        onClose={() => setShowReschedule(false)}
        title="Reschedule Booking"
      >
        <div className="space-y-4">
          <Input
            label="New Date"
            type="date"
            value={rescheduleDate}
            onChange={(e) => setRescheduleDate(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="New Start Time"
              type="time"
              value={rescheduleStartTime}
              onChange={(e) => setRescheduleStartTime(e.target.value)}
            />
            <Input
              label="New End Time"
              type="time"
              value={rescheduleEndTime}
              onChange={(e) => setRescheduleEndTime(e.target.value)}
            />
          </div>
          <Button
            onClick={() => {
              if (!rescheduleDate || !rescheduleStartTime || !rescheduleEndTime) {
                toast.error('Please fill in all fields');
                return;
              }
              rescheduleMutation.mutate({
                date: rescheduleDate,
                start_time: rescheduleStartTime,
                end_time: rescheduleEndTime,
              });
            }}
            loading={rescheduleMutation.isPending}
            className="w-full"
            icon={RefreshCw}
          >
            Confirm Reschedule
          </Button>
        </div>
      </Modal>

      <Dialog
        isOpen={!!confirmAction}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => mutation.mutate({ action: confirmAction })}
        loading={mutation.isPending}
        title={dialogConfig.title}
        message={dialogConfig.message}
        confirmText={dialogConfig.confirmText}
        variant={dialogConfig.variant}
      />
    </div>
  );
}
