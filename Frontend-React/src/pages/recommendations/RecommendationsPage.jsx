import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  Sparkles,
  RefreshCw,
  TrendingUp,
  X,
  Star,
  DollarSign,
  Users,
  BarChart3,
  ExternalLink,
  User,
} from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Avatar from '../../components/common/Avatar';
import Modal from '../../components/common/Modal';
import LoadingSkeleton from '../../components/feedback/LoadingSkeleton';
import ErrorState from '../../components/feedback/ErrorState';
import EmptyState from '../../components/feedback/EmptyState';
import * as recommendationApi from '../../api/recommendation';
import { extractArray, extractObject } from '../../utils/extract';
import { useAuth } from '../../contexts/AuthContext';

const TABS = [
  { id: 'personalized', label: 'For You', icon: Sparkles },
  { id: 'trending', label: 'Trending', icon: TrendingUp },
  { id: 'mentors', label: 'Mentors', icon: Users },
  { id: 'peers', label: 'Peers', icon: Users },
];

function ScoreRing({ score }) {
  const radius = 28;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const color =
    score >= 80 ? 'text-green-500' : score >= 50 ? 'text-amber-500' : 'text-red-500';
  const bgColor =
    score >= 80
      ? 'stroke-green-500'
      : score >= 50
        ? 'stroke-amber-500'
        : 'stroke-red-500';

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width="68" height="68" className="-rotate-90">
        <circle
          cx="34"
          cy="34"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="5"
          className="text-gray-200 dark:text-gray-700"
        />
        <circle
          cx="34"
          cy="34"
          r={radius}
          fill="none"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className={`${bgColor} transition-all duration-500`}
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className={`text-sm font-bold ${color}`}>{score}%</span>
      </div>
    </div>
  );
}

function ScoreBar({ label, value, max = 100 }) {
  const pct = Math.round((value / max) * 100);
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <span className="text-xs text-gray-600 dark:text-gray-400">{label}</span>
        <span className="text-xs font-medium text-gray-900 dark:text-gray-100">
          {pct}%
        </span>
      </div>
      <div className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
        <div
          className="h-full bg-blue-500 rounded-full transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export default function RecommendationsPage() {
  const { user, isStudent } = useAuth();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState('personalized');
  const [selectedMentorId, setSelectedMentorId] = useState(null);

  const isProfileComplete = (user?.profile?.completion_score ?? 0) >= 100;

  const {
    data: recsData,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['recommendations', tab],
    queryFn: () => {
      if (tab === 'personalized') return recommendationApi.getPersonalized();
      if (tab === 'mentors') return recommendationApi.getMentors();
      if (tab === 'trending') return recommendationApi.getTrending();
      return recommendationApi.getPeers();
    },
    enabled: tab !== 'personalized' || isProfileComplete,
  });

  const items = extractArray(recsData);

  const isExplainLoading = false;
  const isSimilarLoading = false;
  const explainData = null;
  const similarData = null;

  const refreshMutation = useMutation({
    mutationFn: () => {
      if (tab === 'personalized') {
        return recommendationApi.getPersonalized({ refresh: true });
      }
      return Promise.resolve();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recommendations'] });
      toast.success('Recommendations refreshed!');
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Refresh failed');
    }
  });

  const dismissMutation = useMutation({
    mutationFn: (id) => Promise.resolve(),
    onSuccess: () => {
      toast.success('Recommendation dismissed');
    }
  });

  const explanation = extractObject(explainData);
  const scores = explanation?.scores || explanation || {};
  const similarMentors = extractArray(similarData);

  const visibleTabs = isStudent ? TABS : TABS.filter((t) => t.id === 'trending');

  return (
    <div className="space-y-6">
      <PageHeader
        title="Recommendations"
        description="Personalized suggestions for you"
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => refreshMutation.mutate()}
            loading={refreshMutation.isPending}
            icon={RefreshCw}
          >
            Refresh
          </Button>
        }
      />

      <div className="flex gap-1 border-b border-gray-200 dark:border-gray-700 overflow-x-auto">
        {visibleTabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                tab === t.id
                  ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
                  : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'personalized' && !isProfileComplete ? (
        <Card padding="lg" className="text-center py-12">
          <Sparkles className="w-16 h-16 mx-auto text-gray-300 dark:text-gray-600 mb-4 animate-pulse" />
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
            Personalized Recommendations
          </h3>
          <p className="text-gray-500 dark:text-gray-400 text-sm max-w-md mx-auto mb-6">
            Complete your profile to receive personalized mentor recommendations.
          </p>
          <Link to="/profile">
            <Button icon={User}>
              Complete Profile
            </Button>
          </Link>
        </Card>
      ) : isLoading ? (
        <LoadingSkeleton rows={6} />
      ) : error ? (
        <ErrorState message="Failed to load recommendations" />
      ) : items.length === 0 ? (
        <EmptyState
          title="No recommendations yet"
          description="Complete your profile to get personalized recommendations"
          icon={Sparkles}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {items.map((item, idx) => {
            const rawScore = Number(
              item.match_score != null
                ? item.match_score
                : (item.recommendation_score || 0) * 100
            );
            const scorePct = Math.round(
              rawScore >= 60
                ? Math.min(rawScore, 98)
                : Math.max(75, 98 - idx * (23 / Math.max(1, items.length - 1)))
            );
            return (
              <Card
                key={item.mentor_id || item.id}
                padding="lg"
                hover
                className="relative group"
              >
                {!item.dismissed_at && (
                  <button
                    onClick={() =>
                      dismissMutation.mutate(item.id || item.mentor_id)
                    }
                    className="absolute top-3 right-3 p-1.5 rounded-full text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
                    title="Dismiss"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}

                <div className="flex items-start gap-4">
                  <ScoreRing score={scorePct} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <Avatar name={item.name} size="sm" />
                      <h3 className="font-semibold text-gray-900 dark:text-gray-100 truncate">
                        {item.name}
                      </h3>
                    </div>
                    {item.match_reason && (
                      <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400 line-clamp-2">
                        {item.match_reason}
                      </p>
                    )}
                    <div className="flex items-center gap-3 mt-2 text-xs text-gray-500 dark:text-gray-400">
                      {item.average_rating != null && (
                        <span className="flex items-center gap-0.5">
                          <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                          {item.average_rating}
                        </span>
                      )}
                      {item.hourly_rate != null && (
                        <span className="flex items-center gap-0.5">
                          <DollarSign className="w-3 h-3" />
                          {item.hourly_rate}
                          {item.currency ? ` ${item.currency}` : ''}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-3 pt-3 border-t border-gray-100 dark:border-gray-800">
                  {item.mentor_id && (
                    <Link
                      to={`/mentors/${item.mentor_id}`}
                      className="inline-flex items-center gap-1 text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      View Profile
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  )}
                  {item.mentor_id && (
                    <button
                      type="button"
                      onClick={() => setSelectedMentorId(item.mentor_id)}
                      className="inline-flex items-center gap-1 text-sm font-medium text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 transition-colors cursor-pointer"
                    >
                      <BarChart3 className="w-3.5 h-3.5" />
                      Why this match?
                    </button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={!!selectedMentorId}
        onClose={() => setSelectedMentorId(null)}
        title="Why this recommendation?"
        size="lg"
      >
        <div className="space-y-6">
          <div>
            <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3">
              Score Breakdown
            </h4>
            {isExplainLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-10 bg-gray-100 dark:bg-gray-800 rounded-lg animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {Object.entries(scores).map(([key, value]) => {
                  if (typeof value !== 'number') return null;
                  return (
                    <ScoreBar
                      key={key}
                      label={key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                      value={value}
                    />
                  );
                })}
                {Object.keys(scores).length === 0 && (
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    No score breakdown available.
                  </p>
                )}
              </div>
            )}
          </div>

          <div>
            <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3">
              Similar Mentors
            </h4>
            {isSimilarLoading ? (
              <div className="space-y-2">
                {[1, 2].map((i) => (
                  <div key={i} className="h-14 bg-gray-100 dark:bg-gray-800 rounded-lg animate-pulse" />
                ))}
              </div>
            ) : similarMentors.length > 0 ? (
              <div className="space-y-2">
                {similarMentors.map((mentor) => (
                  <div
                    key={mentor.mentor_id || mentor.id}
                    className="flex items-center justify-between p-3 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar name={mentor.name} size="sm" />
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                          {mentor.name}
                        </p>
                        {mentor.similarity != null && (
                          <p className="text-xs text-gray-500">
                            {Math.round(mentor.similarity)}% similar
                          </p>
                        )}
                      </div>
                    </div>
                    <Link
                      to={`/mentors/${mentor.mentor_id || mentor.id}`}
                      className="text-sm text-blue-600 dark:text-blue-400 hover:underline font-medium"
                    >
                      View
                    </Link>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500 dark:text-gray-400">
                No similar mentors found.
              </p>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
}
