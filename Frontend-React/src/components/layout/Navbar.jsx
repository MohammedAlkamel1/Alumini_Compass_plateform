import { useState, useRef, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, Bell, LogOut, Sun, Moon, Settings, User, Calendar, Sparkles, FileText, UserCheck, MessageSquare, CheckCheck } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { formatDistanceToNow } from 'date-fns';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import Avatar from '../common/Avatar';
import * as notificationApi from '../../api/notification';
import { extractArray } from '../../utils/extract';

const TYPE_ICONS = {
  booking:        Calendar,
  recommendation: Sparkles,
  cv:             FileText,
  mentor:         UserCheck,
  message:        MessageSquare,
  system:         Settings,
  default:        Bell,
};

function BellDropdown({ onClose }) {
  const navigate   = useNavigate();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['notifications', 'dropdown'],
    queryFn:  () => notificationApi.list({ per_page: 8, filter: 'all' }),
    staleTime: 30_000,
  });

  const notifications = extractArray(data);
  const unread        = notifications.filter((n) => !n.is_read);

  const markReadMutation = useMutation({
    mutationFn: (id) => notificationApi.markAsRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notifications-unread-count'] });
    },
  });

  const markAllMutation = useMutation({
    mutationFn: () => notificationApi.markAllAsRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notifications-unread-count'] });
    },
  });

  const handleClick = (n) => {
    if (!n.is_read) {
      markReadMutation.mutate(n.id);
    }
    const url = n.data?.url;
    if (url) {
      navigate(url);
    }
    onClose();
  };

  return (
    <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-xl z-50 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-gray-700">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-blue-500" />
          <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">Notifications</span>
          {unread.length > 0 && (
            <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold bg-blue-500 text-white">
              {unread.length > 9 ? '9+' : unread.length}
            </span>
          )}
        </div>
        {unread.length > 0 && (
          <button
            onClick={() => markAllMutation.mutate()}
            disabled={markAllMutation.isPending}
            className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 cursor-pointer disabled:opacity-50"
          >
            <CheckCheck className="w-3 h-3" />
            Mark all read
          </button>
        )}
      </div>

      {/* List */}
      <div className="max-h-80 overflow-y-auto">
        {isLoading ? (
          <div className="py-8 text-center text-sm text-gray-400">Loading…</div>
        ) : notifications.length === 0 ? (
          <div className="py-10 text-center">
            <Bell className="w-8 h-8 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
            <p className="text-sm text-gray-500 dark:text-gray-400">No notifications yet</p>
          </div>
        ) : (
          notifications.map((n) => {
            const Icon  = TYPE_ICONS[n.type] || TYPE_ICONS.default;
            const isNew = !n.is_read;
            return (
              <button
                key={n.id}
                onClick={() => handleClick(n)}
                className={`w-full text-left flex items-start gap-3 px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors cursor-pointer border-b border-gray-50 dark:border-gray-700/50 last:border-b-0 ${
                  isNew ? 'bg-blue-50/60 dark:bg-blue-900/10' : ''
                }`}
              >
                <div className={`flex-shrink-0 mt-0.5 p-1.5 rounded-lg ${
                  n.type === 'booking'        ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400' :
                  n.type === 'recommendation' ? 'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400' :
                  n.type === 'cv'             ? 'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400' :
                  n.type === 'mentor'         ? 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400' :
                  n.type === 'message'        ? 'bg-indigo-100 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400' :
                  'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400'
                }`}>
                  <Icon className="w-3.5 h-3.5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <p className={`text-xs leading-snug ${isNew ? 'font-semibold text-gray-900 dark:text-gray-100' : 'text-gray-700 dark:text-gray-300'}`}>
                      {n.title}
                    </p>
                    {isNew && (
                      <span className="flex-shrink-0 w-1.5 h-1.5 mt-1 rounded-full bg-blue-500" />
                    )}
                  </div>
                  {n.body && (
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 line-clamp-2">{n.body}</p>
                  )}
                  <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1">
                    {n.created_at ? formatDistanceToNow(new Date(n.created_at), { addSuffix: true }) : ''}
                  </p>
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Footer */}
      <div className="px-4 py-2.5 border-t border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
        <Link
          to="/notifications"
          onClick={onClose}
          className="block text-center text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
        >
          View all notifications
        </Link>
      </div>
    </div>
  );
}

export default function Navbar({ onMenuToggle, title, children }) {
  const { user, logout }  = useAuth();
  const { isDark, setTheme } = useTheme();
  const queryClient       = useQueryClient();
  const [dropdownOpen,  setDropdownOpen]  = useState(false);
  const [bellOpen,      setBellOpen]      = useState(false);
  const dropdownRef = useRef(null);
  const bellRef     = useRef(null);

  // Poll unread count every 60 seconds
  const { data: unreadData } = useQuery({
    queryKey:  ['notifications-unread-count'],
    queryFn:   () => notificationApi.unreadCount(),
    staleTime: 30_000,
    refetchInterval: 60_000,
    enabled:   !!user,
  });

  const unreadCount = unreadData?.data?.data?.unread_count ?? 0;

  const closeAll = useCallback(() => {
    setDropdownOpen(false);
    setBellOpen(false);
  }, []);

  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
      if (bellRef.current && !bellRef.current.contains(e.target)) {
        setBellOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleBellToggle = () => {
    setBellOpen((prev) => {
      if (!prev) {
        // Refresh dropdown data when opening
        queryClient.invalidateQueries({ queryKey: ['notifications', 'dropdown'] });
      }
      return !prev;
    });
    setDropdownOpen(false);
  };

  const isAdmin = user?.role?.toLowerCase?.() === 'admin';

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between h-16 px-4 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuToggle}
          aria-label="Toggle sidebar"
          className="lg:hidden p-2 rounded-md text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer"
        >
          <Menu className="w-5 h-5" />
        </button>
        {title && (
          <h1 className="text-lg font-semibold text-gray-900 dark:text-gray-100 truncate">
            {title}
          </h1>
        )}
        {children}
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={() => setTheme(isDark ? 'light' : 'dark')}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          className="p-2 rounded-md text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer"
        >
          {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </button>

        {/* Bell with dropdown */}
        <div className="relative" ref={bellRef}>
          <button
            id="bell-button"
            onClick={handleBellToggle}
            aria-label="Notifications"
            aria-expanded={bellOpen}
            className="relative p-2 rounded-md text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 inline-flex items-center justify-center min-w-[16px] h-4 px-0.5 rounded-full text-[9px] font-bold bg-red-500 text-white leading-none">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>

          {bellOpen && (
            <BellDropdown onClose={() => setBellOpen(false)} />
          )}
        </div>

        {user && (
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => { setDropdownOpen((prev) => !prev); setBellOpen(false); }}
              aria-label="User menu"
              aria-expanded={dropdownOpen}
              className="flex items-center gap-2 p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors cursor-pointer"
            >
              <Avatar name={user.name} size="sm" />
              <span className="hidden sm:block text-sm font-medium text-gray-700 dark:text-gray-300">
                {user.name}
              </span>
            </button>

            {dropdownOpen && (
              <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-lg py-1 z-50">
                <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-700">
                  <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">
                    {user.name}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 capitalize">
                    {user.role}
                  </p>
                </div>
                <Link
                  to="/profile"
                  onClick={closeAll}
                  className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-gray-600 hover:bg-gray-50 dark:text-gray-400 dark:hover:bg-gray-700"
                >
                  <User className="w-4 h-4" />
                  Profile
                </Link>
                <Link
                  to="/settings"
                  onClick={closeAll}
                  className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-gray-600 hover:bg-gray-50 dark:text-gray-400 dark:hover:bg-gray-700"
                >
                  <Settings className="w-4 h-4" />
                  Settings
                </Link>
                {isAdmin && (
                  <Link
                    to="/admin"
                    onClick={closeAll}
                    className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-gray-600 hover:bg-gray-50 dark:text-gray-400 dark:hover:bg-gray-700"
                  >
                    <Settings className="w-4 h-4" />
                    Admin Panel
                  </Link>
                )}
                <div className="border-t border-gray-100 dark:border-gray-700 mt-1">
                  <button
                    onClick={() => {
                      closeAll();
                      logout();
                    }}
                    className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    Logout
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
