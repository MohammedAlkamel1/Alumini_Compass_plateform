import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  Calendar,
  ArrowRight,
  Clock,
  Filter,
  Search,
  Download,
  Eye,
  Video,
  FileText,
  CheckCircle2,
  XCircle,
  AlertCircle,
  User,
  Copy,
  ExternalLink,
  Sparkles,
  Layers,
} from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import Pagination from '../../components/common/Pagination';
import Modal from '../../components/common/Modal';
import Button from '../../components/common/Button';
import Avatar from '../../components/common/Avatar';
import LoadingSkeleton from '../../components/feedback/LoadingSkeleton';
import ErrorState from '../../components/feedback/ErrorState';
import EmptyState from '../../components/feedback/EmptyState';
import * as adminApi from '../../api/admin';
import { extractArray, extractMeta } from '../../utils/extract';

const STATUS_CONFIG = {
  completed: {
    label: 'Completed',
    bg: 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/60',
    text: 'text-emerald-700 dark:text-emerald-400',
    dot: 'bg-emerald-500',
    icon: CheckCircle2,
  },
  confirmed: {
    label: 'Confirmed',
    bg: 'bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800/60',
    text: 'text-blue-700 dark:text-blue-400',
    dot: 'bg-blue-500',
    icon: Clock,
  },
  pending: {
    label: 'Pending',
    bg: 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/60',
    text: 'text-amber-700 dark:text-amber-400',
    dot: 'bg-amber-500',
    icon: AlertCircle,
  },
  cancelled: {
    label: 'Cancelled',
    bg: 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/60',
    text: 'text-rose-700 dark:text-rose-400',
    dot: 'bg-rose-500',
    icon: XCircle,
  },
  rejected: {
    label: 'Rejected',
    bg: 'bg-gray-100 dark:bg-gray-800 border-gray-200 dark:border-gray-700',
    text: 'text-gray-600 dark:text-gray-400',
    dot: 'bg-gray-400',
    icon: XCircle,
  },
};

const STATUS_TABS = [
  { value: '', label: 'All Sessions' },
  { value: 'completed', label: 'Completed' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'pending', label: 'Pending' },
  { value: 'cancelled', label: 'Cancelled' },
];

export default function AdminBookingsPage() {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [mentorFilter, setMentorFilter] = useState('');
  const [studentFilter, setStudentFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [showFilters, setShowFilters] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-bookings', statusFilter, mentorFilter, studentFilter, startDate, endDate, page, searchQuery],
    queryFn: () =>
      adminApi.listBookings({
        status: statusFilter || undefined,
        mentor_name: mentorFilter || undefined,
        student_name: studentFilter || undefined,
        start_date: startDate || undefined,
        end_date: endDate || undefined,
        search: searchQuery || undefined,
        page,
        per_page: 12,
      }),
  });

  const bookings = extractArray(data);
  const meta = extractMeta(data);

  const exportMutation = useMutation({
    mutationFn: () =>
      adminApi.listBookings({
        status: statusFilter || undefined,
        mentor_name: mentorFilter || undefined,
        student_name: studentFilter || undefined,
        start_date: startDate || undefined,
        end_date: endDate || undefined,
        search: searchQuery || undefined,
        per_page: 9999,
        export: true,
      }),
    onSuccess: (response) => {
      const rows = extractArray(response);
      if (!Array.isArray(rows) || rows.length === 0) {
        toast.error('No sessions to export');
        return;
      }
      const headers = ['ID', 'Student Name', 'Student Email', 'Mentor Name', 'Mentor Email', 'Date', 'Start Time', 'End Time', 'Duration (min)', 'Status'];
      const csvRows = [headers.join(',')];
      rows.forEach((b) => {
        csvRows.push([
          b.id,
          `"${b.student?.name || b.mentee?.name || ''}"`,
          `"${b.student?.email || b.mentee?.email || ''}"`,
          `"${b.mentor?.name || ''}"`,
          `"${b.mentor?.email || ''}"`,
          b.date || '',
          b.start_time || '',
          b.end_time || '',
          b.duration_minutes || '',
          b.status || '',
        ].join(','));
      });
      const blob = new Blob([csvRows.join('\n')], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `sessions-export-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success('Sessions list exported as CSV');
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Failed to export sessions'),
  });

  const copyToClipboard = (text) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    toast.success('Meeting link copied to clipboard');
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Mentorship Sessions" description="Monitor, search, and manage all student-mentor bookings across the platform" />

      {/* Top Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-gray-800 p-5 shadow-sm ring-1 ring-gray-900/5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Total Sessions</p>
            <h4 className="mt-1 text-2xl font-bold text-gray-900 dark:text-gray-100">{meta?.total ?? bookings.length}</h4>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
            <Calendar className="h-6 w-6" />
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-gray-800 p-5 shadow-sm ring-1 ring-gray-900/5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Completed</p>
            <h4 className="mt-1 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              {bookings.filter((b) => b.status === 'completed').length}
            </h4>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-6 w-6" />
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-gray-800 p-5 shadow-sm ring-1 ring-gray-900/5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Confirmed</p>
            <h4 className="mt-1 text-2xl font-bold text-indigo-600 dark:text-indigo-400">
              {bookings.filter((b) => b.status === 'confirmed').length}
            </h4>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400">
            <Clock className="h-6 w-6" />
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-gray-800 p-5 shadow-sm ring-1 ring-gray-900/5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Cancelled</p>
            <h4 className="mt-1 text-2xl font-bold text-rose-600 dark:text-rose-400">
              {bookings.filter((b) => b.status === 'cancelled').length}
            </h4>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400">
            <XCircle className="h-6 w-6" />
          </div>
        </div>
      </div>

      {/* Control Bar: Search & Action Toolbar */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="flex-1 relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search by student name, mentor name, or session ID..."
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
            className="w-full rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 pl-10 pr-4 py-3 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all shadow-sm"
          />
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold transition-all cursor-pointer ${
              showFilters || mentorFilter || studentFilter || startDate || endDate
                ? 'bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400 ring-1 ring-blue-300 dark:ring-blue-800'
                : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 ring-1 ring-gray-200 dark:ring-gray-700 hover:bg-gray-50'
            }`}
          >
            <Filter className="h-4 w-4" />
            Filters {(mentorFilter || studentFilter || startDate || endDate) && '•'}
          </button>

          <button
            onClick={() => exportMutation.mutate()}
            disabled={exportMutation.isPending}
            className="flex items-center gap-2 rounded-2xl bg-white dark:bg-gray-800 px-4 py-3 text-sm font-semibold text-gray-700 dark:text-gray-300 ring-1 ring-gray-200 dark:ring-gray-700 hover:bg-gray-50 disabled:opacity-50 transition-all cursor-pointer shadow-sm"
          >
            <Download className="h-4 w-4 text-gray-500" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => { setStatusFilter(tab.value); setPage(1); }}
            className={`px-4 py-2.5 text-xs font-semibold rounded-2xl transition-all cursor-pointer ${
              statusFilter === tab.value
                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/20'
                : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400 ring-1 ring-gray-200 dark:ring-gray-700 hover:bg-gray-50 dark:hover:bg-gray-750'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Advanced Filters Panel */}
      {showFilters && (
        <div className="rounded-2xl bg-white dark:bg-gray-800 shadow-sm ring-1 ring-gray-900/5 p-5 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-gray-100 dark:border-gray-750">
            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 flex items-center gap-2">
              <Filter className="h-3.5 w-3.5" />
              Advanced Filters
            </h4>
            {(mentorFilter || studentFilter || startDate || endDate) && (
              <button
                onClick={() => { setMentorFilter(''); setStudentFilter(''); setStartDate(''); setEndDate(''); setPage(1); }}
                className="text-xs text-blue-600 dark:text-blue-400 hover:underline font-medium cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">Mentor Name</label>
              <input
                type="text"
                placeholder="Filter by mentor..."
                value={mentorFilter}
                onChange={(e) => { setMentorFilter(e.target.value); setPage(1); }}
                className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-750 px-3.5 py-2 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:border-blue-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">Student Name</label>
              <input
                type="text"
                placeholder="Filter by student..."
                value={studentFilter}
                onChange={(e) => { setStudentFilter(e.target.value); setPage(1); }}
                className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-750 px-3.5 py-2 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:border-blue-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => { setStartDate(e.target.value); setPage(1); }}
                className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-750 px-3.5 py-2 text-sm text-gray-900 dark:text-gray-100 focus:border-blue-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">End Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => { setEndDate(e.target.value); setPage(1); }}
                className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-750 px-3.5 py-2 text-sm text-gray-900 dark:text-gray-100 focus:border-blue-500 outline-none"
              />
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      {isLoading ? (
        <LoadingSkeleton rows={8} />
      ) : error ? (
        <ErrorState message="Failed to load mentorship sessions" />
      ) : bookings.length === 0 ? (
        <EmptyState title="No sessions found" message="No sessions match your search and filter criteria" icon={Calendar} />
      ) : (
        <>
          {/* Sessions Grid Cards View */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {bookings.map((b) => {
              const statusCfg = STATUS_CONFIG[b.status] || STATUS_CONFIG.pending;
              const StatusIcon = statusCfg.icon;
              const student = b.student || b.mentee;
              const mentor = b.mentor;
              const startTime = b.start_time?.slice(0, 5) || '00:00';
              const endTime = b.end_time?.slice(0, 5) || '00:00';

              return (
                <div
                  key={b.id}
                  className="group relative rounded-2xl bg-white dark:bg-gray-800 p-5 shadow-sm ring-1 ring-gray-900/5 hover:shadow-md transition-all flex flex-col justify-between"
                >
                  {/* Top Header: Session ID & Status Pill */}
                  <div>
                    <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-750 pb-3 mb-4">
                      <span className="text-xs font-bold text-gray-400 tracking-wider">
                        SESSION #{b.id}
                      </span>
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border ${statusCfg.bg} ${statusCfg.text}`}>
                        <StatusIcon className="h-3.5 w-3.5" />
                        {statusCfg.label}
                      </span>
                    </div>

                    {/* Participants Representation */}
                    <div className="space-y-3">
                      {/* Student */}
                      <div className="flex items-center gap-3 bg-blue-50/50 dark:bg-blue-950/20 p-2.5 rounded-xl">
                        <Avatar name={student?.name || 'Student'} size="sm" />
                        <div className="min-w-0 flex-1">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">Student</p>
                          <p className="text-xs font-semibold text-gray-900 dark:text-gray-100 truncate">{student?.name || 'Student'}</p>
                          <p className="text-[11px] text-gray-500 truncate">{student?.email || ''}</p>
                        </div>
                      </div>

                      <div className="flex justify-center -my-1">
                        <ArrowRight className="h-4 w-4 text-gray-300 dark:text-gray-600 rotate-90" />
                      </div>

                      {/* Mentor */}
                      <div className="flex items-center gap-3 bg-indigo-50/50 dark:bg-indigo-950/20 p-2.5 rounded-xl">
                        <Avatar name={mentor?.name || 'Mentor'} size="sm" />
                        <div className="min-w-0 flex-1">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">Mentor</p>
                          <p className="text-xs font-semibold text-gray-900 dark:text-gray-100 truncate">{mentor?.name || 'Mentor'}</p>
                          <p className="text-[11px] text-gray-500 truncate">{mentor?.email || ''}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Timing & Actions Footer */}
                  <div className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-750 flex items-center justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 text-xs text-gray-700 dark:text-gray-300 font-medium">
                        <Calendar className="h-3.5 w-3.5 text-blue-500" />
                        <span>{b.date || 'N/A'}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-gray-500 dark:text-gray-400">
                        <Clock className="h-3.5 w-3.5 text-gray-400" />
                        <span>{startTime} - {endTime} ({b.duration_minutes || 60}m)</span>
                      </div>
                    </div>

                    <button
                      onClick={() => setSelectedBooking(b)}
                      className="flex items-center gap-1.5 rounded-xl bg-gray-50 hover:bg-blue-50 dark:bg-gray-750 dark:hover:bg-blue-900/30 text-xs font-semibold text-gray-700 hover:text-blue-600 dark:text-gray-300 dark:hover:text-blue-400 px-3 py-2 transition-all cursor-pointer"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Details
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {meta?.last_page > 1 && (
            <div className="mt-6">
              <Pagination currentPage={meta.current_page} lastPage={meta.last_page} total={meta.total} onPageChange={setPage} />
            </div>
          )}
        </>
      )}

      {/* Session Details Modal */}
      {selectedBooking && (
        <Modal
          isOpen={!!selectedBooking}
          onClose={() => setSelectedBooking(null)}
          title={`Session Details #${selectedBooking.id}`}
          size="lg"
        >
          <div className="space-y-6">
            {/* Status & Header Banner */}
            {(() => {
              const statusCfg = STATUS_CONFIG[selectedBooking.status] || STATUS_CONFIG.pending;
              const StatusIcon = statusCfg.icon;
              return (
                <div className={`flex items-center justify-between p-4 rounded-2xl border ${statusCfg.bg}`}>
                  <div className="flex items-center gap-2">
                    <StatusIcon className={`h-5 w-5 ${statusCfg.text}`} />
                    <div>
                      <span className={`text-xs font-bold uppercase tracking-wider ${statusCfg.text}`}>
                        Status: {statusCfg.label}
                      </span>
                      <p className="text-xs text-gray-500">Booking Reference ID: #{selectedBooking.id}</p>
                    </div>
                  </div>
                  <span className="text-xs font-bold px-3 py-1 rounded-full bg-white/60 dark:bg-black/20 text-gray-700 dark:text-gray-300">
                    {selectedBooking.duration_minutes || 60} Minutes Session
                  </span>
                </div>
              );
            })()}

            {/* Participants Profile Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Student Details */}
              <div className="p-4 rounded-2xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/30">
                <div className="flex items-center gap-3">
                  <Avatar name={selectedBooking.student?.name || selectedBooking.mentee?.name || 'Student'} size="md" />
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">Student / Mentee</span>
                    <h4 className="text-sm font-bold text-gray-900 dark:text-gray-100">
                      {selectedBooking.student?.name || selectedBooking.mentee?.name || 'N/A'}
                    </h4>
                    <p className="text-xs text-gray-500">{selectedBooking.student?.email || selectedBooking.mentee?.email || 'No email'}</p>
                  </div>
                </div>
              </div>

              {/* Mentor Details */}
              <div className="p-4 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/30">
                <div className="flex items-center gap-3">
                  <Avatar name={selectedBooking.mentor?.name || 'Mentor'} size="md" />
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">Assigned Mentor</span>
                    <h4 className="text-sm font-bold text-gray-900 dark:text-gray-100">{selectedBooking.mentor?.name || 'N/A'}</h4>
                    <p className="text-xs text-gray-500">{selectedBooking.mentor?.email || 'No email'}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Schedule & Timing Info */}
            <div className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-750 border border-gray-100 dark:border-gray-700 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-blue-500" />
                Schedule & Timing
              </h4>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="bg-white dark:bg-gray-800 p-2.5 rounded-xl">
                  <p className="text-[10px] font-semibold text-gray-400 uppercase">Date</p>
                  <p className="text-xs font-bold text-gray-900 dark:text-gray-100 mt-0.5">{selectedBooking.date || 'N/A'}</p>
                </div>
                <div className="bg-white dark:bg-gray-800 p-2.5 rounded-xl">
                  <p className="text-[10px] font-semibold text-gray-400 uppercase">Time</p>
                  <p className="text-xs font-bold text-gray-900 dark:text-gray-100 mt-0.5">
                    {selectedBooking.start_time?.slice(0, 5) || '00:00'} - {selectedBooking.end_time?.slice(0, 5) || '00:00'}
                  </p>
                </div>
                <div className="bg-white dark:bg-gray-800 p-2.5 rounded-xl">
                  <p className="text-[10px] font-semibold text-gray-400 uppercase">Duration</p>
                  <p className="text-xs font-bold text-gray-900 dark:text-gray-100 mt-0.5">{selectedBooking.duration_minutes || 60} mins</p>
                </div>
              </div>
            </div>

            {/* Meeting Link Section */}
            {selectedBooking.meeting_link ? (
              <div className="p-4 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/30 flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  <Video className="h-5 w-5 text-emerald-600 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-gray-900 dark:text-gray-100">Meeting Room</p>
                    <p className="text-xs text-gray-500 truncate">{selectedBooking.meeting_link}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => copyToClipboard(selectedBooking.meeting_link)}
                    className="p-2 rounded-xl bg-white dark:bg-gray-800 hover:bg-gray-100 text-gray-600 dark:text-gray-300 transition-all cursor-pointer"
                    title="Copy Meeting Link"
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                  <a
                    href={selectedBooking.meeting_link}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-all cursor-pointer"
                  >
                    Join <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            ) : null}

            {/* Agenda Notes */}
            {selectedBooking.agenda && (
              <div className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-750 border border-gray-100 dark:border-gray-700 space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
                  <FileText className="h-4 w-4 text-indigo-500" />
                  Session Agenda / Notes
                </h4>
                <p className="text-xs text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-line">
                  {selectedBooking.agenda}
                </p>
              </div>
            )}

            {/* Modal Footer */}
            <div className="flex justify-end pt-2">
              <Button variant="ghost" onClick={() => setSelectedBooking(null)}>
                Close
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
