import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Search, X, MapPin, Star, Users, ChevronRight } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Avatar from '../../components/common/Avatar';
import Select from '../../components/common/Select';
import Checkbox from '../../components/common/Checkbox';
import FilterPanel from '../../components/common/FilterPanel';
import { Skeleton } from '../../components/feedback/LoadingSkeleton';
import EmptyState from '../../components/feedback/EmptyState';
import ErrorState from '../../components/feedback/ErrorState';
import Pagination from '../../components/common/Pagination';
import * as mentorApi from '../../api/mentor';
import { extractArray, extractObject, extractMeta } from '../../utils/extract';

function MentorCardSkeleton() {
  return (
    <Card padding="lg" className="animate-pulse">
      <div className="flex flex-col items-center text-center space-y-4">
        <Skeleton className="w-20 h-20 rounded-full" />
        <div className="space-y-2 w-full">
          <Skeleton className="h-5 w-3/4 mx-auto" />
          <Skeleton className="h-4 w-1/2 mx-auto" />
          <Skeleton className="h-3 w-2/3 mx-auto" />
        </div>
        <div className="flex gap-2 justify-center">
          <Skeleton className="h-6 w-16 rounded-full" />
          <Skeleton className="h-6 w-12 rounded-full" />
        </div>
        <Skeleton className="h-9 w-full rounded-lg" />
      </div>
    </Card>
  );
}

function StarRating({ rating }) {
  if (rating == null) return null;
  const stars = [];
  const fullStars = Math.floor(rating);
  const hasHalf = rating - fullStars >= 0.5;
  for (let i = 0; i < 5; i++) {
    if (i < fullStars) {
      stars.push(
        <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />,
      );
    } else if (i === fullStars && hasHalf) {
      stars.push(
        <Star key={i} className="w-3.5 h-3.5 fill-amber-400/50 text-amber-400" />,
      );
    } else {
      stars.push(
        <Star key={i} className="w-3.5 h-3.5 text-gray-300 dark:text-gray-600" />,
      );
    }
  }
  return <div className="flex items-center gap-0.5">{stars}</div>;
}

function FeaturedMentorSkeleton() {
  return (
    <div className="min-w-[260px] max-w-[260px] flex-shrink-0">
      <Card padding="lg" className="animate-pulse">
        <div className="flex flex-col items-center text-center space-y-3">
          <Skeleton className="w-16 h-16 rounded-full" />
          <div className="space-y-2 w-full">
            <Skeleton className="h-4 w-3/4 mx-auto" />
            <Skeleton className="h-3 w-1/2 mx-auto" />
            <Skeleton className="h-3 w-2/3 mx-auto" />
          </div>
          <Skeleton className="h-5 w-20 rounded-full" />
        </div>
      </Card>
    </div>
  );
}

function FeaturedMentorsSection({ onViewAll }) {
  const { data, isLoading } = useQuery({
    queryKey: ['featured-mentors'],
    queryFn: () => mentorApi.list({ sort: 'recent', per_page: 5 }),
  });

  const featured = extractArray(data);

  if (isLoading) {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <Skeleton className="h-7 w-44 mb-2" />
            <Skeleton className="h-4 w-72" />
          </div>
          <Skeleton className="h-5 w-28" />
        </div>
        <div className="flex gap-4 overflow-hidden">
          {Array.from({ length: 4 }).map((_, i) => (
            <FeaturedMentorSkeleton key={i} />
          ))}
        </div>
      </div>
    );
  }

  if (!featured.length) return null;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">
            Featured Mentors
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Handpicked by the platform based on expertise and feedback
          </p>
        </div>
        <button
          onClick={onViewAll}
          className="flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors cursor-pointer bg-transparent border-0 p-0"
        >
          View All Mentors
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>


      <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-gray-600">
        {featured.map((mentor) => (
          <Link
            key={mentor.id}
            to={`/mentors/${mentor.id}`}
            className="min-w-[260px] max-w-[260px] flex-shrink-0"
          >
            <Card padding="lg" hover className="h-full flex flex-col items-center text-center group relative">
              <span className="absolute top-3 left-3 inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 uppercase tracking-wide">
                Featured
              </span>

              <div className="relative mb-3">
                <div className="p-[3px] rounded-full bg-gradient-to-br from-amber-400 via-orange-400 to-pink-500">
                  <div className="rounded-full bg-white dark:bg-gray-800 p-[2px]">
                    <Avatar
                      src={mentor.avatar}
                      name={mentor.name}
                      size="lg"
                      className="w-16 h-16 text-lg"
                    />
                  </div>
                </div>
              </div>

              <h3 className="font-semibold text-gray-900 dark:text-gray-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                {mentor.name}
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5 line-clamp-1">
                {mentor.headline || mentor.position || 'Mentor'}
              </p>
              {mentor.country && (
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-1 flex items-center gap-1">
                  <MapPin className="w-3 h-3" />
                  {mentor.country}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-center gap-2 mt-2">
                {mentor.mentor_profile?.years_experience != null && (
                  <Badge variant="info" size="sm">
                    {mentor.mentor_profile?.years_experience}y exp
                  </Badge>
                )}
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}

export default function MentorsPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [country, setCountry] = useState('');
  const [skills, setSkills] = useState('');
  const [minRating, setMinRating] = useState('');
  const [acceptingOnly, setAcceptingOnly] = useState(false);

  const hasActiveFilters = country || skills || minRating || acceptingOnly;

  const { data, isLoading, error } = useQuery({
    queryKey: ['mentors', searchQuery, page, country, skills, minRating, acceptingOnly],
    queryFn: () => {
      const params = { page, per_page: 12 };
      if (country) params.country = country;
      if (skills) {
        params.skills = skills
          .split(',')
          .map(s => s.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''))
          .filter(Boolean);
      }
      if (minRating) params.min_rating = minRating;
      if (acceptingOnly) params.accepting_new_mentees = true;
      if (searchQuery.trim()) {
        params.q = searchQuery.trim();
      }
      return mentorApi.list(params);
    },
    placeholderData: (prev) => prev,
  });

  const mentors = extractArray(data);
  const meta = extractMeta(data);

  const resetAllFilters = () => {
    setSearchQuery('');
    setCountry('');
    setSkills('');
    setMinRating('');
    setAcceptingOnly(false);
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Find a Mentor"
        description="Connect with experienced professionals who can guide your career journey"
      />

      <FeaturedMentorsSection onViewAll={resetAllFilters} />


      <div className="flex gap-2">
        <div className="flex-1">
          <Input
            placeholder="Search by name, expertise, or company..."
            leftIcon={Search}
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
          />
        </div>
        {searchQuery && (
          <Button
            variant="ghost"
            size="md"
            icon={X}
            onClick={() => {
              setSearchQuery('');
              setPage(1);
            }}
          >
            Clear
          </Button>
        )}
      </div>

      <FilterPanel isOpen={filtersOpen} onClose={() => setFiltersOpen((prev) => !prev)}>
        <div className="w-44">
          <Input
            placeholder="e.g. United States"
            label="Country"
            value={country}
            onChange={(e) => {
              setCountry(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="w-44">
          <Input
            placeholder="e.g. React, Python"
            label="Skills"
            value={skills}
            onChange={(e) => {
              setSkills(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="w-44">
          <Select
            label="Minimum Rating"
            placeholder="Any"
            value={minRating}
            onChange={(e) => {
              setMinRating(e.target.value);
              setPage(1);
            }}
            options={[
              { value: '4', label: '4+ Stars' },
              { value: '3', label: '3+ Stars' },
              { value: '2', label: '2+ Stars' },
            ]}
          />
        </div>
        <div className="flex items-end pb-0.5">
          <Checkbox
            label="Accepting mentees only"
            checked={acceptingOnly}
            onChange={(e) => {
              setAcceptingOnly(e.target.checked);
              setPage(1);
            }}
          />
        </div>
        {hasActiveFilters && (
          <div className="flex items-end pb-0.5">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setCountry('');
                setSkills('');
                setMinRating('');
                setAcceptingOnly(false);
                setPage(1);
              }}
            >
              Clear Filters
            </Button>
          </div>
        )}
      </FilterPanel>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <MentorCardSkeleton key={i} />
          ))}
        </div>
      ) : error ? (
        <ErrorState
          title="Failed to load mentors"
          message="Please try again later."
          onRetry={() => window.location.reload()}
        />
      ) : mentors.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No mentors found"
          description={
            searchQuery || hasActiveFilters
              ? 'Try adjusting your search terms or clearing the filters.'
              : 'No mentors are available yet. Check back soon!'
          }
          action={
            searchQuery || hasActiveFilters ? (
              <Button
                variant="secondary"
                onClick={resetAllFilters}
              >
                Clear All
              </Button>
            ) : null
          }
        />
      ) : (

        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {mentors.map((mentor) => (
              <Link key={mentor.id} to={`/mentors/${mentor.id}`}>
                <Card padding="lg" hover className="h-full flex flex-col items-center text-center group">
                  <div className="relative mb-4">
                    <div className="p-[3px] rounded-full bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500">
                      <div className="rounded-full bg-white dark:bg-gray-800 p-[2px]">
                        <Avatar
                          src={mentor.avatar}
                          name={mentor.name}
                          size="lg"
                          className="w-20 h-20 text-xl"
                        />
                      </div>
                    </div>
                    {mentor.mentor_profile?.accepting_new_mentees !== false && (
                      <span className="absolute bottom-1 right-1 w-4 h-4 bg-green-500 border-2 border-white dark:border-gray-800 rounded-full" />
                    )}
                  </div>

                  <h3 className="font-semibold text-gray-900 dark:text-gray-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                    {mentor.name}
                  </h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 line-clamp-1">
                    {mentor.headline || 'Mentor'}
                  </p>
                  {(mentor.city || mentor.country) && (
                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-1 flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {[mentor.city, mentor.country].filter(Boolean).join(', ')}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-center gap-2 mt-3">
                    {mentor.mentor_profile?.years_experience != null && (
                      <Badge variant="info" size="sm">
                        {mentor.mentor_profile?.years_experience}y exp
                      </Badge>
                    )}
                  </div>

                  <div className="mt-auto pt-4 w-full">
                    <Button variant="outline" size="sm" className="w-full">
                      View Profile
                    </Button>
                  </div>
                </Card>
              </Link>
            ))}
          </div>

          {meta?.last_page > 1 && (
            <Pagination
              currentPage={meta.current_page}
              lastPage={meta.last_page}
              total={meta.total}
              onPageChange={setPage}
            />
          )}
        </>
      )}
    </div>
  );
}
