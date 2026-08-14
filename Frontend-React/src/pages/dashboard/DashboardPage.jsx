import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import {
  Calendar,
  Users,
  Sparkles,
  Bell,
  ChevronRight,
  FileText,
  Clock,
  CheckCircle,
  AlertCircle,
  BarChart3,
  Settings,
  Shield,
  Activity,
  TrendingUp,
  ArrowRight,
  Star,
  Briefcase,
  BookOpen,
  Target,
  Zap,
  RefreshCw,
  User,
} from 'lucide-react';
import StatsCard from '../../components/common/StatsCard';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import { useAuth } from '../../contexts/AuthContext';
import { list as getBookings } from '../../api/booking';
import { list as listMentors } from '../../api/mentor';
import { list as getNotifications } from '../../api/notification';
import { getKpis } from '../../api/admin';
import { getMyProfile } from '../../api/profile';
import * as recommendationApi from '../../api/recommendation';
import { extractArray, extractObject } from '../../utils/extract';
import LoadingSkeleton from '../../components/feedback/LoadingSkeleton';
import ErrorState from '../../components/feedback/ErrorState';

const gradientColors = [
  'from-blue-500 to-blue-600',
  'from-green-500 to-emerald-600',
  'from-purple-500 to-violet-600',
  'from-amber-500 to-orange-600',
  'from-pink-500 to-rose-600',
  'from-indigo-500 to-blue-600',
];

function StudentDashboard({ user }) {
  const navigate = useNavigate();
  const {
    data: bookingsData,
    isLoading: bookingsLoading,
    error: bookingsErr,
  } = useQuery({
    queryKey: ['dashboard-bookings'],
    queryFn: () => getBookings({ per_page: 100 }),
  });


  const {
    data: mentorsData,
    isLoading: mentorsLoading,
  } = useQuery({
    queryKey: ['dashboard-mentors'],
    queryFn: () => listMentors({ sort: 'recent', per_page: 5 }),
  });

  const {
    data: notifData,
    isLoading: notifLoading,
  } = useQuery({
    queryKey: ['dashboard-notifications'],
    queryFn: () => getNotifications({ per_page: 8 }),
  });

  const {
    data: profileData,
    isLoading: profileLoading,
  } = useQuery({
    queryKey: ['dashboard-profile'],
    queryFn: () => getMyProfile(),
  });

  const completion = profileData?.data?.data?.profile?.completion_score ?? profileData?.data?.profile?.completion_score ?? 0;
  const isProfileComplete = completion >= 100;

  const {
    data: recsData,
    isLoading: recsLoading,
  } = useQuery({
    queryKey: ['dashboard-recommendations'],
    queryFn: () => recommendationApi.getPersonalized(),
    enabled: isProfileComplete,
  });

  const rawBookings = extractArray(bookingsData);
  const recentBookings = rawBookings.map(b => {
    if (!b.starts_at) return b;
    const startDate = new Date(b.starts_at);
    const endDate = new Date(b.ends_at);
    return {
      ...b,
      date: startDate.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }),
      start_time: startDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      end_time: endDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
  });

  const featuredMentors = extractArray(mentorsData);
  const recommendedMentors = extractArray(recsData);
  const notificationItems = extractArray(notifData);
  const pendingBookings = recentBookings.filter((b) => b.status === 'pending');
  const upcomingBookings = recentBookings.filter((b) => b.status === 'confirmed');


  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-700 p-8 text-white shadow-xl">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -bottom-10 -left-10 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
        <div className="relative z-10">
          <h1 className="text-3xl font-bold">
            Welcome back, {user?.name?.split(' ')[0] || 'Student'}!
          </h1>
          <p className="mt-2 text-blue-100 text-lg">
            Find mentors and grow your career
          </p>
          <div className="mt-4 flex items-center gap-6 text-sm">
            <span className="flex items-center gap-1">
              <Calendar className="w-4 h-4" />
              {upcomingBookings.length} upcoming sessions
            </span>
            <span className="flex items-center gap-1">
              <Clock className="w-4 h-4" />
              {pendingBookings.length} pending requests
            </span>
          </div>
        </div>
      </div>

      {/* Profile Completion Card */}
      <Link to="/profile">
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 hover:shadow-md transition-all duration-200">
          <div className="flex items-center gap-5">
            <div className="relative inline-flex items-center justify-center shrink-0">
              <svg width="60" height="60" className="-rotate-90">
                <circle
                  cx="30"
                  cy="30"
                  r="24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="5"
                  className="text-gray-200 dark:text-gray-700"
                />
                <circle
                  cx="30"
                  cy="30"
                  r="24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 24}
                  strokeDashoffset={2 * Math.PI * 24 - (completion / 100) * 2 * Math.PI * 24}
                  className={`transition-all duration-700 ease-out ${
                    completion >= 80
                      ? 'text-green-500'
                      : completion >= 50
                        ? 'text-amber-500'
                        : 'text-red-500'
                  }`}
                />
              </svg>
              <div className="absolute flex flex-col items-center">
                <span
                  className={`text-sm font-bold ${
                    completion >= 80
                      ? 'text-green-500'
                      : completion >= 50
                        ? 'text-amber-500'
                        : 'text-red-500'
                  }`}
                >
                  {profileLoading ? '...' : `${completion}%`}
                </span>
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                Complete Your Profile
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                {completion >= 80
                  ? 'Your profile looks great! Keep it updated.'
                  : completion >= 50
                    ? 'Almost there! Add more details to stand out.'
                    : 'Add your info to help mentors find you and get better recommendations.'}
              </p>
              <div className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden mt-3">
                <div
                  className={`h-full rounded-full transition-all duration-700 ease-out ${
                    completion >= 80
                      ? 'bg-green-500'
                      : completion >= 50
                        ? 'bg-amber-500'
                        : 'bg-red-500'
                  }`}
                  style={{ width: `${completion}%` }}
                />
              </div>
            </div>
            <Target className="w-5 h-5 text-gray-400 dark:text-gray-500 shrink-0" />
          </div>
        </div>
      </Link>

      {/* AI Recommendation Preview */}
      {isProfileComplete && recommendedMentors.length > 0 && (
        <Card padding="lg" className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20 border-blue-100 dark:border-blue-900/30">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 rounded-xl shrink-0">
                <Sparkles className="w-6 h-6 animate-pulse text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                  AI Recommendation Preview
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  Meet <span className="font-semibold text-blue-600 dark:text-blue-400">{recommendedMentors[0].name}</span>, your top alumni match with a {Math.round(recommendedMentors[0].match_score)}% match score!
                </p>
              </div>
            </div>
            <Link to={`/mentors/${recommendedMentors[0].mentor_id}`}>
              <Button size="sm" icon={ArrowRight}>
                View Profile
              </Button>
            </Link>
          </div>
        </Card>
      )}

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link to="/bookings">
          <StatsCard
            title="Upcoming Sessions"
            value={bookingsLoading ? '...' : upcomingBookings.length}
            icon={Calendar}
            color="blue"
          />
        </Link>
        <Link to="/bookings">
          <StatsCard
            title="Completed Sessions"
            value={bookingsLoading ? '...' : recentBookings.filter(b => b.status === 'completed').length}
            icon={CheckCircle}
            color="green"
          />
        </Link>
        <Link to="/recommendations">
          <StatsCard title="Recommendations" value="Explore" icon={Sparkles} color="purple" />
        </Link>
        <Link to="/notifications">
          <StatsCard
            title="Notifications"
            value={notifLoading ? '...' : notificationItems.length}
            icon={Bell}
            color="amber"
          />
        </Link>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Recent Bookings - Horizontal Scroll */}
        <div className="xl:col-span-2">
          <Card padding="lg">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">
                Recent Bookings
              </h2>
              <Link
                to="/bookings"
                className="text-sm text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
              >
                View all <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
            {bookingsLoading ? (
              <LoadingSkeleton rows={3} />
            ) : bookingsErr ? (
              <ErrorState message="Failed to load bookings" />
            ) : !recentBookings.length ? (
              <div className="text-center py-8">
                <Calendar className="w-12 h-12 mx-auto text-gray-300 dark:text-gray-600 mb-3" />
                <p className="text-gray-500 dark:text-gray-400 text-sm">
                  No bookings yet.{' '}
                  <Link
                    to="/mentors"
                    className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
                  >
                    Find a mentor
                  </Link>
                </p>
              </div>
            ) : (
              <div className="flex gap-4 overflow-x-auto pb-2 -mx-2 px-2 scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-gray-600">
                {recentBookings.slice(0, 6).map((b, idx) => (
                  <div
                    key={b.id}
                    role="link"
                    tabIndex={0}
                    onClick={() => navigate(`/bookings/${b.id}`)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        navigate(`/bookings/${b.id}`);
                      }
                    }}
                    className="flex-shrink-0 w-64 p-4 rounded-xl bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-700 dark:to-gray-800 border border-gray-200 dark:border-gray-700 hover:shadow-lg transition-all duration-200 cursor-pointer"
                  >
                    <div className="flex items-center gap-3 mb-3">
                      <div
                        className={`w-10 h-10 rounded-full bg-gradient-to-br ${gradientColors[idx % gradientColors.length]} flex items-center justify-center text-white text-sm font-bold`}
                      >
                        {b.mentor?.name?.charAt(0) || 'M'}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">
                          {b.mentor?.name || `Mentor #${b.mentor_id}`}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {b.date}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {b.start_time?.slice(0, 5)} - {b.end_time?.slice(0, 5)}
                      </p>
                      <div className="flex items-center gap-2">
                        {b.status === 'confirmed' && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/video?booking=${b.id}`);
                            }}
                            className="px-2.5 py-1 text-[10px] font-medium bg-green-600 text-white rounded-full hover:bg-green-700 transition-colors"
                          >
                            Join
                          </button>
                        )}
                        <span
                          className={`text-xs font-medium px-2 py-1 rounded-full ${
                            b.status === 'confirmed'
                              ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                              : b.status === 'pending'
                                ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400'
                                : b.status === 'completed'
                                  ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                                  : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300'
                          }`}
                        >
                          {b.status}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Recommended Mentors */}
        <div>
          <Card padding="lg" className="h-full">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">
                Recommended For You
              </h2>
              <Link
                to="/recommendations"
                className="text-sm text-purple-600 dark:text-purple-400 hover:underline inline-flex items-center gap-1"
              >
                View all <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
            {!isProfileComplete ? (
              <div className="text-center py-8">
                <Sparkles className="w-12 h-12 mx-auto text-gray-300 dark:text-gray-600 mb-3" />
                <p className="text-gray-500 dark:text-gray-400 text-sm mb-4">
                  Complete your profile to receive personalized mentor recommendations.
                </p>
                <Link to="/profile">
                  <Button size="sm" icon={User}>
                    Complete Profile
                  </Button>
                </Link>
              </div>
            ) : recsLoading ? (
              <LoadingSkeleton rows={3} />
            ) : !recommendedMentors.length ? (
              <div className="text-center py-8">
                <Sparkles className="w-12 h-12 mx-auto text-gray-300 dark:text-gray-600 mb-3" />
                <p className="text-gray-500 dark:text-gray-400 text-sm">
                  No recommendations yet
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {recommendedMentors.slice(0, 3).map((mentor, idx) => (
                  <Link
                    key={mentor.mentor_id || mentor.id}
                    to={`/mentors/${mentor.mentor_id || mentor.id}`}
                    className="flex items-center gap-3 p-3 rounded-xl bg-gradient-to-r from-purple-50 to-indigo-50 dark:from-purple-900/20 dark:to-indigo-900/20 border border-purple-100 dark:border-purple-800/30 hover:shadow-md transition-all duration-200"
                  >
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center text-white font-bold text-lg shrink-0">
                      {mentor.name?.charAt(0) || 'M'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">
                        {mentor.name}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                        {mentor.bio || 'Alumni Mentor'}
                      </p>
                    </div>
                    <div className="text-right">
                      <div className="flex items-center gap-1 text-amber-500">
                        <Star className="w-3 h-3 fill-current" />
                        <span className="text-xs font-bold">
                          {Math.round(mentor.match_score || 0)}%
                        </span>
                      </div>
                      <p className="text-[10px] text-gray-400">Match</p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Quick Actions */}
        <Card padding="lg">
          <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-6">
            Quick Actions
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Link
              to="/mentors"
              className="group flex flex-col items-center gap-3 p-5 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 text-white hover:shadow-xl transition-all duration-200 hover:-translate-y-1"
            >
              <Users className="w-8 h-8 group-hover:scale-110 transition-transform" />
              <div className="text-center">
                <p className="text-sm font-semibold">Browse Mentors</p>
                <p className="text-xs text-blue-100">Find your perfect match</p>
              </div>
            </Link>
            <Link
              to="/cv"
              className="group flex flex-col items-center gap-3 p-5 rounded-xl bg-gradient-to-br from-purple-500 to-violet-600 text-white hover:shadow-xl transition-all duration-200 hover:-translate-y-1"
            >
              <FileText className="w-8 h-8 group-hover:scale-110 transition-transform" />
              <div className="text-center">
                <p className="text-sm font-semibold">Analyze CV</p>
                <p className="text-xs text-purple-100">Get AI suggestions</p>
              </div>
            </Link>
            <Link
              to="/notifications"
              className="group flex flex-col items-center gap-3 p-5 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white hover:shadow-xl transition-all duration-200 hover:-translate-y-1"
            >
              <Bell className="w-8 h-8 group-hover:scale-110 transition-transform" />
              <div className="text-center">
                <p className="text-sm font-semibold">Notifications</p>
                <p className="text-xs text-amber-100">Check updates</p>
              </div>
            </Link>
          </div>
        </Card>

        {/* Activity Feed */}
        <Card padding="lg">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">
              Recent Activity
            </h2>
            <Link
              to="/notifications"
              className="text-sm text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
            >
              View all <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
          {notifLoading ? (
            <LoadingSkeleton rows={4} />
          ) : !notificationItems.length ? (
            <div className="text-center py-8">
              <Bell className="w-12 h-12 mx-auto text-gray-300 dark:text-gray-600 mb-3" />
              <p className="text-gray-500 dark:text-gray-400 text-sm">
                No recent activity
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {notificationItems.slice(0, 5).map((notif) => (
                <div
                  key={notif.id}
                  className="flex items-start gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-700/50 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                >
                  <div className={`p-2 rounded-full shrink-0 ${
                    notif.type === 'booking'
                      ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400'
                      : notif.type === 'message'
                        ? 'bg-green-100 dark:bg-green-900/40 text-green-600 dark:text-green-400'
                        : 'bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400'
                  }`}>
                    <Bell className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-gray-900 dark:text-gray-100 line-clamp-2">
                      {notif.message || notif.title || 'Notification'}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      {notif.created_at
                        ? new Date(notif.created_at).toLocaleDateString()
                        : 'Recently'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

function MentorDashboard({ user }) {
  const navigate = useNavigate();
  const {
    data: bookingsData,
    isLoading: bookingsLoading,
    error: bookingsErr,
  } = useQuery({
    queryKey: ['dashboard-mentor-bookings'],
    queryFn: () => getBookings({ per_page: 100 }),
  });


  const {
    data: notifData,
    isLoading: notifLoading,
  } = useQuery({
    queryKey: ['dashboard-mentor-notifications'],
    queryFn: () => getNotifications({ per_page: 5 }),
  });

  const rawBookings = extractArray(bookingsData);
  const allBookings = rawBookings.map(b => {
    if (!b.starts_at) return b;
    const startDate = new Date(b.starts_at);
    const endDate = new Date(b.ends_at);
    return {
      ...b,
      date: startDate.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }),
      start_time: startDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      end_time: endDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
  });

  const notificationItems = extractArray(notifData);

  const todayStr = new Date().toDateString();
  const todayBookings = allBookings.filter((b) => {
    if (!b.starts_at) return false;
    return new Date(b.starts_at).toDateString() === todayStr && b.status !== 'cancelled';
  });
  const pendingBookings = allBookings.filter((b) => b.status === 'pending');
  const completedBookings = allBookings.filter((b) => b.status === 'completed');
  
  // Compute stats from available booking data
  const totalSessions = allBookings.length;
  const completedSessionsCount = completedBookings.length;
  const hoursMentored = completedSessionsCount;
  const statsLoading = bookingsLoading;
  const mentorStats = {
    average_rating: null,
    completion_rate: totalSessions > 0 ? Math.round((completedSessionsCount / totalSessions) * 100) : 0,
  };

  const {
    data: profileData,
    isLoading: profileLoading,
  } = useQuery({
    queryKey: ['dashboard-mentor-profile'],
    queryFn: () => getMyProfile(),
  });

  const completion = profileData?.data?.data?.profile?.completion_score ?? profileData?.data?.profile?.completion_score ?? 0;

  const verificationStatus = user?.mentor_profile?.verification_status || user?.mentor_profile?.approval_status;
  const isVerified = verificationStatus === 'verified' || verificationStatus === 'approved';

  return (
    <div className="space-y-8">
      {/* Profile Completion Card */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row items-center gap-5 justify-between">
          <div className="flex items-center gap-5 flex-1 min-w-0">
            <div className="relative inline-flex items-center justify-center shrink-0">
              <svg width="60" height="60" className="-rotate-90">
                <circle
                  cx="30"
                  cy="30"
                  r="24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="5"
                  className="text-gray-200 dark:text-gray-700"
                />
                <circle
                  cx="30"
                  cy="30"
                  r="24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 24}
                  strokeDashoffset={2 * Math.PI * 24 - (completion / 100) * 2 * Math.PI * 24}
                  className="transition-all duration-700 ease-out text-green-500"
                />
              </svg>
              <div className="absolute flex flex-col items-center">
                <span className="text-sm font-bold text-green-500">
                  {profileLoading ? '...' : `${completion}%`}
                </span>
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                Profile Setup Status
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Your mentor profile is {completion}% complete. Keep it at 100% to remain active and visible in student recommendations.
              </p>
            </div>
          </div>
          <Link to="/profile" className="shrink-0 w-full sm:w-auto">
            <Button variant="outline" size="sm" icon={User} className="w-full">
              Edit Profile
            </Button>
          </Link>
        </div>
      </div>
      {/* Pending Verification Banner */}
      {!isVerified && (
        <div className="rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 p-5 flex items-start gap-4">
          <div className="flex-shrink-0 w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-800/40 flex items-center justify-center">
            <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-amber-800 dark:text-amber-200">
              Verification Pending
            </h3>
            <p className="text-sm text-amber-700 dark:text-amber-300 mt-1">
              Your mentor account is awaiting admin verification. You'll receive a notification once approved. Some features may be limited until verification is complete.
            </p>
          </div>
        </div>
      )}

      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-700 p-8 text-white shadow-xl">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -bottom-10 -left-10 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
        <div className="relative z-10">
          <h1 className="text-3xl font-bold">
            Welcome, {user?.name?.split(' ')[0] || 'Mentor'}!
          </h1>
          <p className="mt-2 text-emerald-100 text-lg">
            Share your knowledge and inspire the next generation
          </p>
          <div className="mt-4 flex items-center gap-6 text-sm">
            <span className="flex items-center gap-1">
              <CheckCircle className="w-4 h-4" />
              {completedSessionsCount} sessions completed
            </span>
            <span className="flex items-center gap-1">
              <Clock className="w-4 h-4" />
              {pendingBookings.length} pending requests
            </span>
          </div>
        </div>
      </div>

      {/* Today's Highlighted Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link to="/bookings">
          <StatsCard
            title="Today's Sessions"
            value={todayBookings.length}
            icon={Calendar}
            color="green"
          />
        </Link>
        <Link to="/bookings">
          <StatsCard
            title="Pending Requests"
            value={pendingBookings.length}
            icon={AlertCircle}
            color="amber"
          />
        </Link>
        <Link to="/bookings">
          <StatsCard
            title="Completed Sessions"
            value={completedSessionsCount}
            icon={CheckCircle}
            color="blue"
          />
        </Link>
        <Link to="/notifications">
          <StatsCard
            title="Notifications"
            value={notifLoading ? '...' : notificationItems.length}
            icon={Bell}
            color="purple"
          />
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Today's Bookings */}
        <Card padding="lg">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">
              Today's Bookings
            </h2>
            <Link
              to="/bookings"
              className="text-sm text-green-600 dark:text-green-400 hover:underline inline-flex items-center gap-1"
            >
              View all <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
          {bookingsLoading ? (
            <LoadingSkeleton rows={3} />
          ) : bookingsErr ? (
            <ErrorState message="Failed to load bookings" />
          ) : !todayBookings.length ? (
            <div className="text-center py-8">
              <Calendar className="w-12 h-12 mx-auto text-gray-300 dark:text-gray-600 mb-3" />
              <p className="text-gray-500 dark:text-gray-400 text-sm">
                No bookings scheduled for today
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {todayBookings.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between p-4 rounded-xl bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 border border-green-100 dark:border-green-800/30 hover:shadow-md transition-all duration-200"
                >
                  <div
                    role="link"
                    tabIndex={0}
                    onClick={() => navigate(`/bookings/${b.id}`)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        navigate(`/bookings/${b.id}`);
                      }
                    }}
                    className="flex items-center gap-3 flex-1 cursor-pointer"
                  >
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center text-white text-sm font-bold">
                      {b.student?.name?.charAt(0) || 'S'}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {b.student?.name || 'Student'}
                      </p>
                      <p className="text-xs text-gray-500">
                        {b.start_time?.slice(0, 5)} - {b.end_time?.slice(0, 5)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => navigate(`/video?booking=${b.id}`)}
                      className="px-3 py-1.5 text-xs font-medium bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                    >
                      Join
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Pending Bookings */}
        <Card padding="lg">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">
              Pending Requests
            </h2>
            <Link
              to="/bookings"
              className="text-sm text-amber-600 dark:text-amber-400 hover:underline inline-flex items-center gap-1"
            >
              View all <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
          {bookingsLoading ? (
            <LoadingSkeleton rows={3} />
          ) : !pendingBookings.length ? (
            <div className="text-center py-8">
              <CheckCircle className="w-12 h-12 mx-auto text-gray-300 dark:text-gray-600 mb-3" />
              <p className="text-gray-500 dark:text-gray-400 text-sm">
                No pending requests
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {pendingBookings.slice(0, 5).map((b) => (
                <Link
                  key={b.id}
                  to={`/bookings/${b.id}`}
                  className="flex items-center justify-between p-4 rounded-xl bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 border border-amber-100 dark:border-amber-800/30 hover:shadow-md transition-all duration-200"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-white text-sm font-bold">
                      {b.student?.name?.charAt(0) || 'S'}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {b.student?.name || `Student #${b.student_id}`}
                      </p>
                      <p className="text-xs text-gray-500">
                        {b.date} • {b.start_time?.slice(0, 5)}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-medium px-3 py-1 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
                    Awaiting response
                  </span>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Session Statistics */}
      <Card padding="lg">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">
            Session Statistics
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white">
            <div className="flex items-center gap-2 mb-2">
              <Activity className="w-5 h-5" />
              <span className="text-sm font-medium">Total Sessions</span>
            </div>
            <p className="text-3xl font-bold">
              {bookingsLoading ? '...' : totalSessions}
            </p>
            <p className="text-xs text-blue-100 mt-1">All time</p>
          </div>
          <div className="p-4 rounded-xl bg-gradient-to-br from-green-500 to-emerald-600 text-white">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle className="w-5 h-5" />
              <span className="text-sm font-medium">Completed</span>
            </div>
            <p className="text-3xl font-bold">
              {bookingsLoading ? '...' : completedSessionsCount}
            </p>
            <p className="text-xs text-green-100 mt-1">Successfully finished</p>
          </div>
          <div className="p-4 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="w-5 h-5" />
              <span className="text-sm font-medium">Hours Mentored</span>
            </div>
            <p className="text-3xl font-bold">
              {bookingsLoading ? '...' : hoursMentored}
            </p>
            <p className="text-xs text-amber-100 mt-1">Total time</p>
          </div>
          <div className="p-4 rounded-xl bg-gradient-to-br from-purple-500 to-violet-600 text-white">
            <div className="flex items-center gap-2 mb-2">
              <Star className="w-5 h-5" />
              <span className="text-sm font-medium">Average Rating</span>
            </div>
            <p className="text-3xl font-bold">
              {statsLoading ? '...' : (mentorStats.average_rating ?? '—')}
            </p>
            <p className="text-xs text-purple-100 mt-1">Out of 5.0</p>
          </div>
          <div className="p-4 rounded-xl bg-gradient-to-br from-cyan-500 to-teal-600 text-white">
            <div className="flex items-center gap-2 mb-2">
              <AlertCircle className="w-5 h-5" />
              <span className="text-sm font-medium">Pending Requests</span>
            </div>
            <p className="text-3xl font-bold">{pendingBookings.length}</p>
            <p className="text-xs text-cyan-100 mt-1">Awaiting response</p>
          </div>
          <div className="p-4 rounded-xl bg-gradient-to-br from-pink-500 to-rose-600 text-white">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-5 h-5" />
              <span className="text-sm font-medium">Completion Rate</span>
            </div>
            <p className="text-3xl font-bold">
              {statsLoading
                ? '...'
                : (mentorStats.completion_rate
                    ? `${mentorStats.completion_rate}%`
                    : allBookings.length > 0
                      ? `${Math.round((completedBookings.length / allBookings.length) * 100)}%`
                      : '0%')}
            </p>
            <p className="text-xs text-pink-100 mt-1">Success rate</p>
          </div>
        </div>
      </Card>

      {/* Quick Actions */}
      <Card padding="lg">
        <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-6">
          Quick Actions
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Link
            to="/availability"
            className="group flex items-center gap-4 p-5 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white hover:shadow-xl transition-all duration-200 hover:-translate-y-1"
          >
            <Clock className="w-8 h-8 group-hover:scale-110 transition-transform" />
            <div>
              <p className="text-sm font-semibold">Manage Availability</p>
              <p className="text-xs text-emerald-100">Set your available time slots</p>
            </div>
          </Link>
          <Link
            to="/students"
            className="group flex items-center gap-4 p-5 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white hover:shadow-xl transition-all duration-200 hover:-translate-y-1"
          >
            <Users className="w-8 h-8 group-hover:scale-110 transition-transform" />
            <div>
              <p className="text-sm font-semibold">View Students</p>
              <p className="text-xs text-blue-100">See your mentored students</p>
            </div>
          </Link>
          <Link
            to="/chat"
            className="group flex items-center gap-4 p-5 rounded-xl bg-gradient-to-br from-purple-500 to-violet-600 text-white hover:shadow-xl transition-all duration-200 hover:-translate-y-1"
          >
            <Zap className="w-8 h-8 group-hover:scale-110 transition-transform" />
            <div>
              <p className="text-sm font-semibold">View Chat</p>
              <p className="text-xs text-purple-100">Message your students</p>
            </div>
          </Link>
          <Link
            to="/session-history"
            className="group flex items-center gap-4 p-5 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white hover:shadow-xl transition-all duration-200 hover:-translate-y-1"
          >
            <RefreshCw className="w-8 h-8 group-hover:scale-110 transition-transform" />
            <div>
              <p className="text-sm font-semibold">Session History</p>
              <p className="text-xs text-amber-100">Review past sessions</p>
            </div>
          </Link>
          <Link
            to="/bookings"
            className="group flex items-center gap-4 p-5 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 text-white hover:shadow-xl transition-all duration-200 hover:-translate-y-1"
          >
            <Calendar className="w-8 h-8 group-hover:scale-110 transition-transform" />
            <div>
              <p className="text-sm font-semibold">View Bookings</p>
              <p className="text-xs text-cyan-100">Manage your bookings</p>
            </div>
          </Link>
          <Link
            to="/profile"
            className="group flex items-center gap-4 p-5 rounded-xl bg-gradient-to-br from-pink-500 to-rose-600 text-white hover:shadow-xl transition-all duration-200 hover:-translate-y-1"
          >
            <Briefcase className="w-8 h-8 group-hover:scale-110 transition-transform" />
            <div>
              <p className="text-sm font-semibold">View Profile</p>
              <p className="text-xs text-pink-100">Update your mentor profile</p>
            </div>
          </Link>
        </div>
      </Card>

      {/* Recent Notifications */}
      <Card padding="lg">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">
            Recent Notifications
          </h2>
          <Link
            to="/notifications"
            className="text-sm text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
          >
            View all <ChevronRight className="w-4 h-4" />
          </Link>
        </div>
        {notifLoading ? (
          <LoadingSkeleton rows={3} />
        ) : !notificationItems.length ? (
          <div className="text-center py-8">
            <Bell className="w-12 h-12 mx-auto text-gray-300 dark:text-gray-600 mb-3" />
            <p className="text-gray-500 dark:text-gray-400 text-sm">
              No recent notifications
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {notificationItems.slice(0, 3).map((notif) => (
              <div
                key={notif.id}
                className="flex items-start gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-700/50 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              >
                <div className={`p-2 rounded-full shrink-0 ${
                  notif.type === 'booking'
                    ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400'
                    : notif.type === 'message'
                      ? 'bg-green-100 dark:bg-green-900/40 text-green-600 dark:text-green-400'
                      : 'bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400'
                }`}>
                  <Bell className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-gray-900 dark:text-gray-100 line-clamp-2">
                    {notif.message || notif.title || 'Notification'}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {notif.created_at
                      ? new Date(notif.created_at).toLocaleDateString()
                      : 'Recently'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

export default function DashboardPage() {
  const { user, isMentor, loading } = useAuth();

  if (loading) {
    return (
      <div className="space-y-6">
        <LoadingSkeleton rows={2} />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="animate-pulse rounded-xl bg-gray-200 dark:bg-gray-700 h-24"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="animate-pulse rounded-xl bg-gray-200 dark:bg-gray-700 h-64" />
          <div className="animate-pulse rounded-xl bg-gray-200 dark:bg-gray-700 h-64" />
        </div>
      </div>
    );
  }

  if (isMentor) {
    return <MentorDashboard user={user} />;
  }

  return <StudentDashboard user={user} />;
}
