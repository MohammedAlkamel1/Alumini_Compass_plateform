import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  MapPin,
  Star,
  Briefcase,
  Calendar,
  Clock,
  Send,
  CheckCircle,
} from 'lucide-react';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import TextArea from '../../components/common/TextArea';
import Badge from '../../components/common/Badge';
import Avatar from '../../components/common/Avatar';
import Modal from '../../components/common/Modal';
import { Skeleton } from '../../components/feedback/LoadingSkeleton';
import ErrorState from '../../components/feedback/ErrorState';
import * as mentorApi from '../../api/mentor';
import * as bookingApi from '../../api/booking';
import { extractArray, extractObject } from '../../utils/extract';
import { useAuth } from '../../contexts/AuthContext';

const bookingSchema = yup.object({
  date: yup.string().required('Date is required'),
  start_time: yup.string().required('Start time is required'),
  end_time: yup.string().required('End time is required'),
  notes: yup.string().nullable(),
});

function StarRating({ rating, size = 'md' }) {
  if (rating == null) return null;
  const sizeClass = size === 'lg' ? 'w-5 h-5' : 'w-4 h-4';
  const stars = [];
  const fullStars = Math.floor(rating);
  const hasHalf = rating - fullStars >= 0.5;
  for (let i = 0; i < 5; i++) {
    if (i < fullStars) {
      stars.push(
        <Star key={i} className={`${sizeClass} fill-amber-400 text-amber-400`} />,
      );
    } else if (i === fullStars && hasHalf) {
      stars.push(
        <Star key={i} className={`${sizeClass} fill-amber-400/50 text-amber-400`} />,
      );
    } else {
      stars.push(
        <Star key={i} className={`${sizeClass} text-gray-300 dark:text-gray-600`} />,
      );
    }
  }
  return <div className="flex items-center gap-0.5">{stars}</div>;
}

function DetailSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-4 w-32" />
      <div className="relative overflow-hidden rounded-2xl">
        <Skeleton className="h-56 w-full rounded-none" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-40 rounded-xl" />
      <Skeleton className="h-32 rounded-xl" />
    </div>
  );
}

export default function MentorDetailPage() {
  const { id } = useParams();
  const { isStudent } = useAuth();
  const queryClient = useQueryClient();
  const [showBooking, setShowBooking] = useState(false);

  const {
    data: mentorData,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['mentor', id],
    queryFn: () => mentorApi.show(id),
  });

  const mentor = extractObject(mentorData);
  const availability = extractArray(mentor.availability);

  const bookingForm = useForm({
    resolver: yupResolver(bookingSchema),
    defaultValues: {
      date: '',
      start_time: '',
      end_time: '',
      notes: '',
    },
  });

  const bookMutation = useMutation({
    mutationFn: (data) =>
      bookingApi.create({
        mentor_user_id: parseInt(id, 10),
        starts_at: `${data.date} ${data.start_time}:00`,
        ends_at: `${data.date} ${data.end_time}:00`,
        agenda: data.notes,
        price_cents: mentor.mentor_profile?.hourly_rate_cents || 0,
        currency: mentor.mentor_profile?.currency || 'USD',
      }),
    onSuccess: () => {
      toast.success('Booking request sent!');
      setShowBooking(false);
      bookingForm.reset();
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Booking failed');
    },
  });

  if (isLoading) return <DetailSkeleton />;
  if (error) return <ErrorState title="Failed to load mentor" message="Please try again later." />;

  const location = [mentor.location?.city, mentor.location?.country].filter(Boolean).join(', ');

  return (
    <div className="space-y-6">
      <Link
        to="/mentors"
        className="inline-flex items-center gap-1.5 text-sm text-blue-600 dark:text-blue-400 hover:underline"
      >
        <ArrowLeft className="w-4 h-4" /> Back to mentors
      </Link>

      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-700 text-white">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNSI+PHBhdGggZD0iTTM2IDM0djItSDJ2LTJoMzRtMC0ySDJ2LTJoMzRtMC0ySDJ2LTJoMzRtMC0ySDJ2LTJoMzRtMC0ySDJ2LTJoMzRtMC0ySDJ2LTJoMzRtMC0ySDJ2LTJoMzRtMC0ySDJ2LTJoMzRtMC0ySDJ2LTJoMzRtMC0ySDJ2LTJoMzRtMC0ySDJ2LTJoMzRtMC0ySDJ2LTJoMzRtMC0ySDJ2LTJoMzQiLz48L2c+PC9nPjwvc3ZnPg==')] opacity-30" />
        <div className="relative px-6 py-10 sm:px-10 flex flex-col sm:flex-row items-center gap-6">
          <div className="p-[3px] rounded-full bg-white/20">
            <div className="rounded-full bg-white/10 p-[2px]">
              <Avatar
                src={mentor.avatar}
                name={mentor.name}
                size="xl"
                className="w-28 h-28 text-3xl"
              />
            </div>
          </div>
          <div className="text-center sm:text-left">
            <h1 className="text-2xl sm:text-3xl font-bold">{mentor.name}</h1>
            <p className="text-blue-100 mt-1">
              {mentor.headline || 'Mentor'}
            </p>
            {location && (
              <p className="text-blue-200 text-sm mt-1 flex items-center gap-1 justify-center sm:justify-start">
                <MapPin className="w-3.5 h-3.5" />
                {location}
              </p>
            )}
            {mentor.mentor_profile?.hourly_rate_cents != null && (
              <p className="text-lg font-semibold mt-3 text-white/90">
                {mentor.mentor_profile?.currency || 'USD'} {mentor.mentor_profile?.hourly_rate_cents / 100}
                <span className="text-sm font-normal text-blue-200">/hr</span>
              </p>
            )}
          </div>
          {isStudent && (
            <div className="sm:ml-auto">
              <Button
                size="lg"
                onClick={() => setShowBooking(true)}
                icon={Calendar}
                className="bg-white text-blue-600 hover:bg-blue-50 focus:ring-white border-0"
              >
                Book a Session
              </Button>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {mentor.mentor_profile?.years_experience != null && (
          <Card padding="md" className="text-center">
            <Briefcase className="w-5 h-5 text-blue-500 dark:text-blue-400 mx-auto mb-1" />
            <p className="text-lg font-bold text-gray-900 dark:text-gray-100">
              {mentor.mentor_profile?.years_experience}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {mentor.mentor_profile?.years_experience === 1 ? 'Year' : 'Years'} Experience
            </p>
          </Card>
        )}

        {location && (
          <Card padding="md" className="text-center">
            <MapPin className="w-5 h-5 text-green-500 dark:text-green-400 mx-auto mb-1" />
            <p className="text-sm font-bold text-gray-900 dark:text-gray-100 line-clamp-1">
              {mentor.location?.city || mentor.location?.country}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400">Location</p>
          </Card>
        )}
        {mentor.skills?.length > 0 && (
          <Card padding="md" className="text-center">
            <CheckCircle className="w-5 h-5 text-purple-500 dark:text-purple-400 mx-auto mb-1" />
            <p className="text-lg font-bold text-gray-900 dark:text-gray-100">
              {mentor.skills.length}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400">Skills</p>
          </Card>
        )}
      </div>

      {mentor.skills?.length > 0 && (
        <Card padding="lg">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-3">
            Skills & Expertise
          </h2>
          <div className="flex flex-wrap gap-2">
            {mentor.skills.map((skill, i) => (
              <Badge key={i} variant="info" size="md">
                {skill.name}
              </Badge>
            ))}
          </div>
        </Card>
      )}

      {mentor.bio && (
        <Card padding="lg">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-3">
            About
          </h2>
          <p className="text-gray-600 dark:text-gray-300 text-sm leading-relaxed whitespace-pre-line">
            {mentor.bio}
          </p>
        </Card>
      )}

      {availability.length > 0 && (
        <Card padding="lg">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-3">
            Availability
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {availability.map((slot, i) => (
              <div
                key={i}
                className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-700/50 border border-gray-100 dark:border-gray-600"
              >
                <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center">
                  <Clock className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    Day {slot.day_of_week}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {slot.start_time?.slice(0, 5)} - {slot.end_time?.slice(0, 5)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card padding="lg">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-3 flex items-center gap-2">
          <Star className="w-5 h-5 text-amber-500" />
          Reviews
        </h2>
        <div className="text-center py-8">
          <Star className="w-8 h-8 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
          <p className="text-sm text-gray-500 dark:text-gray-400">No reviews yet</p>
        </div>
      </Card>

      <Modal isOpen={showBooking} onClose={() => setShowBooking(false)} title="Book a Session">
        <form
          onSubmit={bookingForm.handleSubmit((d) => bookMutation.mutate(d))}
          className="space-y-4"
        >
          <Input
            label="Date"
            type="date"
            {...bookingForm.register('date')}
            error={bookingForm.formState.errors.date?.message}
          />
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Start Time"
              type="time"
              {...bookingForm.register('start_time')}
              error={bookingForm.formState.errors.start_time?.message}
            />
            <Input
              label="End Time"
              type="time"
              {...bookingForm.register('end_time')}
              error={bookingForm.formState.errors.end_time?.message}
            />
          </div>
          <TextArea
            label="Notes (optional)"
            rows={3}
            placeholder="What would you like to discuss?"
            {...bookingForm.register('notes')}
          />
          <Button
            type="submit"
            loading={bookMutation.isPending}
            className="w-full"
            icon={Send}
          >
            Send Booking Request
          </Button>
        </form>
      </Modal>
    </div>
  );
}
