import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Users, Mail, Calendar, Search } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Avatar from '../../components/common/Avatar';
import Badge from '../../components/common/Badge';
import Input from '../../components/common/Input';
import LoadingSkeleton from '../../components/feedback/LoadingSkeleton';
import ErrorState from '../../components/feedback/ErrorState';
import EmptyState from '../../components/feedback/EmptyState';
import * as mentorApi from '../../api/mentor';
import { extractArray } from '../../utils/extract';

export default function StudentsPage() {
  const [search, setSearch] = useState('');

  const { data, isLoading, error } = useQuery({
    queryKey: ['mentor-students'],
    queryFn: () => mentorApi.getMyStudents(),
  });

  const students = extractArray(data);

  const filtered = search
    ? students.filter((s) => (s.name || '').toLowerCase().includes(search.toLowerCase()))
    : students;

  if (isLoading) return <LoadingSkeleton rows={5} />;
  if (error) return <ErrorState title="Failed to load students" message="Please try again later." />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Students"
        description="Students who have booked mentoring sessions with you"
      />

      {students.length > 0 && (
        <div className="relative max-w-md">
          <Input
            leftIcon={Search}
            placeholder="Search students by name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      )}

      {students.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No students yet"
          description="Once students book sessions with you, they'll appear here."
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No results found"
          description={`No students matching "${search}"`}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((student) => (
            <Card key={student.id} hover padding="lg">
              <div className="flex items-start gap-4">
                <Avatar
                  src={student.avatar}
                  name={student.name}
                  size="lg"
                />
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-gray-900 dark:text-gray-100 truncate">
                    {student.name}
                  </h3>
                  <div className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                    <Mail className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{student.email}</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
                {student.sessions_completed != null && (
                  <div className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{student.sessions_completed} {student.sessions_completed === 1 ? 'session' : 'sessions'}</span>
                  </div>
                )}
                {student.last_session_date && (
                  <span>Last: {student.last_session_date}</span>
                )}
              </div>

              {student.email && (
                <div className="mt-4">
                  <span className="text-sm text-gray-500 dark:text-gray-400">
                    {student.email}
                  </span>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
