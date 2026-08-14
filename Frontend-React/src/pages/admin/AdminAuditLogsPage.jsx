import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { Shield, Search, Globe, Clock, Hash, ChevronRight } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import Badge from '../../components/common/Badge';
import Pagination from '../../components/common/Pagination';
import LoadingSkeleton from '../../components/feedback/LoadingSkeleton';
import ErrorState from '../../components/feedback/ErrorState';
import EmptyState from '../../components/feedback/EmptyState';
import * as adminApi from '../../api/admin';
import { extractArray, extractObject, extractMeta } from '../../utils/extract';

const ACTION_COLORS = {
  created: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  updated: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  deleted: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  verified: 'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400',
  rejected: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  login: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400',
  logout: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300',
};

function getActionColor(action) {
  const lower = (action || '').toLowerCase();
  for (const [key, color] of Object.entries(ACTION_COLORS)) {
    if (lower.includes(key)) return color;
  }
  return 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300';
}

export default function AdminAuditLogsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');

  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-audit-logs', page, search],
    queryFn: () =>
      adminApi.getAuditLogs({
        page,
        per_page: 15,
        action: search || undefined,
      }),
  });

  const logs = extractArray(data);
  const meta = extractMeta(data);

  return (
    <div className="space-y-6">
      <PageHeader title="Audit Logs" description="Track all platform activities and changes" />

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
        <input
          type="text"
          placeholder="Filter by action type..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 pl-10 pr-4 py-2.5 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
        />
      </div>

      {isLoading ? (
        <LoadingSkeleton rows={10} />
      ) : error ? (
        <ErrorState message="Failed to load audit logs" />
      ) : logs.length === 0 ? (
        <EmptyState title="No audit logs found" message="No logs match your filter criteria" icon={Shield} />
      ) : (
        <>
          {/* Timeline */}
          <div className="relative">
            {/* Timeline line */}
            <div className="absolute left-5 top-0 bottom-0 w-px bg-gradient-to-b from-blue-200 via-blue-300 to-blue-200 dark:from-blue-800 dark:via-blue-700 dark:to-blue-800" />

            <div className="space-y-4">
              {logs.map((log, i) => {
                const actionColor = getActionColor(log.action);
                return (
                  <div key={log.id || i} className="relative pl-12">
                    {/* Timeline dot */}
                    <div className="absolute left-3.5 top-5 flex h-3 w-3 items-center justify-center">
                      <div className="h-3 w-3 rounded-full bg-white dark:bg-gray-900 ring-2 ring-blue-400 dark:ring-blue-500" />
                    </div>

                    {/* Log card */}
                    <div className="rounded-xl bg-white dark:bg-gray-800 shadow-sm ring-1 ring-gray-900/5 p-5 transition-all hover:shadow-md">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          {/* User and action */}
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                              {log.user?.name || log.user_id || 'System'}
                            </span>
                            <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${actionColor}`}>
                              {log.action}
                            </span>
                          </div>

                          {/* Entity info */}
                          {log.entity_type && (
                            <div className="mt-2 flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                              <Hash className="h-3 w-3" />
                              <span>{log.entity_type}</span>
                              <span className="text-gray-300 dark:text-gray-600">#</span>
                              <span className="font-mono text-gray-700 dark:text-gray-300">{log.entity_id}</span>
                            </div>
                          )}

                          {/* Metadata */}
                          {log.metadata && (
                            <div className="mt-2.5 rounded-lg bg-gray-50 dark:bg-gray-750 p-3">
                              <p className="text-xs text-gray-500 dark:text-gray-400 font-mono leading-relaxed break-all">
                                {typeof log.metadata === 'string'
                                  ? log.metadata
                                  : JSON.stringify(log.metadata, null, 2)}
                              </p>
                            </div>
                          )}

                          {/* Timestamp and IP */}
                          <div className="mt-3 flex items-center gap-4 text-xs text-gray-400 dark:text-gray-500">
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {log.created_at
                                ? format(new Date(log.created_at), 'MMM d, yyyy HH:mm:ss')
                                : 'Unknown'}
                            </span>
                            {log.ip_address && (
                              <span className="flex items-center gap-1">
                                <Globe className="h-3 w-3" />
                                {log.ip_address}
                              </span>
                            )}
                          </div>
                        </div>

                        <ChevronRight className="h-4 w-4 text-gray-300 dark:text-gray-600 shrink-0 mt-1" />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {meta?.last_page > 1 && (
            <Pagination currentPage={meta.current_page} lastPage={meta.last_page} total={meta.total} onPageChange={setPage} />
          )}
        </>
      )}
    </div>
  );
}
