import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Users,
  UserCheck,
  Calendar,
  Activity,
  Settings,
  Shield,
  ArrowRight,
  Clock,
  CheckCircle,
  Hourglass,
  TrendingUp,
  BarChart3,
  DollarSign,
  AlertTriangle,
  Info
} from 'lucide-react';
import LoadingSkeleton from '../../components/feedback/LoadingSkeleton';
import ErrorState from '../../components/feedback/ErrorState';
import * as adminApi from '../../api/admin';
import { extractObject, extractArray } from '../../utils/extract';
import Card from '../../components/common/Card';

const QUICK_ACTIONS = [
  { to: '/admin/users', label: 'Manage Users', desc: 'View, edit, and manage all platform users', icon: Users, color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-900/20' },
  { to: '/admin/mentors/pending', label: 'Pending Mentors', desc: 'Review and verify mentor applications', icon: Shield, color: 'text-amber-500', bg: 'bg-amber-50 dark:bg-amber-900/20' },
  { to: '/admin/settings', label: 'System Settings', desc: 'Configure platform settings and preferences', icon: Settings, color: 'text-violet-500', bg: 'bg-violet-50 dark:bg-violet-900/20' },
  { to: '/admin/bookings', label: 'All Bookings', desc: 'View and manage platform bookings', icon: Calendar, color: 'text-emerald-500', bg: 'bg-emerald-50 dark:bg-emerald-900/20' },
];

export default function AdminDashboardPage() {
  const { data: kpiData, isLoading: kpiLoading, error: kpiError } = useQuery({
    queryKey: ['admin-kpis'],
    queryFn: () => adminApi.getKpis(),
  });

  const { data: snapshotData, isLoading: snapshotLoading } = useQuery({
    queryKey: ['admin-snapshots'],
    queryFn: () => adminApi.getSnapshots({ days: 7 }),
  });

  const { data: logsData, isLoading: logsLoading } = useQuery({
    queryKey: ['admin-audit-logs'],
    queryFn: () => adminApi.getAuditLogs({ per_page: 5 }),
  });

  const stats = extractObject(kpiData);
  const snapshots = extractArray(snapshotData);
  const auditLogs = extractArray(logsData);
  const systemAlerts = auditLogs.filter(log => log.level === 'error' || log.level === 'critical' || log.level === 'warning');

  if (kpiLoading) return <LoadingSkeleton rows={6} />;
  if (kpiError) return <ErrorState message="Failed to load admin dashboard" />;

  const STAT_CARDS = [
    { key: 'total_users', label: 'Total Users', icon: Users, gradient: 'from-blue-500 to-blue-600', ring: 'ring-blue-500/20', value: stats.total_users ?? 0 },
    { key: 'total_mentors', label: 'Mentors', icon: UserCheck, gradient: 'from-violet-500 to-violet-600', ring: 'ring-violet-500/20', value: stats.total_mentors ?? 0 },
    { key: 'total_bookings', label: 'Sessions', icon: Calendar, gradient: 'from-emerald-500 to-emerald-600', ring: 'ring-emerald-500/20', value: stats.total_bookings ?? 0 },
    { key: 'revenue', label: 'Revenue', icon: DollarSign, gradient: 'from-amber-500 to-amber-600', ring: 'ring-amber-500/20', value: `$${stats.revenue ?? 0}` },
  ];

  // Calculate max values for chart scaling
  const maxUsers = Math.max(...snapshots.map(s => s.metrics?.users ?? 0), 10);
  const maxSessions = Math.max(...snapshots.map(s => s.metrics?.sessions ?? 0), 10);

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-800 via-gray-900 to-indigo-950 p-8 text-white shadow-xl">
        <div className="absolute -right-8 -top-8 h-40 w-40 rounded-full bg-white/5" />
        <div className="absolute -bottom-6 -left-6 h-32 w-32 rounded-full bg-white/5" />
        <div className="relative flex items-center gap-4">
          <Shield className="h-10 w-10 text-indigo-400" />
          <div>
            <h1 className="text-3xl font-bold">Admin Dashboard</h1>
            <p className="mt-1 text-gray-300 max-w-xl">
              Platform overview, growth metrics, and system monitoring.
            </p>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {STAT_CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.key}
              className={`group relative overflow-hidden rounded-xl bg-white dark:bg-gray-800 p-5 shadow-sm ring-1 ${card.ring} transition-all hover:shadow-md`}
            >
              <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${card.gradient}`} />
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    {card.label}
                  </p>
                  <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-gray-100">{card.value}</p>
                </div>
                <div className={`rounded-lg bg-gradient-to-br ${card.gradient} p-2.5 shadow-sm`}>
                  <Icon className="h-5 w-5 text-white" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Growth Charts */}
        <div className="lg:col-span-2">
          <Card padding="lg" className="h-full">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">Growth Metrics</h2>
                <p className="text-sm text-gray-500 dark:text-gray-400">Users and Sessions over the last 7 days</p>
              </div>
              <BarChart3 className="h-5 w-5 text-gray-400" />
            </div>
            {snapshotLoading ? (
              <div className="h-64 flex items-center justify-center">
                <LoadingSkeleton rows={1} />
              </div>
            ) : snapshots.length === 0 ? (
              <div className="h-64 flex items-center justify-center text-gray-500 text-sm">
                No snapshot data available
              </div>
            ) : (
              <div className="flex items-end justify-between h-64 gap-2 pt-4">
                {snapshots.slice(-7).map((snap, i) => {
                  const users = snap.metrics?.users ?? 0;
                  const sessions = snap.metrics?.sessions ?? 0;
                  const userHeight = `${(users / maxUsers) * 100}%`;
                  const sessionHeight = `${(sessions / maxSessions) * 100}%`;
                  
                  return (
                    <div key={i} className="flex-1 flex flex-col justify-end items-center group relative h-full">
                      {/* Tooltip */}
                      <div className="absolute -top-12 opacity-0 group-hover:opacity-100 transition-opacity bg-gray-900 text-white text-xs rounded py-1 px-2 pointer-events-none whitespace-nowrap z-10">
                        {snap.date}<br/>
                        Users: {users} | Sessions: {sessions}
                      </div>
                      <div className="w-full flex justify-center gap-1 items-end h-full">
                        <div 
                          className="w-1/2 bg-blue-500 rounded-t-sm transition-all duration-500 hover:bg-blue-600" 
                          style={{ height: userHeight, minHeight: '4px' }}
                        ></div>
                        <div 
                          className="w-1/2 bg-emerald-500 rounded-t-sm transition-all duration-500 hover:bg-emerald-600" 
                          style={{ height: sessionHeight, minHeight: '4px' }}
                        ></div>
                      </div>
                      <span className="text-[10px] text-gray-500 mt-2 truncate w-full text-center">
                        {new Date(snap.date).toLocaleDateString(undefined, { weekday: 'short' })}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
            <div className="flex items-center justify-center gap-6 mt-4 pt-4 border-t border-gray-100 dark:border-gray-800">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-sm bg-blue-500"></div>
                <span className="text-xs text-gray-600 dark:text-gray-400">New Users</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-sm bg-emerald-500"></div>
                <span className="text-xs text-gray-600 dark:text-gray-400">Sessions</span>
              </div>
            </div>
          </Card>
        </div>

        {/* System Alerts */}
        <div className="lg:col-span-1">
          <Card padding="lg" className="h-full">
            <div className="flex items-center gap-2 mb-6 border-b border-gray-100 dark:border-gray-800 pb-4">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">System Alerts</h2>
            </div>
            {logsLoading ? (
              <LoadingSkeleton rows={3} />
            ) : systemAlerts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <CheckCircle className="h-10 w-10 text-emerald-500 mb-2 opacity-50" />
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">All Systems Normal</p>
                <p className="text-xs text-gray-500 mt-1">No warnings or errors detected.</p>
              </div>
            ) : (
              <ul className="space-y-3">
                {systemAlerts.slice(0, 4).map((alert) => (
                  <li key={alert.id} className="flex items-start gap-3 p-3 rounded-lg bg-amber-50 dark:bg-amber-900/10 border border-amber-100 dark:border-amber-800/30">
                    <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-amber-900 dark:text-amber-200 truncate">{alert.action || 'System Alert'}</p>
                      <p className="text-xs text-amber-700 dark:text-amber-400 mt-1 line-clamp-2">{alert.description || 'Action required.'}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Activity Logs */}
        <Card padding="lg">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-blue-500" />
              <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">Recent Activity</h2>
            </div>
            <Link to="/admin/audit-logs" className="text-sm text-blue-600 hover:underline">View all</Link>
          </div>
          {logsLoading ? (
            <LoadingSkeleton rows={4} />
          ) : auditLogs.length === 0 ? (
            <div className="text-center py-6 text-gray-500 text-sm">No activity recorded recently.</div>
          ) : (
            <ul className="divide-y divide-gray-100 dark:divide-gray-800">
              {auditLogs.slice(0, 5).map(log => (
                <li key={log.id} className="py-3">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex gap-3">
                      <div className="mt-1 bg-gray-100 dark:bg-gray-800 rounded-full p-1.5 shrink-0">
                        <Info className="h-3 w-3 text-gray-500" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                          {log.action}
                        </p>
                        <p className="text-xs text-gray-500">
                          {log.user ? log.user.name : 'System'} • {log.ip_address || 'Internal'}
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] text-gray-400 whitespace-nowrap">
                      {new Date(log.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Quick Actions */}
        <Card padding="lg">
          <h2 className="mb-4 text-lg font-bold text-gray-900 dark:text-gray-100">Quick Actions</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {QUICK_ACTIONS.map((action) => {
              const Icon = action.icon;
              return (
                <Link key={action.to} to={action.to} className="block group">
                  <div className="flex items-start gap-4 rounded-xl bg-white dark:bg-gray-800 p-5 shadow-sm ring-1 ring-gray-900/5 transition-all hover:shadow-md hover:ring-gray-900/10 h-full">
                    <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${action.bg}`}>
                      <Icon className={`h-5 w-5 ${action.color}`} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">{action.label}</p>
                        <ArrowRight className="h-3.5 w-3.5 text-gray-400 opacity-0 transition-all group-hover:opacity-100 group-hover:translate-x-0.5" />
                      </div>
                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 line-clamp-2">{action.desc}</p>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}
