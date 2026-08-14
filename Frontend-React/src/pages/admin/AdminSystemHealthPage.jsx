import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  CheckCircle,
  AlertTriangle,
  XCircle,
  Database,
  Cpu,
  HardDrive,
  LayoutGrid,
  RefreshCw,
  Server,
  Wifi,
  Globe,
  Clock,
  Gauge,
  Thermometer,
} from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import LoadingSkeleton from '../../components/feedback/LoadingSkeleton';
import ErrorState from '../../components/feedback/ErrorState';
import * as adminApi from '../../api/admin';
import { extractObject } from '../../utils/extract';

const STATUS_CONFIG = {
  healthy: {
    icon: CheckCircle,
    label: 'Healthy',
    color: 'text-emerald-500',
    bg: 'bg-emerald-50 dark:bg-emerald-900/20',
    badge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
    ring: 'ring-emerald-200 dark:ring-emerald-800',
    bar: 'from-emerald-400 to-emerald-500',
  },
  warning: {
    icon: AlertTriangle,
    label: 'Warning',
    color: 'text-amber-500',
    bg: 'bg-amber-50 dark:bg-amber-900/20',
    badge: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    ring: 'ring-amber-200 dark:ring-amber-800',
    bar: 'from-amber-400 to-amber-500',
  },
  unhealthy: {
    icon: XCircle,
    label: 'Unhealthy',
    color: 'text-red-500',
    bg: 'bg-red-50 dark:bg-red-900/20',
    badge: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    ring: 'ring-red-200 dark:ring-red-800',
    bar: 'from-red-400 to-red-500',
  },
};

function getStatusConfig(status) {
  return STATUS_CONFIG[status] || STATUS_CONFIG.unhealthy;
}

function HealthCard({ label, icon: Icon, check }) {
  const status = check?.status || 'unhealthy';
  const config = getStatusConfig(status);
  const StatusIcon = config.icon;

  return (
    <div className="group relative rounded-2xl bg-white dark:bg-gray-800 shadow-sm ring-1 ring-gray-900/5 overflow-hidden transition-all hover:shadow-lg">
      <div className={`h-1.5 bg-gradient-to-r ${config.bar}`} />
      <div className="p-6">
        <div className="flex items-start justify-between">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-600">
            <Icon className="h-6 w-6 text-gray-600 dark:text-gray-300" />
          </div>
          <div className={`flex h-10 w-10 items-center justify-center rounded-full ${config.bg}`}>
            <StatusIcon className={`h-5 w-5 ${config.color}`} />
          </div>
        </div>

        <div className="mt-4">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{label}</h3>
          <div className="mt-2">
            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${config.badge}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${status === 'healthy' ? 'bg-emerald-500' : status === 'warning' ? 'bg-amber-500' : 'bg-red-500'}`} />
              {config.label}
            </span>
          </div>
        </div>

        {check?.message && (
          <div className={`mt-3 rounded-lg ${config.bg} p-3`}>
            <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">{check.message}</p>
          </div>
        )}

        {/* Disk usage for storage */}
        {check?.disk_usage_percent !== undefined && (
          <div className="mt-4">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-gray-500 dark:text-gray-400">Disk Usage</span>
              <span className="font-semibold text-gray-900 dark:text-gray-100">{check.disk_usage_percent}%</span>
            </div>
            <div className="h-2 rounded-full bg-gray-100 dark:bg-gray-700 overflow-hidden">
              <div
                className={`h-full rounded-full bg-gradient-to-r ${
                  check.disk_usage_percent > 90 ? 'from-red-400 to-red-500' :
                  check.disk_usage_percent > 70 ? 'from-amber-400 to-amber-500' :
                  'from-emerald-400 to-emerald-500'
                } transition-all duration-500`}
                style={{ width: `${Math.min(check.disk_usage_percent, 100)}%` }}
              />
            </div>
            {check.free_bytes && (
              <p className="mt-1 text-[10px] text-gray-400 dark:text-gray-500">
                Free: {(check.free_bytes / (1024 * 1024 * 1024)).toFixed(2)} GB
              </p>
            )}
          </div>
        )}

        {/* Queue driver */}
        {check?.driver && (
          <div className="mt-3 flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
            <Server className="h-3 w-3" />
            <span>Driver: {check.driver}</span>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AdminSystemHealthPage() {
  const { data, isLoading, error, refetch, isRefetching } = useQuery({
    queryKey: ['admin-system-health'],
    queryFn: () => adminApi.getSystemHealth(),
  });

  const health = extractObject(data);

  if (isLoading) return <LoadingSkeleton rows={6} />;
  if (error) return <ErrorState message="Failed to load system health" />;

  const services = [
    { key: 'server', label: 'Server', icon: Server, check: health.server || { status: 'healthy', message: 'Server is running' } },
    { key: 'api', label: 'API', icon: Globe, check: health.api || { status: 'healthy', message: 'API is operational' } },
    { key: 'database', label: 'Database', icon: Database, check: health.database },
    { key: 'cache', label: 'Redis Cache', icon: Cpu, check: health.cache },
    { key: 'queue', label: 'Queue', icon: LayoutGrid, check: health.queue },
    { key: 'storage', label: 'Storage', icon: HardDrive, check: health.storage },
  ];

  const allHealthy = services.every((s) => s.check?.status === 'healthy');

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <PageHeader title="System Health" description="Monitor platform services and performance" />
        <button
          onClick={() => refetch()}
          disabled={isRefetching}
          className="flex items-center gap-2 rounded-xl bg-white dark:bg-gray-800 px-4 py-2.5 text-sm font-semibold text-gray-700 dark:text-gray-300 ring-1 ring-gray-200 dark:ring-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 transition-all cursor-pointer"
        >
          <RefreshCw className={`h-4 w-4 ${isRefetching ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Overall Status Banner */}
      <div className={`rounded-2xl p-5 ${
        allHealthy
          ? 'bg-gradient-to-r from-emerald-500 to-emerald-600'
          : 'bg-gradient-to-r from-amber-500 to-red-500'
      } text-white shadow-lg`}>
        <div className="flex items-center gap-3">
          {allHealthy ? (
            <CheckCircle className="h-6 w-6" />
          ) : (
            <AlertTriangle className="h-6 w-6" />
          )}
          <div>
            <p className="font-bold text-lg">
              {allHealthy ? 'All Systems Operational' : 'Some Systems Need Attention'}
            </p>
            <p className="text-sm text-white/80">
              {allHealthy ? 'All services are running normally' : 'Check individual services for details'}
            </p>
          </div>
        </div>
      </div>

      {/* Server Uptime & Performance */}
      {(health.server?.uptime || health.server?.memory_usage || health.server?.load_averages) && (
        <div className="rounded-xl bg-white dark:bg-gray-800 shadow-sm ring-1 ring-gray-900/5 overflow-hidden">
          <div className="flex items-center gap-2 border-b border-gray-100 dark:border-gray-700 px-6 py-4">
            <Clock className="h-4 w-4 text-gray-400" />
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Server Performance</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-6">
            {health.server?.uptime && (
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-100 to-emerald-200 dark:from-emerald-900/30 dark:to-emerald-800/30">
                  <Clock className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Uptime</p>
                  <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">{health.server.uptime}</p>
                </div>
              </div>
            )}
            {health.server?.memory_usage && (
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-100 to-blue-200 dark:from-blue-900/30 dark:to-blue-800/30">
                  <Gauge className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Memory Usage</p>
                  <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">{health.server.memory_usage}</p>
                </div>
              </div>
            )}
            {health.server?.load_averages && (
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-100 to-amber-200 dark:from-amber-900/30 dark:to-amber-800/30">
                  <Thermometer className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                </div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Load Averages</p>
                  <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">{health.server.load_averages}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Health Check Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {services.map((service) => (
          <HealthCard
            key={service.key}
            label={service.label}
            icon={service.icon}
            check={service.check}
          />
        ))}
      </div>

      {/* Additional Information */}
      {health.additional && Object.keys(health.additional).length > 0 && (
        <div className="rounded-xl bg-white dark:bg-gray-800 shadow-sm ring-1 ring-gray-900/5 overflow-hidden">
          <div className="flex items-center gap-2 border-b border-gray-100 dark:border-gray-700 px-6 py-4">
            <Server className="h-4 w-4 text-gray-400" />
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Additional Information</h3>
          </div>
          <div className="divide-y divide-gray-50 dark:divide-gray-700/50">
            {Object.entries(health.additional).map(([key, value]) => (
              <div key={key} className="flex items-center justify-between px-6 py-3.5 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                <span className="text-sm text-gray-600 dark:text-gray-400 capitalize">
                  {key.replace(/_/g, ' ')}
                </span>
                <span className="text-sm font-mono font-medium text-gray-900 dark:text-gray-100">
                  {String(value)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Connection Status */}
      <div className="flex items-center gap-6 text-sm text-gray-500 dark:text-gray-400">
        <div className="flex items-center gap-2">
          <Wifi className="h-4 w-4 text-emerald-500" />
          <span>Last checked: just now</span>
        </div>
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-blue-500" />
          <span>{services.filter((s) => s.check?.status === 'healthy').length}/{services.length} services healthy</span>
        </div>
      </div>
    </div>
  );
}
