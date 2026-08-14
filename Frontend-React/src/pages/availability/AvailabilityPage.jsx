import { useState, useMemo, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import toast from 'react-hot-toast';
import {
  Calendar,
  Clock,
  Plus,
  RotateCcw,
  Pencil,
  Power,
  Trash2,
  Users,
  CheckCircle2,
  AlertCircle,
  BookOpen,
  TrendingUp,
  Globe,
  Loader2,
  CalendarX,
  UserCheck,
  Timer,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import * as mentorApi from '../../api/mentor';
import { extractArray } from '../../utils/extract';
import Modal from '../../components/common/Modal';

// ─── Constants ───────────────────────────────────────────────────────────────

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const DAY_SHORT = { Monday: 'Mon', Tuesday: 'Tue', Wednesday: 'Wed', Thursday: 'Thu', Friday: 'Fri', Saturday: 'Sat', Sunday: 'Sun' };
const DAY_NUMBER = { Monday: 1, Tuesday: 2, Wednesday: 3, Thursday: 4, Friday: 5, Saturday: 6, Sunday: 0 };

const TIME_ZONES = [
  'UTC', 'Asia/Jerusalem', 'Asia/Riyadh', 'Asia/Dubai', 'Asia/Kolkata',
  'Europe/London', 'Europe/Paris', 'America/New_York', 'America/Chicago',
  'America/Los_Angeles', 'Asia/Tokyo', 'Australia/Sydney',
];

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'available', label: 'Available' },
  { id: 'disabled', label: 'Disabled' },
  { id: 'recurring', label: 'Recurring' },
];

// ─── Yup Schema ──────────────────────────────────────────────────────────────

const slotSchema = yup.object({
  day: yup.string().required('Day is required'),
  start: yup
    .string()
    .required('Start time is required')
    .matches(/^\d{2}:\d{2}$/, 'Invalid time format'),
  end: yup
    .string()
    .required('End time is required')
    .matches(/^\d{2}:\d{2}$/, 'Invalid time format')
    .test('end-after-start', 'End time must be after start time', function (end) {
      const { start } = this.parent;
      if (!start || !end) return true;
      return end > start;
    }),
  timezone: yup.string().required('Timezone is required'),
  recurring: yup.boolean(),
  max_bookings: yup.number().integer().min(1).max(20).optional(),
});

// ─── Helpers ─────────────────────────────────────────────────────────────────

function fmt(time) {
  return time ? time.slice(0, 5) : '--:--';
}

function getStatusConfig(isActive, hasBooking) {
  if (hasBooking) return { label: 'Booked', color: 'blue', dot: '#3b82f6', bg: 'rgba(59,130,246,.12)', border: 'rgba(59,130,246,.3)' };
  if (!isActive) return { label: 'Disabled', color: 'red', dot: '#ef4444', bg: 'rgba(239,68,68,.1)', border: 'rgba(239,68,68,.25)' };
  return { label: 'Available', color: 'green', dot: '#22c55e', bg: 'rgba(34,197,94,.12)', border: 'rgba(34,197,94,.3)' };
}

function isTodayOrUpcoming(booking) {
  const now = new Date();
  const start = new Date(booking.starts_at);
  return start >= now;
}

function isToday(dateStr) {
  const d = new Date(dateStr);
  const now = new Date();
  return d.toDateString() === now.toDateString();
}

function getCurrentDayName() {
  return DAYS[new Date().getDay() === 0 ? 6 : new Date().getDay() - 1];
}

function detectOverlap(slots, newSlot, excludeIndex = -1) {
  const toMinutes = (t) => {
    const [h, m] = t.split(':').map(Number);
    return h * 60 + m;
  };
  const newStart = toMinutes(newSlot.start);
  const newEnd = toMinutes(newSlot.end);

  return slots.some((slot, i) => {
    if (i === excludeIndex) return false;
    if (slot.day !== newSlot.day) return false;
    const s = toMinutes(slot.start.slice(0, 5));
    const e = toMinutes(slot.end.slice(0, 5));
    return newStart < e && newEnd > s;
  });
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatCard({ icon: Icon, label, value, color, trend }) {
  const colors = {
    blue: 'from-blue-500/10 to-blue-600/5 border-blue-500/20 text-blue-400',
    green: 'from-emerald-500/10 to-emerald-600/5 border-emerald-500/20 text-emerald-400',
    purple: 'from-purple-500/10 to-purple-600/5 border-purple-500/20 text-purple-400',
    amber: 'from-amber-500/10 to-amber-600/5 border-amber-500/20 text-amber-400',
  };
  return (
    <div className={`avail-stat-card bg-gradient-to-br ${colors[color]} border rounded-xl p-4 flex items-start gap-3`}>
      <div className={`p-2 rounded-lg bg-white/10 ${colors[color].split(' ').find(c => c.startsWith('text-'))}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-gray-500 dark:text-gray-400 font-medium uppercase tracking-wide">{label}</p>
        <p className="text-2xl font-bold text-gray-900 dark:text-white mt-0.5">{value}</p>
        {trend && <p className="text-xs text-gray-400 mt-0.5">{trend}</p>}
      </div>
    </div>
  );
}

function SlotChip({ slot, bookingsMap, onEdit, onToggle, onDelete, isTogglingId, isDeletingId }) {
  const booking = bookingsMap[slot.id];
  const status = getStatusConfig(slot.is_active, !!booking);
  const isBooked = !!booking;
  const isProcessing = isTogglingId === slot.id || isDeletingId === slot.id;

  return (
    <div
      className="avail-slot-chip group relative rounded-lg p-2.5 transition-all duration-200 border text-xs"
      style={{ background: status.bg, borderColor: status.border }}
    >
      {/* Status dot */}
      <span
        className="absolute top-2 right-2 w-2 h-2 rounded-full"
        style={{ background: status.dot }}
        title={status.label}
      />

      <p className="font-semibold text-gray-800 dark:text-gray-100 pr-3">
        {fmt(slot.start)} – {fmt(slot.end)}
      </p>

      {slot.recurring && (
        <span className="inline-flex items-center gap-1 text-gray-400 mt-0.5">
          <RotateCcw className="w-2.5 h-2.5" /> weekly
        </span>
      )}

      {isBooked && (
        <p className="text-blue-600 dark:text-blue-400 font-medium mt-1 flex items-center gap-1">
          <UserCheck className="w-3 h-3" />
          {booking.mentee?.name || 'Student'}
        </p>
      )}

      {/* Actions — visible on hover */}
      <div className="avail-slot-actions absolute inset-0 rounded-lg bg-gray-900/80 flex items-center justify-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
        {isProcessing ? (
          <Loader2 className="w-4 h-4 animate-spin text-white" />
        ) : (
          <>
            {!isBooked && (
              <button
                onClick={() => onEdit(slot)}
                className="p-1.5 rounded-md bg-white/15 hover:bg-blue-500 text-white transition-colors cursor-pointer"
                title="Edit"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              onClick={() => onToggle(slot)}
              className={`p-1.5 rounded-md text-white transition-colors cursor-pointer ${slot.is_active ? 'bg-white/15 hover:bg-amber-500' : 'bg-white/15 hover:bg-green-500'}`}
              title={slot.is_active ? 'Disable' : 'Enable'}
            >
              <Power className="w-3.5 h-3.5" />
            </button>
            {!isBooked && (
              <button
                onClick={() => onDelete(slot)}
                className="p-1.5 rounded-md bg-white/15 hover:bg-red-500 text-white transition-colors cursor-pointer"
                title="Delete"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function WeeklyCalendar({ slots, bookingsMap, onEdit, onToggle, onDelete, onAddForDay, isTogglingId, isDeletingId }) {
  const grouped = useMemo(() => {
    const g = {};
    DAYS.forEach((d) => (g[d] = []));
    (slots || []).forEach((slot) => {
      if (g[slot.day]) g[slot.day].push(slot);
    });
    return g;
  }, [slots]);

  const today = getCurrentDayName();

  return (
    <div className="avail-calendar-grid">
      {DAYS.map((day) => {
        const isCurrentDay = day === today;
        return (
          <div key={day} className={`avail-day-col ${isCurrentDay ? 'avail-day-today' : ''}`}>
            <div className="avail-day-header">
              <span className="avail-day-name">{DAY_SHORT[day]}</span>
              {isCurrentDay && <span className="avail-today-badge">Today</span>}
              <button
                className="avail-day-add-btn"
                onClick={() => onAddForDay(day)}
                title={`Add slot for ${day}`}
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
            <div className="avail-day-slots">
              {grouped[day].length === 0 ? (
                <div className="avail-empty-day">
                  <CalendarX className="w-4 h-4 text-gray-300 dark:text-gray-600 mx-auto mb-1" />
                  <span className="text-gray-300 dark:text-gray-600 text-xs">No slots</span>
                </div>
              ) : (
                grouped[day].map((slot) => (
                  <SlotChip
                    key={slot.id}
                    slot={slot}
                    bookingsMap={bookingsMap}
                    onEdit={onEdit}
                    onToggle={onToggle}
                    onDelete={onDelete}
                    isTogglingId={isTogglingId}
                    isDeletingId={isDeletingId}
                  />
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function BookingCard({ booking }) {
  const statusColors = {
    pending: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    confirmed: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    completed: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
    cancelled: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  };

  const start = new Date(booking.starts_at);
  const end = new Date(booking.ends_at);

  return (
    <div className="flex items-start gap-3 p-3 rounded-xl bg-gray-50 dark:bg-gray-700/40 border border-gray-100 dark:border-gray-700 hover:border-blue-200 dark:hover:border-blue-800 transition-colors">
      <div className="flex-shrink-0 w-9 h-9 rounded-lg bg-blue-500/10 flex items-center justify-center">
        {booking.mentee?.avatar_url ? (
          <img src={booking.mentee.avatar_url} alt="" className="w-9 h-9 rounded-lg object-cover" />
        ) : (
          <span className="text-blue-600 dark:text-blue-400 font-bold text-sm">
            {booking.mentee?.name?.[0] || '?'}
          </span>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">
          {booking.mentee?.name || 'Unknown Student'}
        </p>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
          {start.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}
          {' · '}
          {start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          {' – '}
          {end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </p>
      </div>
      <span className={`shrink-0 text-xs font-semibold px-2 py-0.5 rounded-full ${statusColors[booking.status] || statusColors.pending}`}>
        {booking.status}
      </span>
    </div>
  );
}

function DeleteConfirmDialog({ isOpen, onClose, onConfirm, isLoading }) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Delete Slot" size="sm">
      <div className="space-y-4">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-full bg-red-100 dark:bg-red-900/30">
            <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400" />
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-300 pt-1">
            Are you sure you want to delete this availability slot? This action cannot be undone.
          </p>
        </div>
        <div className="flex gap-2 justify-end pt-1">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={isLoading}
            className="px-4 py-2 text-sm rounded-lg bg-red-600 hover:bg-red-700 text-white cursor-pointer transition-colors disabled:opacity-50 flex items-center gap-1.5"
          >
            {isLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Delete
          </button>
        </div>
      </div>
    </Modal>
  );
}

function SlotFormModal({ isOpen, onClose, editingSlot, slots, onSave, isSaving }) {
  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm({
    resolver: yupResolver(slotSchema),
    defaultValues: {
      day: 'Monday',
      start: '09:00',
      end: '10:00',
      timezone: 'UTC',
      recurring: true,
      max_bookings: 1,
    },
  });

  // Prefill when editing
  useMemo(() => {
    if (isOpen && editingSlot) {
      setValue('day', editingSlot.day);
      setValue('start', editingSlot.start?.slice(0, 5));
      setValue('end', editingSlot.end?.slice(0, 5));
      setValue('timezone', editingSlot.timezone || 'UTC');
      setValue('recurring', editingSlot.recurring ?? true);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, editingSlot]);

  const watchStart = watch('start');
  const watchEnd = watch('end');
  const watchDay = watch('day');

  // Validate overlap in real-time (but do not block submission — server side is truth)
  const overlapWarning = useMemo(() => {
    if (!watchStart || !watchEnd || watchStart >= watchEnd) return false;
    const editIndex = editingSlot ? slots.findIndex((s) => s.id === editingSlot.id) : -1;
    return detectOverlap(slots, { day: watchDay, start: watchStart, end: watchEnd }, editIndex);
  }, [watchStart, watchEnd, watchDay, slots, editingSlot]);

  const handleClose = useCallback(() => {
    onClose();
    setTimeout(() => reset({
      day: 'Monday', start: '09:00', end: '10:00', timezone: 'UTC', recurring: true, max_bookings: 1,
    }), 200);
  }, [onClose, reset]);

  const onSubmit = (data) => {
    if (data.start >= data.end) {
      toast.error('End time must be after start time');
      return;
    }
    onSave(data);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={editingSlot ? 'Edit Time Slot' : 'Add New Time Slot'}
      size="md"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* Day */}
        <div>
          <label className="avail-form-label">Day of Week</label>
          <select className="avail-form-select" {...register('day')}>
            {DAYS.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
          {errors.day && <p className="avail-form-error">{errors.day.message}</p>}
        </div>

        {/* Times */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="avail-form-label">Start Time</label>
            <input type="time" className="avail-form-input" {...register('start')} />
            {errors.start && <p className="avail-form-error">{errors.start.message}</p>}
          </div>
          <div>
            <label className="avail-form-label">End Time</label>
            <input type="time" className="avail-form-input" {...register('end')} />
            {errors.end && <p className="avail-form-error">{errors.end.message}</p>}
          </div>
        </div>

        {/* Overlap warning */}
        {overlapWarning && (
          <div className="flex items-center gap-2 p-2.5 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-400 text-xs">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            This slot overlaps with an existing slot on {watchDay}.
          </div>
        )}

        {/* Timezone */}
        <div>
          <label className="avail-form-label">
            <Globe className="w-3.5 h-3.5 inline mr-1" />
            Timezone
          </label>
          <select className="avail-form-select" {...register('timezone')}>
            {TIME_ZONES.map((tz) => (
              <option key={tz} value={tz}>{tz}</option>
            ))}
          </select>
          {errors.timezone && <p className="avail-form-error">{errors.timezone.message}</p>}
        </div>

        {/* Recurring */}
        <label className="flex items-center gap-2.5 cursor-pointer group">
          <input
            type="checkbox"
            {...register('recurring')}
            className="w-4 h-4 rounded border-gray-300 dark:border-gray-600 text-blue-600 focus:ring-blue-500 cursor-pointer"
          />
          <span className="text-sm text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
            <RotateCcw className="w-3.5 h-3.5 text-blue-500" />
            Repeat every week
          </span>
        </label>

        {/* Actions */}
        <div className="flex gap-2 pt-2">
          <button
            type="button"
            onClick={handleClose}
            className="flex-1 px-4 py-2.5 text-sm rounded-lg border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="flex-1 px-4 py-2.5 text-sm rounded-lg bg-blue-600 hover:bg-blue-700 text-white cursor-pointer transition-colors font-medium disabled:opacity-50 flex items-center justify-center gap-1.5"
          >
            {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {editingSlot ? 'Update Slot' : 'Save Slot'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ─── Legend ──────────────────────────────────────────────────────────────────

function Legend() {
  return (
    <div className="flex flex-wrap gap-3 text-xs text-gray-500 dark:text-gray-400">
      {[
        { dot: '#22c55e', label: 'Available' },
        { dot: '#3b82f6', label: 'Booked' },
        { dot: '#ef4444', label: 'Disabled' },
      ].map(({ dot, label }) => (
        <span key={label} className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ background: dot }} />
          {label}
        </span>
      ))}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function AvailabilityPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const mentorId = user?.mentor_profile?.id || user?.id;

  // UI state
  const [showForm, setShowForm] = useState(false);
  const [editingSlot, setEditingSlot] = useState(null);
  const [deletingSlot, setDeletingSlot] = useState(null);
  const [activeFilter, setActiveFilter] = useState('all');
  const [isTogglingId, setIsTogglingId] = useState(null);
  const [isDeletingId, setIsDeletingId] = useState(null);

  // ── Data fetching ──
  const {
    data: availData,
    isLoading: availLoading,
    error: availError,
  } = useQuery({
    queryKey: ['mentor-my-availability'],
    queryFn: () => mentorApi.getMyAvailability(),
    staleTime: 30_000,
  });

  const {
    data: bookingsData,
    isLoading: bookingsLoading,
  } = useQuery({
    queryKey: ['mentor-my-bookings'],
    queryFn: () => mentorApi.getMyBookings(),
    staleTime: 30_000,
  });

  const slots = extractArray(availData);
  const bookings = extractArray(bookingsData);

  // Map slot IDs to their active bookings for quick lookup in calendar
  const bookingsMap = useMemo(() => {
    const map = {};
    bookings.forEach((b) => {
      if (['pending', 'confirmed'].includes(b.status)) {
        // We don't have slot_id in booking, so we match by day+time overlap
        // This is a best-effort display match
        slots.forEach((slot) => {
          const bookingDay = new Date(b.starts_at).getDay();
          const slotDayNum = DAY_NUMBER[slot.day];
          const bStart = new Date(b.starts_at).toTimeString().slice(0, 5);
          const bEnd = new Date(b.ends_at).toTimeString().slice(0, 5);
          if (bookingDay === slotDayNum && bStart >= slot.start.slice(0, 5) && bEnd <= slot.end.slice(0, 5)) {
            map[slot.id] = b;
          }
        });
      }
    });
    return map;
  }, [bookings, slots]);

  // Filtered slot list
  const filteredSlots = useMemo(() => {
    switch (activeFilter) {
      case 'available': return slots.filter((s) => s.is_active);
      case 'disabled': return slots.filter((s) => !s.is_active);
      case 'recurring': return slots.filter((s) => s.recurring);
      default: return slots;
    }
  }, [slots, activeFilter]);

  // Stats
  const stats = useMemo(() => {
    const todayBookings = bookings.filter((b) => isToday(b.starts_at) && ['pending', 'confirmed'].includes(b.status));
    const upcoming = bookings.filter((b) => isTodayOrUpcoming(b) && ['pending', 'confirmed'].includes(b.status));
    const pending = bookings.filter((b) => b.status === 'pending');
    const completedToday = bookings.filter((b) => isToday(b.starts_at) && b.status === 'completed');
    return {
      todayBookings: todayBookings.length,
      upcomingSessions: upcoming.length,
      pendingRequests: pending.length,
      completedToday: completedToday.length,
      totalSlots: slots.length,
      activeSlots: slots.filter((s) => s.is_active).length,
      bookedHours: bookings
        .filter((b) => b.status !== 'cancelled')
        .reduce((acc, b) => {
          const diff = (new Date(b.ends_at) - new Date(b.starts_at)) / 3_600_000;
          return acc + diff;
        }, 0)
        .toFixed(1),
    };
  }, [bookings, slots]);

  // Upcoming bookings for side panel
  const upcomingBookings = useMemo(() => {
    const now = new Date();
    return bookings
      .filter((b) => new Date(b.starts_at) >= now && ['pending', 'confirmed'].includes(b.status))
      .sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at))
      .slice(0, 5);
  }, [bookings]);

  const todayBookingsList = useMemo(() => {
    return bookings
      .filter((b) => isToday(b.starts_at) && ['pending', 'confirmed', 'completed'].includes(b.status))
      .sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at));
  }, [bookings]);

  // ── Mutations ──
  const saveMutation = useMutation({
    mutationFn: (formData) => {
      const editIndex = editingSlot ? slots.findIndex((s) => s.id === editingSlot.id) : -1;
      let updatedSlots;
      if (editingSlot) {
        updatedSlots = slots.map((s, i) => {
          if (i === editIndex) {
            return {
              day: formData.day,
              start: formData.start + ':00',
              end: formData.end + ':00',
              timezone: formData.timezone,
              recurring: formData.recurring,
              is_active: s.is_active,
            };
          }
          return { day: s.day, start: s.start, end: s.end, timezone: s.timezone, recurring: s.recurring, is_active: s.is_active };
        });
      } else {
        updatedSlots = [
          ...slots.map((s) => ({ day: s.day, start: s.start, end: s.end, timezone: s.timezone, recurring: s.recurring, is_active: s.is_active })),
          { day: formData.day, start: formData.start + ':00', end: formData.end + ':00', timezone: formData.timezone, recurring: formData.recurring, is_active: true },
        ];
      }
      return mentorApi.updateAvailability({ slots: updatedSlots });
    },
    onSuccess: () => {
      toast.success(editingSlot ? 'Slot updated!' : 'Slot added!');
      queryClient.invalidateQueries({ queryKey: ['mentor-my-availability'] });
      queryClient.invalidateQueries({ queryKey: ['mentor-availability', mentorId] });
      setShowForm(false);
      setEditingSlot(null);
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Failed to save slot');
    },
  });

  const toggleMutation = useMutation({
    mutationFn: (slot) => mentorApi.toggleAvailabilitySlot(slot.id),
    onMutate: (slot) => setIsTogglingId(slot.id),
    onSuccess: (_, slot) => {
      toast.success(slot.is_active ? 'Slot disabled' : 'Slot enabled');
      queryClient.invalidateQueries({ queryKey: ['mentor-my-availability'] });
      queryClient.invalidateQueries({ queryKey: ['mentor-availability', mentorId] });
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Failed to toggle slot');
    },
    onSettled: () => setIsTogglingId(null),
  });

  const deleteMutation = useMutation({
    mutationFn: (slot) => mentorApi.deleteAvailabilitySlot(slot.id),
    onMutate: (slot) => setIsDeletingId(slot.id),
    onSuccess: () => {
      toast.success('Slot deleted');
      queryClient.invalidateQueries({ queryKey: ['mentor-my-availability'] });
      queryClient.invalidateQueries({ queryKey: ['mentor-availability', mentorId] });
      setDeletingSlot(null);
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Failed to delete slot');
    },
    onSettled: () => setIsDeletingId(null),
  });

  // ── Handlers ──
  const openAdd = useCallback((day) => {
    setEditingSlot(null);
    setShowForm(true);
    if (day) {
      // defer so form mounts first
      setTimeout(() => {}, 0);
    }
  }, []);

  const openEdit = useCallback((slot) => {
    setEditingSlot(slot);
    setShowForm(true);
  }, []);

  const handleToggle = useCallback((slot) => {
    if (bookingsMap[slot.id]) {
      toast.error('Cannot disable a slot with an active booking');
      return;
    }
    toggleMutation.mutate(slot);
  }, [bookingsMap, toggleMutation]);

  const handleDeleteRequest = useCallback((slot) => {
    if (bookingsMap[slot.id]) {
      toast.error('Cannot delete a slot with an active booking');
      return;
    }
    setDeletingSlot(slot);
  }, [bookingsMap]);

  const handleDeleteConfirm = useCallback(() => {
    if (deletingSlot) deleteMutation.mutate(deletingSlot);
  }, [deletingSlot, deleteMutation]);

  // ── Loading / Error ──
  if (availLoading || bookingsLoading) {
    return (
      <div className="avail-page">
        <div className="avail-loading">
          <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-3">Loading your schedule…</p>
        </div>
      </div>
    );
  }

  if (availError) {
    return (
      <div className="avail-page">
        <div className="avail-error-state">
          <AlertCircle className="w-10 h-10 text-red-400 mx-auto mb-3" />
          <p className="text-gray-900 dark:text-white font-semibold">Failed to load availability</p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{availError?.message || 'Please try again.'}</p>
          <button
            onClick={() => queryClient.invalidateQueries({ queryKey: ['mentor-my-availability'] })}
            className="mt-4 px-4 py-2 text-sm rounded-lg bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  // ── Render ──
  return (
    <>
      <AvailabilityStyles />

      <div className="avail-page">
        {/* ── Header ── */}
        <div className="avail-header">
          <div>
            <h1 className="avail-title">
              <Calendar className="w-6 h-6 text-blue-500" />
              Availability Manager
            </h1>
            <p className="avail-subtitle">Manage your weekly schedule and session bookings</p>
          </div>
          <div className="avail-header-actions">
            <button
              onClick={() => openAdd()}
              className="avail-btn-primary"
            >
              <Plus className="w-4 h-4" />
              Add Time Slot
            </button>
          </div>
        </div>

        {/* ── Quick Stats ── */}
        <div className="avail-stats-grid">
          <StatCard icon={Calendar} label="Available Today" value={stats.activeSlots} color="green" trend={`${stats.totalSlots} total slots`} />
          <StatCard icon={BookOpen} label="Available This Week" value={stats.activeSlots} color="blue" trend="Active slots" />
          <StatCard icon={Users} label="Total Sessions" value={bookings.length} color="purple" trend={`${stats.upcomingSessions} upcoming`} />
          <StatCard icon={Timer} label="Booked Hours" value={`${stats.bookedHours}h`} color="amber" trend="All time" />
        </div>

        {/* ── Main Layout ── */}
        <div className="avail-main-layout">
          {/* ── Left: Calendar ── */}
          <div className="avail-calendar-section">
            {/* Filters */}
            <div className="avail-section-header">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-blue-500" />
                <h2 className="avail-section-title">Weekly Schedule</h2>
              </div>
              <div className="avail-filter-tabs">
                {FILTERS.map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setActiveFilter(f.id)}
                    className={`avail-filter-tab ${activeFilter === f.id ? 'avail-filter-active' : ''}`}
                  >
                    {f.label}
                    {f.id !== 'all' && (
                      <span className="avail-filter-count">
                        {f.id === 'available' && slots.filter((s) => s.is_active).length}
                        {f.id === 'disabled' && slots.filter((s) => !s.is_active).length}
                        {f.id === 'recurring' && slots.filter((s) => s.recurring).length}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="avail-calendar-card">
              <Legend />
              <div className="mt-4">
                <WeeklyCalendar
                  slots={filteredSlots}
                  bookingsMap={bookingsMap}
                  onEdit={openEdit}
                  onToggle={handleToggle}
                  onDelete={handleDeleteRequest}
                  onAddForDay={(day) => {
                    openAdd(day);
                  }}
                  isTogglingId={isTogglingId}
                  isDeletingId={isDeletingId}
                />
              </div>
            </div>

            {/* Slot list */}
            <div className="avail-slot-list-section">
              <div className="avail-section-header">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-blue-500" />
                  <h2 className="avail-section-title">All Slots</h2>
                  <span className="avail-count-badge">{filteredSlots.length}</span>
                </div>
              </div>

              {filteredSlots.length === 0 ? (
                <div className="avail-empty-card">
                  <Clock className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
                  <p className="text-gray-600 dark:text-gray-400 font-medium">No availability set</p>
                  <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">Add your first time slot to start receiving bookings.</p>
                  <button onClick={() => openAdd()} className="avail-btn-primary mt-4">
                    <Plus className="w-4 h-4" /> Add Slot
                  </button>
                </div>
              ) : (
                <div className="avail-slot-list">
                  {filteredSlots.map((slot) => {
                    const booking = bookingsMap[slot.id];
                    const status = getStatusConfig(slot.is_active, !!booking);
                    return (
                      <div key={slot.id} className="avail-slot-row">
                        <div className="flex items-center gap-3">
                          <span
                            className="w-3 h-3 rounded-full shrink-0"
                            style={{ background: status.dot }}
                          />
                          <div>
                            <p className="text-sm font-semibold text-gray-900 dark:text-white">
                              {slot.day}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                              {fmt(slot.start)} – {fmt(slot.end)}
                              {slot.recurring && (
                                <span className="ml-2 text-blue-500 dark:text-blue-400 inline-flex items-center gap-0.5">
                                  <RotateCcw className="w-2.5 h-2.5" /> weekly
                                </span>
                              )}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <span className={`avail-status-badge avail-status-${status.color}`}>{status.label}</span>
                          {!booking && (
                            <button
                              onClick={() => openEdit(slot)}
                              className="avail-icon-btn"
                              title="Edit"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            onClick={() => handleToggle(slot)}
                            disabled={isTogglingId === slot.id}
                            className={`avail-icon-btn ${slot.is_active ? 'hover:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/20' : 'hover:text-green-500 hover:bg-green-50 dark:hover:bg-green-900/20'}`}
                            title={slot.is_active ? 'Disable' : 'Enable'}
                          >
                            {isTogglingId === slot.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Power className="w-3.5 h-3.5" />
                            )}
                          </button>
                          {!booking && (
                            <button
                              onClick={() => handleDeleteRequest(slot)}
                              disabled={isDeletingId === slot.id}
                              className="avail-icon-btn hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
                              title="Delete"
                            >
                              {isDeletingId === slot.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Trash2 className="w-3.5 h-3.5" />
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* ── Right: Side Panel ── */}
          <div className="avail-sidebar">
            {/* Today's sessions */}
            <div className="avail-panel">
              <div className="avail-panel-header">
                <CheckCircle2 className="w-4 h-4 text-green-500" />
                <span>Today's Sessions</span>
                <span className="avail-count-badge ml-auto">{stats.todayBookings}</span>
              </div>
              <div className="avail-panel-body">
                {todayBookingsList.length === 0 ? (
                  <p className="text-xs text-gray-400 dark:text-gray-500 text-center py-3">No sessions today</p>
                ) : (
                  todayBookingsList.map((b) => <BookingCard key={b.id} booking={b} />)
                )}
              </div>
            </div>

            {/* Upcoming sessions */}
            <div className="avail-panel">
              <div className="avail-panel-header">
                <TrendingUp className="w-4 h-4 text-blue-500" />
                <span>Upcoming Sessions</span>
                <span className="avail-count-badge ml-auto">{stats.upcomingSessions}</span>
              </div>
              <div className="avail-panel-body">
                {upcomingBookings.length === 0 ? (
                  <p className="text-xs text-gray-400 dark:text-gray-500 text-center py-3">No upcoming sessions</p>
                ) : (
                  upcomingBookings.map((b) => <BookingCard key={b.id} booking={b} />)
                )}
              </div>
            </div>

            {/* Pending requests */}
            <div className="avail-panel">
              <div className="avail-panel-header">
                <AlertCircle className="w-4 h-4 text-amber-500" />
                <span>Pending Requests</span>
                <span className="avail-count-badge ml-auto">{stats.pendingRequests}</span>
              </div>
              <div className="avail-panel-body">
                {bookings.filter((b) => b.status === 'pending').length === 0 ? (
                  <p className="text-xs text-gray-400 dark:text-gray-500 text-center py-3">No pending requests</p>
                ) : (
                  bookings
                    .filter((b) => b.status === 'pending')
                    .slice(0, 5)
                    .map((b) => <BookingCard key={b.id} booking={b} />)
                )}
              </div>
            </div>

            {/* Completed today */}
            <div className="avail-panel">
              <div className="avail-panel-header">
                <UserCheck className="w-4 h-4 text-purple-500" />
                <span>Completed Today</span>
                <span className="avail-count-badge ml-auto">{stats.completedToday}</span>
              </div>
              <div className="avail-panel-body">
                {bookings.filter((b) => isToday(b.starts_at) && b.status === 'completed').length === 0 ? (
                  <p className="text-xs text-gray-400 dark:text-gray-500 text-center py-3">No completed sessions today</p>
                ) : (
                  bookings
                    .filter((b) => isToday(b.starts_at) && b.status === 'completed')
                    .map((b) => <BookingCard key={b.id} booking={b} />)
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Modals ── */}
      <SlotFormModal
        isOpen={showForm}
        onClose={() => { setShowForm(false); setEditingSlot(null); }}
        editingSlot={editingSlot}
        slots={slots}
        onSave={(data) => saveMutation.mutate(data)}
        isSaving={saveMutation.isPending}
      />

      <DeleteConfirmDialog
        isOpen={!!deletingSlot}
        onClose={() => setDeletingSlot(null)}
        onConfirm={handleDeleteConfirm}
        isLoading={deleteMutation.isPending}
      />
    </>
  );
}

// ─── Scoped Styles ────────────────────────────────────────────────────────────

function AvailabilityStyles() {
  return (
    <style>{`
      /* Page container */
      .avail-page {
        display: flex;
        flex-direction: column;
        gap: 1.5rem;
        padding-bottom: 2rem;
        min-height: 100%;
      }

      /* ── Header ── */
      .avail-header {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 1rem;
        flex-wrap: wrap;
      }
      .avail-title {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        font-size: 1.5rem;
        font-weight: 700;
        color: #111827;
        margin: 0;
      }
      .dark .avail-title { color: #f9fafb; }
      .avail-subtitle {
        margin-top: 0.25rem;
        font-size: 0.875rem;
        color: #6b7280;
      }
      .dark .avail-subtitle { color: #9ca3af; }
      .avail-header-actions { display: flex; gap: 0.5rem; flex-wrap: wrap; }

      /* ── Primary button ── */
      .avail-btn-primary {
        display: inline-flex;
        align-items: center;
        gap: 0.375rem;
        padding: 0.5rem 1rem;
        font-size: 0.875rem;
        font-weight: 600;
        border-radius: 0.625rem;
        background: #2563eb;
        color: #fff;
        border: none;
        cursor: pointer;
        transition: background 0.15s;
        box-shadow: 0 1px 3px rgba(37,99,235,.3);
      }
      .avail-btn-primary:hover { background: #1d4ed8; }

      /* ── Stats grid ── */
      .avail-stats-grid {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 1rem;
      }
      @media (min-width: 768px) {
        .avail-stats-grid { grid-template-columns: repeat(4, 1fr); }
      }

      /* ── Main layout ── */
      .avail-main-layout {
        display: grid;
        grid-template-columns: 1fr;
        gap: 1.5rem;
        align-items: start;
      }
      @media (min-width: 1024px) {
        .avail-main-layout { grid-template-columns: 1fr 320px; }
      }

      /* ── Calendar section ── */
      .avail-calendar-section { display: flex; flex-direction: column; gap: 1.25rem; }

      .avail-section-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
        flex-wrap: wrap;
      }
      .avail-section-title {
        font-size: 0.9375rem;
        font-weight: 600;
        color: #111827;
        margin: 0;
      }
      .dark .avail-section-title { color: #f9fafb; }

      /* ── Calendar card ── */
      .avail-calendar-card {
        background: #fff;
        border: 1px solid #e5e7eb;
        border-radius: 1rem;
        padding: 1.25rem;
        box-shadow: 0 1px 4px rgba(0,0,0,.04);
      }
      .dark .avail-calendar-card {
        background: #1f2937;
        border-color: #374151;
      }

      /* ── Weekly calendar grid ── */
      .avail-calendar-grid {
        display: grid;
        grid-template-columns: repeat(7, 1fr);
        gap: 0.5rem;
        overflow-x: auto;
        min-width: 0;
      }
      @media (max-width: 640px) {
        .avail-calendar-grid { grid-template-columns: repeat(4, 1fr); }
      }

      .avail-day-col {
        display: flex;
        flex-direction: column;
        gap: 0.375rem;
        min-width: 0;
      }
      .avail-day-today > .avail-day-header {
        background: linear-gradient(135deg, rgba(37,99,235,.1), rgba(99,102,241,.08));
        border-color: rgba(37,99,235,.3);
      }
      .dark .avail-day-today > .avail-day-header {
        background: linear-gradient(135deg, rgba(37,99,235,.2), rgba(99,102,241,.15));
      }

      .avail-day-header {
        display: flex;
        align-items: center;
        gap: 0.25rem;
        padding: 0.375rem 0.5rem;
        border-radius: 0.5rem;
        border: 1px solid #e5e7eb;
        background: #f9fafb;
      }
      .dark .avail-day-header {
        background: #111827;
        border-color: #374151;
      }

      .avail-day-name {
        font-size: 0.7rem;
        font-weight: 700;
        color: #374151;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        flex: 1;
      }
      .dark .avail-day-name { color: #d1d5db; }

      .avail-today-badge {
        font-size: 0.6rem;
        background: #2563eb;
        color: #fff;
        padding: 0 0.25rem;
        border-radius: 0.25rem;
        font-weight: 600;
      }

      .avail-day-add-btn {
        width: 1.25rem;
        height: 1.25rem;
        border-radius: 0.25rem;
        background: transparent;
        border: none;
        cursor: pointer;
        color: #9ca3af;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: color 0.15s, background 0.15s;
        flex-shrink: 0;
      }
      .avail-day-add-btn:hover { color: #2563eb; background: rgba(37,99,235,.1); }

      .avail-day-slots { display: flex; flex-direction: column; gap: 0.3rem; }

      .avail-empty-day {
        padding: 0.75rem 0.25rem;
        text-align: center;
        border: 1px dashed #e5e7eb;
        border-radius: 0.5rem;
      }
      .dark .avail-empty-day { border-color: #374151; }

      /* ── Slot chip ── */
      .avail-slot-chip { position: relative; cursor: default; }

      /* ── Filters ── */
      .avail-filter-tabs {
        display: flex;
        gap: 0.25rem;
        background: #f3f4f6;
        padding: 0.25rem;
        border-radius: 0.625rem;
      }
      .dark .avail-filter-tabs { background: #111827; }

      .avail-filter-tab {
        display: inline-flex;
        align-items: center;
        gap: 0.25rem;
        padding: 0.25rem 0.625rem;
        border-radius: 0.4rem;
        font-size: 0.75rem;
        font-weight: 500;
        color: #6b7280;
        background: transparent;
        border: none;
        cursor: pointer;
        transition: all 0.15s;
        white-space: nowrap;
      }
      .avail-filter-tab:hover { color: #374151; background: #fff; }
      .dark .avail-filter-tab:hover { color: #d1d5db; background: #1f2937; }
      .avail-filter-active {
        background: #fff !important;
        color: #1d4ed8 !important;
        font-weight: 600;
        box-shadow: 0 1px 3px rgba(0,0,0,.08);
      }
      .dark .avail-filter-active {
        background: #1f2937 !important;
        color: #60a5fa !important;
      }
      .avail-filter-count {
        min-width: 1rem;
        height: 1rem;
        font-size: 0.65rem;
        background: #e5e7eb;
        color: #6b7280;
        border-radius: 0.75rem;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 0 0.25rem;
      }
      .avail-filter-active .avail-filter-count {
        background: #dbeafe;
        color: #1d4ed8;
      }

      /* ── Slot list ── */
      .avail-slot-list-section {
        background: #fff;
        border: 1px solid #e5e7eb;
        border-radius: 1rem;
        padding: 1.25rem;
        box-shadow: 0 1px 4px rgba(0,0,0,.04);
      }
      .dark .avail-slot-list-section {
        background: #1f2937;
        border-color: #374151;
      }

      .avail-slot-list { display: flex; flex-direction: column; gap: 0.5rem; margin-top: 0.75rem; }

      .avail-slot-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 0.625rem 0.75rem;
        border-radius: 0.625rem;
        background: #f9fafb;
        border: 1px solid #f3f4f6;
        gap: 0.5rem;
        transition: border-color 0.15s;
      }
      .avail-slot-row:hover { border-color: #d1d5db; }
      .dark .avail-slot-row { background: #111827; border-color: #1f2937; }
      .dark .avail-slot-row:hover { border-color: #374151; }

      /* ── Icon button ── */
      .avail-icon-btn {
        padding: 0.3rem;
        border-radius: 0.375rem;
        background: transparent;
        border: none;
        cursor: pointer;
        color: #9ca3af;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: color 0.15s, background 0.15s;
      }
      .avail-icon-btn:disabled { opacity: 0.5; cursor: not-allowed; }

      /* ── Status badge ── */
      .avail-status-badge {
        font-size: 0.65rem;
        font-weight: 600;
        padding: 0.125rem 0.5rem;
        border-radius: 9999px;
        text-transform: capitalize;
        white-space: nowrap;
      }
      .avail-status-green { background: rgba(34,197,94,.12); color: #16a34a; }
      .avail-status-blue { background: rgba(59,130,246,.12); color: #1d4ed8; }
      .avail-status-red { background: rgba(239,68,68,.1); color: #dc2626; }
      .dark .avail-status-green { color: #4ade80; }
      .dark .avail-status-blue { color: #60a5fa; }
      .dark .avail-status-red { color: #f87171; }

      /* ── Count badge ── */
      .avail-count-badge {
        min-width: 1.25rem;
        height: 1.25rem;
        font-size: 0.7rem;
        font-weight: 600;
        background: #e5e7eb;
        color: #374151;
        border-radius: 9999px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 0 0.375rem;
      }
      .dark .avail-count-badge { background: #374151; color: #d1d5db; }

      /* ── Empty state ── */
      .avail-empty-card {
        text-align: center;
        padding: 2.5rem 1rem;
        margin-top: 0.75rem;
      }

      /* ── Loading / Error ── */
      .avail-loading, .avail-error-state {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        min-height: 60vh;
        text-align: center;
      }

      /* ── Sidebar ── */
      .avail-sidebar { display: flex; flex-direction: column; gap: 1rem; }

      .avail-panel {
        background: #fff;
        border: 1px solid #e5e7eb;
        border-radius: 1rem;
        overflow: hidden;
        box-shadow: 0 1px 4px rgba(0,0,0,.04);
      }
      .dark .avail-panel { background: #1f2937; border-color: #374151; }

      .avail-panel-header {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        padding: 0.75rem 1rem;
        font-size: 0.8125rem;
        font-weight: 600;
        color: #374151;
        border-bottom: 1px solid #f3f4f6;
        background: #f9fafb;
      }
      .dark .avail-panel-header {
        color: #d1d5db;
        border-color: #374151;
        background: #111827;
      }

      .avail-panel-body {
        padding: 0.75rem;
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        max-height: 260px;
        overflow-y: auto;
      }

      /* ── Form controls ── */
      .avail-form-label {
        display: block;
        font-size: 0.8125rem;
        font-weight: 500;
        color: #374151;
        margin-bottom: 0.375rem;
      }
      .dark .avail-form-label { color: #d1d5db; }

      .avail-form-input,
      .avail-form-select {
        width: 100%;
        padding: 0.5rem 0.75rem;
        font-size: 0.875rem;
        border: 1px solid #d1d5db;
        border-radius: 0.5rem;
        background: #fff;
        color: #111827;
        outline: none;
        transition: border-color 0.15s, box-shadow 0.15s;
        appearance: auto;
      }
      .avail-form-input:focus,
      .avail-form-select:focus {
        border-color: #3b82f6;
        box-shadow: 0 0 0 3px rgba(59,130,246,.15);
      }
      .dark .avail-form-input,
      .dark .avail-form-select {
        background: #111827;
        border-color: #374151;
        color: #f9fafb;
      }
      .dark .avail-form-input:focus,
      .dark .avail-form-select:focus {
        border-color: #3b82f6;
      }

      .avail-form-error {
        font-size: 0.75rem;
        color: #ef4444;
        margin-top: 0.25rem;
      }
    `}</style>
  );
}
