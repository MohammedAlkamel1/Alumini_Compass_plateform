import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  UserCheck,
  CheckCircle,
  XCircle,
  Star,
  Briefcase,
  Clock,
  BookOpen,
  ExternalLink,
} from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import Badge from '../../components/common/Badge';
import Dialog from '../../components/common/Dialog';
import LoadingSkeleton from '../../components/feedback/LoadingSkeleton';
import ErrorState from '../../components/feedback/ErrorState';
import EmptyState from '../../components/feedback/EmptyState';
import * as adminApi from '../../api/admin';
import { extractArray } from '../../utils/extract';

export default function AdminPendingMentorsPage() {
  const queryClient = useQueryClient();
  const [selectedMentor, setSelectedMentor] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-pending-mentors'],
    queryFn: () => adminApi.listPendingMentors(),
  });

  const mentors = extractArray(data);

  const verifyMutation = useMutation({
    mutationFn: ({ id, status }) => adminApi.verifyMentor(id, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-pending-mentors'] });
      toast.success(`Mentor ${confirmAction === 'verify' ? 'verified' : 'rejected'}`);
      setConfirmAction(null);
      setSelectedMentor(null);
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Failed'),
  });

  if (isLoading) return <LoadingSkeleton rows={5} />;
  if (error) return <ErrorState message="Failed to load pending mentors" />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pending Mentor Verifications"
        description="Review and verify mentor applications"
      />

      {mentors.length === 0 ? (
        <EmptyState
          title="No pending verifications"
          message="All mentor applications have been reviewed"
          icon={UserCheck}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {mentors.map((m) => (
            <div
              key={m.id}
              className="group relative rounded-2xl bg-white dark:bg-gray-800 shadow-sm ring-1 ring-gray-900/5 overflow-hidden transition-all hover:shadow-lg"
            >
              {/* Header gradient */}
              <div className="h-2 bg-gradient-to-r from-violet-500 via-purple-500 to-fuchsia-500" />

              <div className="p-6">
                {/* User info */}
                <div className="flex items-start gap-4">
                  <div className="relative">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-violet-100 to-fuchsia-100 dark:from-violet-900/40 dark:to-fuchsia-900/40 text-lg font-bold text-violet-700 dark:text-violet-300">
                      {m.user?.name?.charAt(0)?.toUpperCase() || '?'}
                    </div>
                    <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/40">
                      <Clock className="h-3 w-3 text-amber-600 dark:text-amber-400" />
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-base font-bold text-gray-900 dark:text-gray-100">
                      {m.user?.name || `Mentor #${m.id}`}
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{m.user?.email}</p>
                    {(m.title || m.job_title) && (
                      <div className="mt-1 flex items-center gap-1.5 text-sm text-gray-600 dark:text-gray-300">
                        <Briefcase className="h-3.5 w-3.5 text-gray-400" />
                        <span>{m.title || m.job_title}</span>
                        {m.company && <span className="text-gray-400">at {m.company}</span>}
                      </div>
                    )}
                  </div>
                </div>

                {/* Skills */}
                {m.skills?.length > 0 && (
                  <div className="mt-4">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-2">
                      Skills & Expertise
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {m.skills.map((s, i) => (
                        <span
                          key={i}
                          className="inline-flex items-center rounded-full bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 px-2.5 py-1 text-[11px] font-medium text-blue-700 dark:text-blue-300 ring-1 ring-blue-200/50 dark:ring-blue-800/50"
                        >
                          {s.name || s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Experience */}
                {m.years_of_experience && (
                  <div className="mt-3 flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400">
                    <Star className="h-4 w-4 text-amber-400" />
                    <span>{m.years_of_experience} years of experience</span>
                  </div>
                )}

                {/* Philosophy */}
                {m.mentorship_philosophy && (
                  <div className="mt-4 rounded-xl bg-gray-50 dark:bg-gray-750 p-4">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 dark:text-gray-400 mb-2">
                      <BookOpen className="h-3.5 w-3.5" />
                      Mentorship Philosophy
                    </div>
                    <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                      {m.mentorship_philosophy}
                    </p>
                  </div>
                )}

                {/* Actions */}
                <div className="mt-5 flex items-center gap-3 border-t border-gray-100 dark:border-gray-700 pt-4">
                  <Link
                    to={`/mentors/${m.user?.id || m.user_id}`}
                    target="_blank"
                    className="flex items-center justify-center gap-2 rounded-xl bg-white dark:bg-gray-700 px-4 py-2.5 text-sm font-semibold text-blue-600 dark:text-blue-400 ring-1 ring-blue-200 dark:ring-blue-800 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-all"
                  >
                    <ExternalLink className="h-4 w-4" />
                    View Profile
                  </Link>
                  <button
                    onClick={() => { setSelectedMentor(m); setConfirmAction('verify'); }}
                    className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:from-emerald-600 hover:to-emerald-700 transition-all cursor-pointer"
                  >
                    <CheckCircle className="h-4 w-4" />
                    Verify
                  </button>
                  <button
                    onClick={() => { setSelectedMentor(m); setConfirmAction('reject'); }}
                    className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-white dark:bg-gray-700 px-4 py-2.5 text-sm font-semibold text-red-600 dark:text-red-400 ring-1 ring-red-200 dark:ring-red-800 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all cursor-pointer"
                  >
                    <XCircle className="h-4 w-4" />
                    Reject
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog
        isOpen={!!confirmAction}
        onClose={() => { setConfirmAction(null); setSelectedMentor(null); }}
        onConfirm={() =>
          verifyMutation.mutate({
            id: selectedMentor.user?.id || selectedMentor.user_id,
            status: confirmAction === 'verify' ? 'verified' : 'rejected',
          })
        }
        loading={verifyMutation.isPending}
        title={confirmAction === 'verify' ? 'Verify Mentor' : 'Reject Mentor'}
        message={`Are you sure you want to ${confirmAction === 'verify' ? 'verify' : 'reject'} ${selectedMentor?.user?.name || selectedMentor?.name}?`}
        confirmLabel={confirmAction === 'verify' ? 'Verify' : 'Reject'}
        variant={confirmAction === 'reject' ? 'danger' : 'primary'}
      />
    </div>
  );
}
