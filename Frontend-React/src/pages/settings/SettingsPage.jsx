import { useState, useEffect } from 'react';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import {
  Lock,
  Eye,
  EyeOff,
  AlertTriangle,
  Settings,
  Trash2,
  CheckCircle,
  Loader2,
  Clock,
  Save,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import { useAuth } from '../../contexts/AuthContext';
import * as authApi from '../../api/auth';
import * as profileApi from '../../api/profile';

function PasswordStrength({ password }) {
  const getStrength = () => {
    let score = 0;
    if (password.length >= 8) score++;
    if (password.length >= 12) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[a-z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    return score;
  };

  const strength = getStrength();
  const labels = ['Very Weak', 'Weak', 'Fair', 'Good', 'Strong', 'Very Strong'];
  const colors = [
    'bg-red-500',
    'bg-orange-500',
    'bg-yellow-500',
    'bg-lime-500',
    'bg-green-500',
    'bg-emerald-500',
  ];

  if (!password) return null;

  return (
    <div className="space-y-1.5">
      <div className="flex gap-1">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
              i < strength ? colors[strength - 1] : 'bg-gray-200 dark:bg-gray-700'
            }`}
          />
        ))}
      </div>
      <p className="text-xs text-gray-500 dark:text-gray-400">
        Password strength:{' '}
        <span className={`font-medium ${strength >= 4 ? 'text-green-600 dark:text-green-400' : strength >= 2 ? 'text-yellow-600 dark:text-yellow-400' : 'text-red-600 dark:text-red-400'}`}>
          {labels[strength - 1] || 'Very Weak'}
        </span>
      </p>
    </div>
  );
}

function ChangePasswordSection() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [success, setSuccess] = useState(false);

  const changePasswordMutation = useMutation({
    mutationFn: (data) => authApi.changePassword(data),
    onSuccess: () => {
      toast.success('Password updated successfully!');
      setSuccess(true);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setSuccess(false), 3000);
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Failed to update password');
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    if (newPassword.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }
    changePasswordMutation.mutate({
      current_password: currentPassword,
      new_password: newPassword,
      new_password_confirmation: confirmPassword,
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-900/20">
          <Lock className="w-5 h-5 text-blue-600 dark:text-blue-400" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Change Password</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">Update your password to keep your account secure</p>
        </div>
      </div>

      {success && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800">
          <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0" />
          <p className="text-sm text-green-700 dark:text-green-300">Password has been updated successfully.</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <div className="relative">
            <Input
              label="Current Password"
              type={showCurrent ? 'text' : 'password'}
              placeholder="Enter your current password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
            />
            <button
              type="button"
              onClick={() => setShowCurrent(!showCurrent)}
              className="absolute right-3 top-[38px] text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
            >
              {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div>
          <div className="relative">
            <Input
              label="New Password"
              type={showNew ? 'text' : 'password'}
              placeholder="Enter your new password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
            <button
              type="button"
              onClick={() => setShowNew(!showNew)}
              className="absolute right-3 top-[38px] text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
            >
              {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <PasswordStrength password={newPassword} />
        </div>

        <div>
          <div className="relative">
            <Input
              label="Confirm New Password"
              type={showConfirm ? 'text' : 'password'}
              placeholder="Confirm your new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
            <button
              type="button"
              onClick={() => setShowConfirm(!showConfirm)}
              className="absolute right-3 top-[38px] text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
            >
              {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {confirmPassword && newPassword !== confirmPassword && (
            <p className="text-xs text-red-500 dark:text-red-400 mt-1">Passwords do not match</p>
          )}
        </div>

        <div className="flex justify-end pt-2">
          <Button
            type="submit"
            loading={changePasswordMutation.isPending}
            disabled={!currentPassword || !newPassword || !confirmPassword || newPassword !== confirmPassword}
            icon={changePasswordMutation.isPending ? Loader2 : Lock}
          >
            Update Password
          </Button>
        </div>
      </form>
    </div>
  );
}

function DeleteAccountSection() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [showConfirm, setShowConfirm] = useState(false);

  const deleteMutation = useMutation({
    mutationFn: (data) => profileApi.deleteAccount(data),
    onSuccess: () => {
      toast.success('Account deleted successfully.');
      logout();
      navigate('/login');
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Failed to delete account');
    },
  });

  const handleDelete = () => {
    deleteMutation.mutate({ password });
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-red-50 dark:bg-red-900/20">
          <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-red-700 dark:text-red-400">Delete Account</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">Permanently remove your account and all data</p>
        </div>
      </div>

      <div className="p-4 rounded-lg bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-800/50">
        <h4 className="text-sm font-semibold text-red-800 dark:text-red-300 mb-2">
          What happens when you delete your account:
        </h4>
        <ul className="text-sm text-red-700 dark:text-red-400 space-y-1.5 list-disc list-inside">
          <li>All your profile data will be permanently removed</li>
          <li>Your mentorship history and bookings will be deleted</li>
          <li>You will lose access to all platform features</li>
          <li>This action cannot be undone</li>
        </ul>
      </div>

      {!showConfirm ? (
        <Button
          variant="danger"
          icon={Trash2}
          onClick={() => setShowConfirm(true)}
        >
          Delete My Account
        </Button>
      ) : (
        <div className="space-y-4">
          <div className="p-4 rounded-lg bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700">
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
              Are you absolutely sure? This action cannot be undone. Please enter your password to confirm.
            </p>
            <Input
              label="Confirm Password"
              type="password"
              placeholder="Enter your password to confirm deletion"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <div className="flex gap-3">
            <Button
              variant="danger"
              loading={deleteMutation.isPending}
              disabled={!password || deleteMutation.isPending}
              icon={deleteMutation.isPending ? Loader2 : Trash2}
              onClick={handleDelete}
            >
              {deleteMutation.isPending ? 'Deleting...' : 'Yes, Delete My Account'}
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setShowConfirm(false);
                setPassword('');
              }}
              disabled={deleteMutation.isPending}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

const DURATION_OPTIONS = [
  { value: '30', label: '30 minutes' },
  { value: '45', label: '45 minutes' },
  { value: '60', label: '60 minutes' },
  { value: '90', label: '90 minutes' },
];

const BUFFER_OPTIONS = [
  { value: '0', label: 'No buffer' },
  { value: '5', label: '5 minutes' },
  { value: '10', label: '10 minutes' },
  { value: '15', label: '15 minutes' },
  { value: '30', label: '30 minutes' },
];

const DEFAULT_MENTOR_PREFS = {
  defaultDuration: '60',
  autoAccept: false,
  bufferTime: '0',
  maxSessionsPerDay: 5,
};

function MentorPreferencesSection() {
  const [prefs, setPrefs] = useState(() => {
    try {
      const saved = localStorage.getItem('mentor_preferences');
      return saved ? { ...DEFAULT_MENTOR_PREFS, ...JSON.parse(saved) } : DEFAULT_MENTOR_PREFS;
    } catch {
      return DEFAULT_MENTOR_PREFS;
    }
  });

  const handleChange = (key, value) => {
    setPrefs((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = () => {
    localStorage.setItem('mentor_preferences', JSON.stringify(prefs));
    toast.success('Mentor preferences saved!');
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-900/20">
          <Settings className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Mentor Preferences</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">Configure your mentoring session defaults</p>
        </div>
      </div>

      <div className="space-y-4">
        <Select
          label="Default Session Duration"
          options={DURATION_OPTIONS}
          value={prefs.defaultDuration}
          onChange={(e) => handleChange('defaultDuration', e.target.value)}
        />

        <div className="flex items-center justify-between p-4 rounded-lg bg-gray-50 dark:bg-gray-700/50 border border-gray-100 dark:border-gray-600">
          <div className="flex items-center gap-3">
            {prefs.autoAccept ? (
              <ToggleRight className="w-8 h-8 text-emerald-500 cursor-pointer" onClick={() => handleChange('autoAccept', false)} />
            ) : (
              <ToggleLeft className="w-8 h-8 text-gray-400 cursor-pointer" onClick={() => handleChange('autoAccept', true)} />
            )}
            <div>
              <p className="text-sm font-medium text-gray-900 dark:text-gray-100">Auto-accept Bookings</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Automatically confirm incoming booking requests</p>
            </div>
          </div>
        </div>

        <Select
          label="Buffer Time Between Sessions"
          options={BUFFER_OPTIONS}
          value={prefs.bufferTime}
          onChange={(e) => handleChange('bufferTime', e.target.value)}
        />

        <Input
          label="Maximum Sessions Per Day"
          type="number"
          min={1}
          max={10}
          value={prefs.maxSessionsPerDay}
          onChange={(e) => handleChange('maxSessionsPerDay', Math.min(10, Math.max(1, parseInt(e.target.value) || 1)))}
        />
      </div>

      <div className="flex justify-end pt-2">
        <Button icon={Save} onClick={handleSave}>
          Save Preferences
        </Button>
      </div>
    </div>
  );
}

const sidebarSections = [
  { id: 'account', label: 'Account Settings', icon: Settings },
  { id: 'danger', label: 'Danger Zone', icon: AlertTriangle },
];

export default function SettingsPage() {
  const [activeSection, setActiveSection] = useState('account');
  const { isMentor } = useAuth();

  const sidebarItems = isMentor
    ? [
        ...sidebarSections.slice(0, 1),
        { id: 'mentor', label: 'Mentor Preferences', icon: Clock },
        ...sidebarSections.slice(1),
      ]
    : sidebarSections;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Manage your account settings and preferences"
      />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-1">
          <Card padding="sm" className="sticky top-6">
            <nav className="space-y-1">
              {sidebarItems.map((section) => {
                const Icon = section.icon;
                const isActive = activeSection === section.id;
                const isDanger = section.id === 'danger';
                const isMentorSection = section.id === 'mentor';
                return (
                  <button
                    key={section.id}
                    onClick={() => setActiveSection(section.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left ${
                      isActive
                        ? isDanger
                          ? 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400'
                          : isMentorSection
                            ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400'
                            : 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400'
                        : isDanger
                          ? 'text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/10'
                          : isMentorSection
                            ? 'text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/10'
                            : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                    }`}
                  >
                    <Icon className="w-4 h-4 flex-shrink-0" />
                    {section.label}
                  </button>
                );
              })}
            </nav>
          </Card>
        </div>

        <div className="lg:col-span-3">
          {activeSection === 'account' && (
            <Card padding="lg">
              <ChangePasswordSection />
            </Card>
          )}

          {activeSection === 'mentor' && isMentor && (
            <Card padding="lg">
              <MentorPreferencesSection />
            </Card>
          )}

          {activeSection === 'danger' && (
            <Card padding="lg" className="border-2 border-red-200 dark:border-red-800/50">
              <DeleteAccountSection />
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
