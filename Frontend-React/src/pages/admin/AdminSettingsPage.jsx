import { useEffect, useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import {
  Save,
  Settings,
  Users,
  Clock,
  Shield,
  FileText,
  Mail,
  Server,
  Bell,
  Trash2,
  Database,
} from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import LoadingSkeleton from '../../components/feedback/LoadingSkeleton';
import ErrorState from '../../components/feedback/ErrorState';
import Dialog from '../../components/common/Dialog';
import * as adminApi from '../../api/admin';
import { extractObject } from '../../utils/extract';

const FIELD_CONFIG = [
  {
    key: 'app_name',
    label: 'Application Name',
    type: 'text',
    icon: Settings,
    description: 'The display name of your platform',
  },
  {
    key: 'max_mentees_per_mentor',
    label: 'Max Mentees per Mentor',
    type: 'number',
    icon: Users,
    description: 'Maximum number of mentees assigned to each mentor',
  },
  {
    key: 'session_duration_minutes',
    label: 'Session Duration (minutes)',
    type: 'number',
    icon: Clock,
    description: 'Default duration for mentorship sessions',
  },
  {
    key: 'enable_mentor_verification',
    label: 'Enable Mentor Verification',
    type: 'toggle',
    icon: Shield,
    description: 'Require admin approval for new mentor applications',
  },
  {
    key: 'platform_description',
    label: 'Platform Description',
    type: 'textarea',
    icon: FileText,
    description: 'Brief description shown on landing pages',
  },
  {
    key: 'smtp_host',
    label: 'SMTP Host',
    type: 'text',
    icon: Server,
    description: 'SMTP server hostname for sending emails',
  },
  {
    key: 'smtp_port',
    label: 'SMTP Port',
    type: 'number',
    icon: Server,
    description: 'SMTP server port (e.g., 587 for TLS, 465 for SSL)',
  },
  {
    key: 'smtp_username',
    label: 'SMTP Username',
    type: 'text',
    icon: Mail,
    description: 'SMTP authentication username',
  },
  {
    key: 'smtp_password',
    label: 'SMTP Password',
    type: 'password',
    icon: Mail,
    description: 'SMTP authentication password',
  },
  {
    key: 'from_email',
    label: 'From Email',
    type: 'email',
    icon: Mail,
    description: 'Email address used as sender for outgoing emails',
  },
  {
    key: 'from_name',
    label: 'From Name',
    type: 'text',
    icon: Mail,
    description: 'Display name used as sender for outgoing emails',
  },
];

export default function AdminSettingsPage() {
  const queryClient = useQueryClient();
  const [confirmMaintenance, setConfirmMaintenance] = useState(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: () => adminApi.getSettings(),
  });

  const settings = useMemo(() => extractObject(data), [data]);

  const { register, handleSubmit, reset } = useForm({
    defaultValues: settings,
  });

  useEffect(() => {
    if (data) {
      reset(settings);
    }
  }, [data, settings, reset]);

  const updateMutation = useMutation({
    mutationFn: (formData) => adminApi.updateSettings({ settings: formData }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-settings'] });
      toast.success('Settings saved successfully');
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Failed to save'),
  });

  const { data: notifData } = useQuery({
    queryKey: ['admin-notification-settings'],
    queryFn: () => adminApi.getNotificationSettings(),
  });

  const notifSettings = useMemo(() => extractObject(notifData), [notifData]);
  const [emailEnabled, setEmailEnabled] = useState(true);
  const [pushEnabled, setPushEnabled] = useState(true);
  const [frequency, setFrequency] = useState('realtime');

  useEffect(() => {
    if (notifData) {
      setEmailEnabled(
        notifSettings.email_enabled === true ||
        notifSettings.email_enabled === 'true' ||
        notifSettings.email_enabled === '1' ||
        notifSettings.email_enabled === 1
      );
      setPushEnabled(
        notifSettings.push_enabled === true ||
        notifSettings.push_enabled === 'true' ||
        notifSettings.push_enabled === '1' ||
        notifSettings.push_enabled === 1
      );
      setFrequency(notifSettings.frequency || 'realtime');
    }
  }, [notifData, notifSettings]);

  const notifMutation = useMutation({
    mutationFn: (data) => adminApi.updateNotificationSettings(data),
    onSuccess: () => {
      toast.success('Notification settings saved');
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Failed to save notification settings'),
  });

  const clearCacheMutation = useMutation({
    mutationFn: () => adminApi.clearCache(),
    onSuccess: () => {
      toast.success('Cache cleared successfully');
      setConfirmMaintenance(null);
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Failed to clear cache'),
  });

  const clearLogsMutation = useMutation({
    mutationFn: () => adminApi.clearLogs(),
    onSuccess: () => {
      toast.success('Audit logs cleared successfully');
      setConfirmMaintenance(null);
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Failed to clear logs'),
  });

  if (isLoading) return <LoadingSkeleton rows={6} />;
  if (error) return <ErrorState message="Failed to load settings" />;

  return (
    <div className="space-y-6">
      <PageHeader title="System Settings" description="Configure platform settings and preferences" />

      <form onSubmit={handleSubmit((d) => updateMutation.mutate(d))} className="space-y-5">
        {FIELD_CONFIG.map((field) => {
          const Icon = field.icon;
          const isToggle = field.type === 'toggle';
          const isTextarea = field.type === 'textarea';
          const isPassword = field.type === 'password';

          return (
            <div
              key={field.key}
              className="rounded-xl bg-white dark:bg-gray-800 shadow-sm ring-1 ring-gray-900/5 overflow-hidden"
            >
              <div className="flex items-start gap-4 p-5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-500 shadow-sm">
                  <Icon className="h-5 w-5 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <label className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {field.label}
                      </label>
                      <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                        {field.description}
                      </p>
                    </div>

                    {isToggle && (
                      <label className="relative inline-flex cursor-pointer items-center">
                        <input
                          type="checkbox"
                          defaultChecked={settings[field.key] === true || settings[field.key] === 'true'}
                          {...register(field.key)}
                          className="peer sr-only"
                        />
                        <div className="h-6 w-11 rounded-full bg-gray-200 dark:bg-gray-700 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow-sm after:transition-all after:content-[''] peer-checked:bg-blue-600 peer-checked:after:translate-x-full peer-focus:ring-2 peer-focus:ring-blue-500/20" />
                      </label>
                    )}
                  </div>

                  {!isToggle && !isTextarea && (
                    <input
                      type={field.type}
                      defaultValue={settings[field.key] ?? ''}
                      {...register(field.key)}
                      placeholder={isPassword ? 'Enter password' : ''}
                      className="mt-3 w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-750 px-4 py-2.5 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                    />
                  )}

                  {isTextarea && (
                    <textarea
                      rows={4}
                      defaultValue={settings[field.key] ?? ''}
                      {...register(field.key)}
                      className="mt-3 w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-750 px-4 py-2.5 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20 outline-none transition-all resize-none"
                    />
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {/* Save Button */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="submit"
            disabled={updateMutation.isPending}
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-500/25 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer"
          >
            {updateMutation.isPending ? (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {updateMutation.isPending ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>

      {/* Notifications Settings */}
      <div className="rounded-xl bg-white dark:bg-gray-800 shadow-sm ring-1 ring-gray-900/5 overflow-hidden">
        <div className="flex items-center gap-3 border-b border-gray-100 dark:border-gray-700 px-6 py-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 shadow-sm">
            <Bell className="h-5 w-5 text-white" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Notification Settings</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">Configure how users receive notifications</p>
          </div>
        </div>
        <div className="p-6 space-y-6">
          {/* Email Notifications */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Mail className="h-5 w-5 text-gray-400" />
              <div>
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">Email Notifications</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Send notifications via email</p>
              </div>
            </div>
            <label className="relative inline-flex cursor-pointer items-center">
              <input
                type="checkbox"
                checked={emailEnabled}
                onChange={(e) => setEmailEnabled(e.target.checked)}
                className="peer sr-only"
              />
              <div className="h-6 w-11 rounded-full bg-gray-200 dark:bg-gray-700 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow-sm after:transition-all after:content-[''] peer-checked:bg-blue-600 peer-checked:after:translate-x-full peer-focus:ring-2 peer-focus:ring-blue-500/20" />
            </label>
          </div>

          {/* Push Notifications */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Bell className="h-5 w-5 text-gray-400" />
              <div>
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">Push Notifications</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Send push notifications to devices</p>
              </div>
            </div>
            <label className="relative inline-flex cursor-pointer items-center">
              <input
                type="checkbox"
                checked={pushEnabled}
                onChange={(e) => setPushEnabled(e.target.checked)}
                className="peer sr-only"
              />
              <div className="h-6 w-11 rounded-full bg-gray-200 dark:bg-gray-700 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow-sm after:transition-all after:content-[''] peer-checked:bg-blue-600 peer-checked:after:translate-x-full peer-focus:ring-2 peer-focus:ring-blue-500/20" />
            </label>
          </div>

          {/* Frequency */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Notification Frequency</label>
            <select
              value={frequency}
              onChange={(e) => setFrequency(e.target.value)}
              className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-750 px-4 py-2.5 text-sm text-gray-900 dark:text-gray-100 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
            >
              <option value="realtime">Real-time</option>
              <option value="daily">Daily digest</option>
              <option value="weekly">Weekly digest</option>
            </select>
          </div>

          <div className="flex justify-end">
            <button
              onClick={() => notifMutation.mutate({ email_enabled: emailEnabled, push_enabled: pushEnabled, frequency })}
              disabled={notifMutation.isPending}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:from-amber-600 hover:to-orange-600 disabled:opacity-50 transition-all cursor-pointer"
            >
              {notifMutation.isPending ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Save Notification Settings
            </button>
          </div>
        </div>
      </div>

      {/* Maintenance Section */}
      <div className="rounded-xl bg-white dark:bg-gray-800 shadow-sm ring-1 ring-gray-900/5 overflow-hidden">
        <div className="flex items-center gap-3 border-b border-gray-100 dark:border-gray-700 px-6 py-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-red-500 to-rose-500 shadow-sm">
            <Trash2 className="h-5 w-5 text-white" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Maintenance</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">System maintenance operations</p>
          </div>
        </div>
        <div className="p-6 flex flex-col sm:flex-row gap-4">
          <button
            onClick={() => setConfirmMaintenance('cache')}
            disabled={clearCacheMutation.isPending}
            className="flex items-center justify-center gap-2 rounded-xl bg-white dark:bg-gray-700 px-5 py-3 text-sm font-semibold text-amber-700 dark:text-amber-400 ring-1 ring-amber-200 dark:ring-amber-800 hover:bg-amber-50 dark:hover:bg-amber-900/20 disabled:opacity-50 transition-all cursor-pointer"
          >
            <Database className="h-4 w-4" />
            Clear Cache
          </button>
          <button
            onClick={() => setConfirmMaintenance('logs')}
            disabled={clearLogsMutation.isPending}
            className="flex items-center justify-center gap-2 rounded-xl bg-white dark:bg-gray-700 px-5 py-3 text-sm font-semibold text-red-700 dark:text-red-400 ring-1 ring-red-200 dark:ring-red-800 hover:bg-red-50 dark:hover:bg-red-900/20 disabled:opacity-50 transition-all cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
            Clear Audit Logs
          </button>
        </div>
      </div>

      <Dialog
        isOpen={!!confirmMaintenance}
        onClose={() => setConfirmMaintenance(null)}
        onConfirm={() => {
          if (confirmMaintenance === 'cache') clearCacheMutation.mutate();
          if (confirmMaintenance === 'logs') clearLogsMutation.mutate();
        }}
        loading={clearCacheMutation.isPending || clearLogsMutation.isPending}
        title={confirmMaintenance === 'cache' ? 'Clear Cache' : 'Clear Audit Logs'}
        message={
          confirmMaintenance === 'cache'
            ? 'Are you sure you want to clear the system cache? This may temporarily affect performance.'
            : 'Are you sure you want to clear all audit logs? This action cannot be undone.'
        }
        confirmLabel={confirmMaintenance === 'cache' ? 'Clear Cache' : 'Clear Logs'}
        variant="danger"
      />
    </div>
  );
}
