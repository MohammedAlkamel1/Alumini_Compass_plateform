import { useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import toast from 'react-hot-toast';
import { useNavigate, Link } from 'react-router-dom';
import {
  Save,
  User,
  Mail,
  Briefcase,
  MapPin,
  Link as LinkIcon,
  Award,
  Camera,
  ArrowRight,
  ArrowLeft,
  CheckCircle,
  FileText,
  Plus,
  X,
  Sparkles,
  GraduationCap,
  Clock,
  Upload,
} from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import TextArea from '../../components/common/TextArea';
import Select from '../../components/common/Select';
import LoadingSkeleton from '../../components/feedback/LoadingSkeleton';
import ErrorState from '../../components/feedback/ErrorState';
import { useAuth } from '../../contexts/AuthContext';
import * as profileApi from '../../api/profile';
import * as recommendationApi from '../../api/recommendation';
import { extractObject } from '../../utils/extract';

const studentProfileSchema = yup.object({
  name: yup.string().required('Full Name is required').max(255),
  university: yup.string().required('University is required').max(255),
  faculty: yup.string().required('Faculty is required').max(255),
  department: yup.string().required('Department is required').max(255),
  graduation_year: yup
    .number()
    .typeError('Graduation year must be a number')
    .required('Graduation Year is required')
    .min(1950, 'Year must be after 1950')
    .max(2100, 'Year must be before 2100'),
  career_goal: yup.string().required('Career Goal is required').max(1000),
  target_job: yup.string().required('Target Job is required').max(255),
  bio: yup.string().required('Bio is required').max(1000),
  skills: yup.array().of(yup.string()).min(1, 'At least one skill is required').required('Skills are required'),
  languages: yup.string().required('Languages are required').max(255),
  country: yup.string().required('Country is required').max(255),
  city: yup.string().required('City is required').max(255),
  preferred_meeting_type: yup.string().required('Preferred Meeting Type is required').max(255),
  timezone: yup.string().max(255).nullable(),
  linkedin_url: yup.string().url('Invalid URL').nullable().transform((v, o) => (o === '' || o === null ? null : v)).notRequired(),
  github_url: yup.string().url('Invalid URL').nullable().transform((v, o) => (o === '' || o === null ? null : v)).notRequired(),
  website_url: yup.string().url('Invalid URL').nullable().transform((v, o) => (o === '' || o === null ? null : v)).notRequired(),
  is_public: yup.boolean().default(true),
});

const profileSchema = yup.object({
  name: yup.string().nullable(),
  headline: yup.string().max(255).nullable(),
  bio: yup.string().max(1000).nullable(),
  university: yup.string().max(255).nullable(),
  graduation_year: yup.number().min(1900).max(2100).nullable().transform((v, o) => (o === '' || o === null ? null : v)),
  current_company: yup.string().max(255).nullable(),
  current_role: yup.string().max(255).nullable(),
  country: yup.string().max(255).nullable(),
  city: yup.string().max(255).nullable(),
  timezone: yup.string().max(255).nullable(),
  linkedin_url: yup.string().url('Invalid URL').nullable().transform((v, o) => (o === '' || o === null ? null : v)).notRequired(),
  github_url: yup.string().url('Invalid URL').nullable().transform((v, o) => (o === '' || o === null ? null : v)).notRequired(),
  website_url: yup.string().url('Invalid URL').nullable().transform((v, o) => (o === '' || o === null ? null : v)).notRequired(),
  is_public: yup.boolean().default(true),
});

const mentorSchema = yup.object({
  years_experience: yup.number().min(0).nullable().transform((v, o) => (o === '' || o === null ? null : v)),
  hourly_rate_cents: yup.number().min(0).nullable().transform((v, o) => (o === '' || o === null ? null : v)),
  currency: yup.string().max(3).nullable(),
  max_mentees: yup.number().min(0).nullable().transform((v, o) => (o === '' || o === null ? null : v)),
  accepting_new_mentees: yup.boolean().default(true),
  industry: yup.string().max(255).nullable(),
  preferred_communication: yup.string().max(255).nullable(),
  meeting_duration: yup.number().min(0).nullable().transform((v, o) => (o === '' || o === null ? null : v)),
});

const mentorProfileTabSchema = yup.object({
  name: yup.string().required('Full Name is required').max(255),
  headline: yup.string().required('Professional Headline is required').max(255),
  bio: yup.string().required('Biography is required').max(1000),
  university: yup.string().required('University is required').max(255),
  graduation_year: yup.number().typeError('Graduation year must be a number').required('Graduation Year is required').min(1950).max(2100),
  current_company: yup.string().required('Current Company is required').max(255),
  current_role: yup.string().required('Current Position is required').max(255),
  country: yup.string().required('Country is required').max(255),
  city: yup.string().required('City is required').max(255),
  timezone: yup.string().required('Timezone is required').max(255),
  linkedin_url: yup.string().url('Invalid URL').required('LinkedIn URL is required').max(2048),
  github_url: yup.string().url('Invalid URL').nullable().transform((v, o) => (o === '' || o === null ? null : v)).notRequired(),
  website_url: yup.string().url('Invalid URL').nullable().transform((v, o) => (o === '' || o === null ? null : v)).notRequired(),
  skills: yup.array().of(yup.string()).min(1, 'At least one skill is required').required('Skills are required'),
  languages: yup.string().required('Languages are required').max(255),
  is_public: yup.boolean().default(true),
});

const mentorDetailsTabSchema = yup.object({
  years_experience: yup.number().typeError('Years of experience must be a number').required('Years of Experience is required').min(0).max(80),
  hourly_rate_cents: yup.number().nullable().transform((v, o) => (o === '' || o === null ? null : v)).notRequired(),
  currency: yup.string().max(3).default('USD'),
  max_mentees: yup.number().typeError('Max mentees must be a number').required('Maximum active students is required').min(1).max(100),
  accepting_new_mentees: yup.boolean().default(true),
  industry: yup.string().required('Industry is required').max(255),
  specializations: yup.array().of(yup.string()).min(1, 'At least one specialization is required').required(),
  certificates: yup.array().of(yup.string()).nullable(),
  session_types: yup.array().of(yup.string()).min(1, 'At least one session type is required').required(),
  meeting_duration: yup.number().typeError('Meeting duration must be a number').required('Meeting Duration is required').min(5).max(300),
  mentoring_topics: yup.array().of(yup.string()).min(1, 'At least one mentoring topic is required').required(),
});

function CompletionRing({ percentage }) {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percentage / 100) * circumference;
  const color =
    percentage >= 80 ? 'text-green-500' : percentage >= 50 ? 'text-amber-500' : 'text-red-500';

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width="130" height="130" className="-rotate-90">
        <circle
          cx="65"
          cy="65"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="8"
          className="text-gray-200 dark:text-gray-700"
        />
        <circle
          cx="65"
          cy="65"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className={`${color} transition-all duration-700 ease-out`}
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className={`text-2xl font-bold ${color}`}>{percentage}%</span>
        <span className="text-[10px] text-gray-500 dark:text-gray-400 uppercase tracking-wide">
          Complete
        </span>
      </div>
    </div>
  );
}

function ProgressBar({ percentage }) {
  const color =
    percentage >= 80
      ? 'bg-green-500'
      : percentage >= 50
        ? 'bg-amber-500'
        : 'bg-red-500';

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
          Profile Completion
        </span>
        <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
          {percentage}%
        </span>
      </div>
      <div className="w-full h-3 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-700 ease-out ${color}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const { user, isMentor, isStudent, fetchUser } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  
  const [activeTab, setActiveTab] = useState('profile');
  const [wizardStep, setWizardStep] = useState(1);
  const [mentorWizardStep, setMentorWizardStep] = useState(1);
  
  const [skillInput, setSkillInput] = useState('');
  const [specInput, setSpecInput] = useState('');
  const [certInput, setCertInput] = useState('');
  const [sessTypeInput, setSessTypeInput] = useState('');
  const [topicInput, setTopicInput] = useState('');

  // CV inline upload state
  const cvInputRef = useRef(null);
  const [cvUpload, setCvUpload] = useState({ status: 'idle', fileName: null }); // idle | uploading | success | error

  const {
    data: profileData,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['my-profile'],
    queryFn: () => profileApi.getMyProfile(),
  });

  const { data: completionData } = useQuery({
    queryKey: ['profile-completion'],
    queryFn: () => profileApi.getCompletion(),
  });

  const profile = extractObject(profileData);
  const profileInner = profile?.profile || {};
  const completion =
    completionData?.data?.score ??
    completionData?.data?.data?.score ??
    profileInner?.completion_score ??
    0;

  const profileForm = useForm({
    resolver: yupResolver(isStudent ? studentProfileSchema : (isMentor ? mentorProfileTabSchema : profileSchema)),
    values: {
      name: profile?.user?.name || user?.name || '',
      headline: profileInner.headline || '',
      bio: profileInner.bio || '',
      university: profileInner.university || '',
      graduation_year: profileInner.graduation_year || '',
      current_company: profileInner.current_company || '',
      current_role: profileInner.current_role || '',
      country: profileInner.country || '',
      city: profileInner.city || '',
      timezone: profileInner.timezone || '',
      linkedin_url: profileInner.linkedin_url || '',
      github_url: profileInner.github_url || '',
      website_url: profileInner.website_url || '',
      is_public: profileInner.is_public ?? true,
      faculty: profileInner.faculty || '',
      department: profileInner.department || '',
      career_goal: profileInner.career_goal || '',
      target_job: profileInner.target_job || '',
      skills: profileInner.skills || [],
      languages: profileInner.languages || '',
      preferred_meeting_type: profileInner.preferred_meeting_type || '',
    },
  });

  const mentorForm = useForm({
    resolver: yupResolver(isMentor ? mentorDetailsTabSchema : mentorSchema),
    values: {
      years_experience: profileInner.mentor_profile?.years_experience || '',
      hourly_rate_cents: profileInner.mentor_profile?.hourly_rate_cents || '',
      currency: profileInner.mentor_profile?.currency || 'USD',
      max_mentees: profileInner.mentor_profile?.max_mentees || '',
      accepting_new_mentees: profileInner.mentor_profile?.accepting_new_mentees ?? true,
      industry: profileInner.mentor_profile?.industry || '',
      specializations: profileInner.mentor_profile?.specializations || [],
      certificates: profileInner.mentor_profile?.certificates || [],
      session_types: profileInner.mentor_profile?.session_types || [],
      meeting_duration: profileInner.mentor_profile?.meeting_duration || '',
      mentoring_topics: profileInner.mentor_profile?.mentoring_topics || [],
      preferred_communication: profileInner.mentor_profile?.preferred_communication || '',
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data) => profileApi.updateMyProfile(data),
    onSuccess: async () => {
      try {
        const updatedUser = await fetchUser();
        queryClient.invalidateQueries({ queryKey: ['my-profile'] });
        queryClient.invalidateQueries({ queryKey: ['profile-completion'] });
        toast.success('Profile saved successfully!');

        const isStudentUser = updatedUser?.role?.toLowerCase?.() === 'student';
        const isComplete = (updatedUser?.profile?.completion_score ?? 0) >= 100;

        if (isStudentUser && isComplete) {
          const tid = toast.loading('Generating your personalized AI mentor recommendations...');
          try {
            await recommendationApi.getPersonalized({ refresh: true });
            toast.success('Recommendations generated successfully!', { id: tid });
          } catch {
            toast.error('Recommendations generation timed out, but profile saved.', { id: tid });
          }
          navigate('/dashboard');
        }
      } catch (err) {
        toast.error('Failed to reload session data.');
      }
    },
    onError: (err) => {
      const backendErrors = err?.response?.data?.errors;
      if (backendErrors) {
        Object.entries(backendErrors).forEach(([field, messages]) => {
          const msg = Array.isArray(messages) ? messages[0] : messages;
          toast.error(`${field}: ${msg}`);
        });
      } else {
        toast.error(err?.response?.data?.message || 'Update failed');
      }
    },
  });

  const mentorMutation = useMutation({
    mutationFn: (data) => profileApi.updateMentorProfile(data),
    onSuccess: async () => {
      await fetchUser();
      queryClient.invalidateQueries({ queryKey: ['my-profile'] });
      queryClient.invalidateQueries({ queryKey: ['profile-completion'] });
      toast.success('Mentor profile updated!');
    },
    onError: (err) => {
      const backendErrors = err?.response?.data?.errors;
      if (backendErrors) {
        Object.entries(backendErrors).forEach(([field, messages]) => {
          const msg = Array.isArray(messages) ? messages[0] : messages;
          toast.error(`${field}: ${msg}`);
        });
      } else {
        toast.error(err?.response?.data?.message || 'Update failed');
      }
    },
  });

  const avatarMutation = useMutation({
    mutationFn: (formData) => profileApi.uploadAvatar(formData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-profile'] });
      toast.success('Avatar updated!');
    },
    onError: (err) => toast.error(err?.response?.data?.message || 'Avatar upload failed'),
  });

  const avatarInputRef = useRef(null);

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Avatar must be less than 2MB');
      return;
    }
    const formData = new FormData();
    formData.append('avatar', file);
    avatarMutation.mutate(formData);
    e.target.value = '';
  };

  const cvUploadMutation = useMutation({
    mutationFn: (file) => {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('operation', 'cv/analyze');
      return import('../../api/cv.js').then(({ upload }) => upload(fd));
    },
    onMutate: () => {
      setCvUpload((prev) => ({ ...prev, status: 'uploading' }));
    },
    onSuccess: (_, file) => {
      setCvUpload({ status: 'success', fileName: file.name });
      toast.success('CV uploaded successfully!');
    },
    onError: (err) => {
      setCvUpload((prev) => ({ ...prev, status: 'error' }));
      toast.error(err?.response?.data?.message || 'CV upload failed. Please try again.');
    },
  });

  const handleCvChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowed = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (!allowed.includes(file.type)) {
      toast.error('Only PDF, DOC, and DOCX files are allowed.');
      e.target.value = '';
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error('CV file must be less than 10MB.');
      e.target.value = '';
      return;
    }
    cvUploadMutation.mutate(file);
    e.target.value = '';
  };

  const skillsList = profileForm.watch('skills') || [];

  const addSkill = () => {
    const trimmed = skillInput.trim();
    if (trimmed && !skillsList.includes(trimmed)) {
      profileForm.setValue('skills', [...skillsList, trimmed], { shouldValidate: true });
      setSkillInput('');
    }
  };

  const removeSkill = (skillToRemove) => {
    profileForm.setValue('skills', skillsList.filter(s => s !== skillToRemove), { shouldValidate: true });
  };

  const specs = mentorForm.watch('specializations') || [];
  const addSpec = () => {
    const trimmed = specInput.trim();
    if (trimmed && !specs.includes(trimmed)) {
      mentorForm.setValue('specializations', [...specs, trimmed], { shouldValidate: true });
      setSpecInput('');
    }
  };
  const removeSpec = (val) => {
    mentorForm.setValue('specializations', specs.filter(x => x !== val), { shouldValidate: true });
  };

  const certs = mentorForm.watch('certificates') || [];
  const addCert = () => {
    const trimmed = certInput.trim();
    if (trimmed && !certs.includes(trimmed)) {
      mentorForm.setValue('certificates', [...certs, trimmed], { shouldValidate: true });
      setCertInput('');
    }
  };
  const removeCert = (val) => {
    mentorForm.setValue('certificates', certs.filter(x => x !== val), { shouldValidate: true });
  };

  const sessTypes = mentorForm.watch('session_types') || [];
  const addSessType = () => {
    const trimmed = sessTypeInput.trim();
    if (trimmed && !sessTypes.includes(trimmed)) {
      mentorForm.setValue('session_types', [...sessTypes, trimmed], { shouldValidate: true });
      setSessTypeInput('');
    }
  };
  const removeSessType = (val) => {
    mentorForm.setValue('session_types', sessTypes.filter(x => x !== val), { shouldValidate: true });
  };

  const topics = mentorForm.watch('mentoring_topics') || [];
  const addTopic = () => {
    const trimmed = topicInput.trim();
    if (trimmed && !topics.includes(trimmed)) {
      mentorForm.setValue('mentoring_topics', [...topics, trimmed], { shouldValidate: true });
      setTopicInput('');
    }
  };
  const removeTopic = (val) => {
    mentorForm.setValue('mentoring_topics', topics.filter(x => x !== val), { shouldValidate: true });
  };

  const handleMentorWizardNext = async () => {
    let isValid = false;
    if (mentorWizardStep === 1) {
      isValid = await profileForm.trigger([
        'name', 'headline', 'bio', 'university', 'graduation_year', 'country', 'city', 'timezone', 'languages'
      ]);
    } else if (mentorWizardStep === 2) {
      const isProfileValid = await profileForm.trigger(['current_role', 'current_company', 'skills']);
      const isMentorValid = await mentorForm.trigger(['years_experience', 'industry', 'specializations']);
      isValid = isProfileValid && isMentorValid;
    }
    if (isValid) {
      requestAnimationFrame(() => setMentorWizardStep((s) => s + 1));
    } else {
      toast.error('Please complete all required fields correctly.');
    }
  };

  const handleMentorWizardBack = () => {
    setMentorWizardStep((s) => Math.max(1, s - 1));
  };

  const handleMentorWizardSave = async () => {
    const isProfileValid = await profileForm.trigger();
    const isMentorValid = await mentorForm.trigger();

    if (!isProfileValid || !isMentorValid) {
      toast.error('Please complete all required fields correctly.');
      return;
    }

    const profileData = profileForm.getValues();
    const mentorData = mentorForm.getValues();

    const tid = toast.loading('Saving your profile and updating calculations...');
    try {
      await profileApi.updateMyProfile(profileData);
      await profileApi.updateMentorProfile(mentorData);

      // fetchUser() fetches fresh data from /auth/me and persists it into
      // localStorage/sessionStorage via storeAuthData. We then do a hard
      // redirect so AuthContext re-initialises from that fresh storage,
      // guaranteeing ProtectedRoute sees completion_score >= 100 immediately.
      await fetchUser();

      toast.success('Mentor profile setup completed successfully!', { id: tid });

      // Hard redirect — avoids React state timing race where ProtectedRoute
      // still reads the old (< 100) score before setUser() has committed.
      window.location.href = '/dashboard';
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to save mentor profile.', { id: tid });
    }
  };

  const handleWizardNext = async () => {
    let fieldsToValidate = [];
    if (wizardStep === 1) {
      fieldsToValidate = ['name', 'university', 'faculty', 'department', 'graduation_year', 'country', 'city'];
    } else if (wizardStep === 2) {
      fieldsToValidate = ['bio', 'career_goal', 'target_job', 'skills', 'languages', 'preferred_meeting_type'];
    }
    const isValid = await profileForm.trigger(fieldsToValidate);
    if (isValid) {
      // Use requestAnimationFrame to defer the step change until after the current
      // click event has fully finished. This prevents the browser from firing a
      // second click on whatever button appears at the same position after re-render.
      requestAnimationFrame(() => setWizardStep((s) => s + 1));
    } else {
      toast.error('Please complete all required fields correctly.');
    }
  };

  const handleWizardBack = () => {
    setWizardStep((s) => Math.max(1, s - 1));
  };

  // Explicit save handler — called only from the Save button's onClick.
  // Never triggered by HTML form submission or keyboard Enter.
  const handleWizardSave = async () => {
    const isValid = await profileForm.trigger();
    if (!isValid) {
      toast.error('Please complete all required fields before saving.');
      return;
    }
    updateMutation.mutate(profileForm.getValues());
  };

  if (isLoading) return <LoadingSkeleton rows={6} />;
  if (error)
    return (
      <ErrorState
        message="Failed to load profile"
        onRetry={() => queryClient.invalidateQueries({ queryKey: ['my-profile'] })}
      />
    );

  const tabs = [
    { id: 'profile', label: 'Profile' },
    ...(isMentor ? [{ id: 'mentor', label: 'Mentor Profile' }] : []),
    { id: 'account', label: 'Account' },
  ];

  // RENDER MENTOR WIZARD ONBOARDING
  if (isMentor && completion < 100) {
    return (
      <div className="max-w-4xl mx-auto space-y-6 py-4">
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-extrabold tracking-tight text-gray-900 dark:text-white flex items-center justify-center gap-2">
            <Sparkles className="w-8 h-8 text-purple-500 animate-pulse" />
            Mentor Profile Setup Wizard
          </h1>
          <p className="text-gray-500 dark:text-gray-400 max-w-xl mx-auto">
            Welcome to the community! Complete your mentor profile to get approved and start matching with eager student mentees.
          </p>
        </div>

        <ProgressBar percentage={completion} />

        {/* Stepper Header */}
        <div className="flex justify-between items-center bg-gray-50 dark:bg-gray-900/50 p-4 rounded-xl border border-gray-200 dark:border-gray-800">
          {[
            { step: 1, label: 'Personal & Education', icon: User },
            { step: 2, label: 'Experience & Skills', icon: Award },
            { step: 3, label: 'Mentorship Settings', icon: Briefcase }
          ].map((item) => {
            const StepIcon = item.icon;
            const isCompleted = completion >= 100 || mentorWizardStep > item.step;
            const isActive = mentorWizardStep === item.step;

            return (
              <div key={item.step} className="flex items-center gap-2">
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-semibold transition-all duration-300 ${
                    isCompleted
                      ? 'bg-green-500 text-white shadow-md'
                      : isActive
                        ? 'bg-purple-600 text-white shadow-lg shadow-purple-500/25 ring-2 ring-purple-500/50'
                        : 'bg-gray-200 dark:bg-gray-800 text-gray-500'
                  }`}
                >
                  {isCompleted ? <CheckCircle className="w-5 h-5" /> : <StepIcon className="w-4 h-4" />}
                </div>
                <span className={`text-xs font-semibold hidden md:inline ${isActive ? 'text-purple-600 dark:text-purple-400' : 'text-gray-500'}`}>
                  {item.label}
                </span>
                {item.step < 3 && <div className="w-8 h-px bg-gray-300 dark:bg-gray-700 hidden md:block" />}
              </div>
            );
          })}
        </div>

        <Card padding="lg" className="backdrop-blur-sm bg-white/95 dark:bg-gray-950/95 shadow-xl border-gray-100 dark:border-gray-900">
          <div className="space-y-6">
            
            {/* STEP 1: Personal & Education */}
            {mentorWizardStep === 1 && (
              <div className="space-y-4 animate-fadeIn">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2 border-b pb-2">
                  <User className="w-5 h-5 text-purple-500" />
                  Personal & Academic Background
                </h3>

                <div className="flex flex-col md:flex-row gap-6 items-center border border-dashed border-gray-200 dark:border-gray-800 p-6 rounded-2xl mb-4">
                  {/* Photo Uploader */}
                  <div className="relative shrink-0">
                    {user?.avatar || profileInner?.avatar_url ? (
                      <img
                        src={user?.avatar || profileInner?.avatar_url}
                        alt={user?.name}
                        className="w-24 h-24 rounded-full object-cover shadow-lg"
                      />
                    ) : (
                      <div className="w-24 h-24 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center text-white text-3xl font-bold shadow-lg">
                        {profileForm.watch('name')?.charAt(0)?.toUpperCase() || 'M'}
                      </div>
                    )}
                    <input
                      ref={avatarInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={handleAvatarChange}
                    />
                    <button
                      type="button"
                      onClick={() => avatarInputRef.current?.click()}
                      disabled={avatarMutation.isPending}
                      className="absolute bottom-0 right-0 p-2 rounded-full bg-purple-600 hover:bg-purple-700 text-white shadow-lg cursor-pointer transition-colors"
                      title="Upload photo"
                    >
                      <Camera className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="space-y-1 text-center md:text-left">
                    <h4 className="font-bold text-gray-900 dark:text-white">Profile Photo (Optional)</h4>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      Adding a clear photo helps build rapport with mentees. Max 2MB.
                    </p>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="Full Name *"
                    placeholder="Your full name"
                    error={profileForm.formState.errors.name?.message}
                    {...profileForm.register('name')}
                  />
                  <Input
                    label="Professional Headline *"
                    placeholder="e.g. Senior Software Architect at Microsoft"
                    error={profileForm.formState.errors.headline?.message}
                    {...profileForm.register('headline')}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="University / Education *"
                    placeholder="e.g. Stanford University"
                    error={profileForm.formState.errors.university?.message}
                    {...profileForm.register('university')}
                  />
                  <Input
                    label="Graduation Year *"
                    type="number"
                    placeholder="e.g. 2015"
                    error={profileForm.formState.errors.graduation_year?.message}
                    {...profileForm.register('graduation_year')}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Input
                    label="Country *"
                    placeholder="e.g. Egypt"
                    error={profileForm.formState.errors.country?.message}
                    {...profileForm.register('country')}
                  />
                  <Input
                    label="City *"
                    placeholder="e.g. Giza"
                    error={profileForm.formState.errors.city?.message}
                    {...profileForm.register('city')}
                  />
                  <Input
                    label="Timezone *"
                    placeholder="e.g. Africa/Cairo"
                    error={profileForm.formState.errors.timezone?.message}
                    {...profileForm.register('timezone')}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="Languages spoken * (comma-separated)"
                    placeholder="e.g. English, Arabic, German"
                    error={profileForm.formState.errors.languages?.message}
                    {...profileForm.register('languages')}
                  />
                </div>

                <TextArea
                  label="Biography / Mentoring Intro *"
                  rows={4}
                  placeholder="Share details about your professional journey, your mentoring philosophy, and how you hope to support students."
                  error={profileForm.formState.errors.bio?.message}
                  {...profileForm.register('bio')}
                />
              </div>
            )}

            {/* STEP 2: Professional Experience & Skills */}
            {mentorWizardStep === 2 && (
              <div className="space-y-4 animate-fadeIn">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2 border-b pb-2">
                  <Award className="w-5 h-5 text-purple-500" />
                  Professional Profile & Skills
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="Current Position / Role *"
                    placeholder="e.g. Technical Lead"
                    error={profileForm.formState.errors.current_role?.message}
                    {...profileForm.register('current_role')}
                  />
                  <Input
                    label="Current Company *"
                    placeholder="e.g. Google"
                    error={profileForm.formState.errors.current_company?.message}
                    {...profileForm.register('current_company')}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="Years of Experience *"
                    type="number"
                    placeholder="e.g. 8"
                    error={mentorForm.formState.errors.years_experience?.message}
                    {...mentorForm.register('years_experience')}
                  />
                  <Input
                    label="Industry *"
                    placeholder="e.g. Software Development, FinTech"
                    error={mentorForm.formState.errors.industry?.message}
                    {...mentorForm.register('industry')}
                  />
                </div>

                {/* Skills Tag Input */}
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">Skills *</label>
                  <div className="flex gap-2">
                    <Input
                      placeholder="e.g. React, Python, Machine Learning"
                      value={skillInput}
                      onChange={(e) => setSkillInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addSkill();
                        }
                      }}
                    />
                    <Button type="button" onClick={addSkill} variant="secondary">Add</Button>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {skillsList.map((s, i) => (
                      <span key={i} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400 border border-purple-200 dark:border-purple-800">
                        {s}
                        <button type="button" onClick={() => removeSkill(s)} className="hover:text-red-500 font-bold transition-colors">
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                  {profileForm.formState.errors.skills && (
                    <p className="text-sm text-red-500">{profileForm.formState.errors.skills.message}</p>
                  )}
                  {/* Preset Skills */}
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {['React', 'Node.js', 'Python', 'FastAPI', 'System Design', 'Git', 'Databases', 'Cloud (AWS)'].map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => {
                          if (!skillsList.includes(p)) {
                            profileForm.setValue('skills', [...skillsList, p], { shouldValidate: true });
                          }
                        }}
                        className="px-2 py-0.5 text-xs rounded bg-gray-100 hover:bg-gray-200 text-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                      >
                        + {p}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Specializations Tag Input */}
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">Specializations *</label>
                  <div className="flex gap-2">
                    <Input
                      placeholder="e.g. Backend Development, DevOps Architecture"
                      value={specInput}
                      onChange={(e) => setSpecInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addSpec();
                        }
                      }}
                    />
                    <Button type="button" onClick={addSpec} variant="secondary">Add</Button>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {specs.map((s, i) => (
                      <span key={i} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400 border border-purple-200 dark:border-purple-800">
                        {s}
                        <button type="button" onClick={() => removeSpec(s)} className="hover:text-red-500 font-bold transition-colors">
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                  {mentorForm.formState.errors.specializations && (
                    <p className="text-sm text-red-500">{mentorForm.formState.errors.specializations.message}</p>
                  )}
                  {/* Presets */}
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {['Backend Development', 'Frontend Development', 'Cloud Architecture', 'Mobile Apps', 'AI / ML Engineering'].map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => {
                          if (!specs.includes(p)) {
                            mentorForm.setValue('specializations', [...specs, p], { shouldValidate: true });
                          }
                        }}
                        className="px-2 py-0.5 text-xs rounded bg-gray-100 hover:bg-gray-200 text-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                      >
                        + {p}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Certificates Tag Input */}
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">Certificates (Optional)</label>
                  <div className="flex gap-2">
                    <Input
                      placeholder="e.g. AWS Solutions Architect, PMP"
                      value={certInput}
                      onChange={(e) => setCertInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addCert();
                        }
                      }}
                    />
                    <Button type="button" onClick={addCert} variant="secondary">Add</Button>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {certs.map((c, i) => (
                      <span key={i} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300 border border-gray-200 dark:border-gray-700">
                        {c}
                        <button type="button" onClick={() => removeCert(c)} className="hover:text-red-500 font-bold transition-colors">
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: Mentorship Settings & Links */}
            {mentorWizardStep === 3 && (
              <div className="space-y-4 animate-fadeIn">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2 border-b pb-2">
                  <Briefcase className="w-5 h-5 text-purple-500" />
                  Mentorship Preferences & Social links
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Session Types */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">Session Types *</label>
                    <div className="flex gap-2">
                      <Input
                        placeholder="e.g. 1:1 Mentorship, Code Review"
                        value={sessTypeInput}
                        onChange={(e) => setSessTypeInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addSessType();
                          }
                        }}
                      />
                      <Button type="button" onClick={addSessType} variant="secondary">Add</Button>
                    </div>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {sessTypes.map((s, i) => (
                        <span key={i} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400 border border-purple-200 dark:border-purple-800">
                          {s}
                          <button type="button" onClick={() => removeSessType(s)} className="hover:text-red-500 font-bold transition-colors">
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                    {/* Presets */}
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {['1:1 Mentorship', 'Mock Interview', 'Resume Review', 'Code Walkthrough'].map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => {
                            if (!sessTypes.includes(p)) {
                              mentorForm.setValue('session_types', [...sessTypes, p], { shouldValidate: true });
                            }
                          }}
                          className="px-2 py-0.5 text-xs rounded bg-gray-100 hover:bg-gray-200 text-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                        >
                          + {p}
                        </button>
                      ))}
                    </div>
                    {mentorForm.formState.errors.session_types && (
                      <p className="text-sm text-red-500">{mentorForm.formState.errors.session_types.message}</p>
                    )}
                  </div>

                  {/* Mentoring Topics */}
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">Mentoring Topics *</label>
                    <div className="flex gap-2">
                      <Input
                        placeholder="e.g. Web Architecture, Algorithms"
                        value={topicInput}
                        onChange={(e) => setTopicInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addTopic();
                          }
                        }}
                      />
                      <Button type="button" onClick={addTopic} variant="secondary">Add</Button>
                    </div>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {topics.map((t, i) => (
                        <span key={i} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400 border border-purple-200 dark:border-purple-800">
                          {t}
                          <button type="button" onClick={() => removeTopic(t)} className="hover:text-red-500 font-bold transition-colors">
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                    {/* Presets */}
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {['Career Planning', 'Software Design', 'Tech Stack Choice', 'Job Search'].map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => {
                            if (!topics.includes(p)) {
                              mentorForm.setValue('mentoring_topics', [...topics, p], { shouldValidate: true });
                            }
                          }}
                          className="px-2 py-0.5 text-xs rounded bg-gray-100 hover:bg-gray-200 text-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                        >
                          + {p}
                        </button>
                      ))}
                    </div>
                    {mentorForm.formState.errors.mentoring_topics && (
                      <p className="text-sm text-red-500">{mentorForm.formState.errors.mentoring_topics.message}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="Meeting Duration (Minutes) *"
                    type="number"
                    placeholder="e.g. 45"
                    error={mentorForm.formState.errors.meeting_duration?.message}
                    {...mentorForm.register('meeting_duration')}
                  />
                  <Input
                    label="Max Active Mentees *"
                    type="number"
                    placeholder="e.g. 3"
                    error={mentorForm.formState.errors.max_mentees?.message}
                    {...mentorForm.register('max_mentees')}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t pt-4">
                  <Input
                    label="LinkedIn Profile URL *"
                    placeholder="https://linkedin.com/in/..."
                    error={profileForm.formState.errors.linkedin_url?.message}
                    {...profileForm.register('linkedin_url')}
                  />
                  <Input
                    label="GitHub Profile URL"
                    placeholder="https://github.com/..."
                    error={profileForm.formState.errors.github_url?.message}
                    {...profileForm.register('github_url')}
                  />
                  <Input
                    label="Personal Website / Portfolio URL"
                    placeholder="https://..."
                    error={profileForm.formState.errors.website_url?.message}
                    {...profileForm.register('website_url')}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t pt-4">
                  <Input
                    label="Hourly Rate (Optional, in Cents)"
                    type="number"
                    placeholder="e.g. 5000 for $50/hour"
                    error={mentorForm.formState.errors.hourly_rate_cents?.message}
                    {...mentorForm.register('hourly_rate_cents')}
                  />
                  <Input
                    label="Currency (Optional)"
                    placeholder="USD"
                    error={mentorForm.formState.errors.currency?.message}
                    {...mentorForm.register('currency')}
                  />
                </div>

                <div className="p-4 rounded-xl bg-purple-50 dark:bg-purple-900/10 border border-purple-100 dark:border-purple-900/30 flex gap-3 items-start">
                  <Clock className="w-5 h-5 text-purple-500 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-sm font-semibold text-purple-900 dark:text-purple-300">Set Availability Slots</h4>
                    <p className="text-xs text-purple-800 dark:text-purple-400 mt-1">
                      You can define your recurring available days and time slots under the "Manage Availability" tab anytime from the navigation menu. To get approved, you need to add at least one available slot.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-4 items-center border-t pt-4">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="accepting_new_mentees"
                      className="rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                      {...mentorForm.register('accepting_new_mentees')}
                    />
                    <label htmlFor="accepting_new_mentees" className="text-sm text-gray-700 dark:text-gray-300">
                      Accepting New Mentees
                    </label>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="is_public"
                      className="rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                      {...profileForm.register('is_public')}
                    />
                    <label htmlFor="is_public" className="text-sm text-gray-700 dark:text-gray-300">
                      Make my profile discoverable/public to students
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* Stepper Footer Controls */}
            <div className="flex justify-between items-center border-t pt-4">
              {mentorWizardStep > 1 ? (
                <Button type="button" variant="outline" onClick={handleMentorWizardBack} icon={ArrowLeft}>
                  Back
                </Button>
              ) : (
                <div />
              )}

              {mentorWizardStep < 3 ? (
                <Button type="button" onClick={handleMentorWizardNext} icon={ArrowRight}>
                  Next Step
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={handleMentorWizardSave}
                  icon={Save}
                >
                  Save & Complete Profile
                </Button>
              )}
            </div>
          </div>
        </Card>
      </div>
    );
  }
  if (isStudent) {
    return (
      <div className="max-w-4xl mx-auto space-y-6 py-4">
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-extrabold tracking-tight text-gray-900 dark:text-white flex items-center justify-center gap-2">
            <Sparkles className="w-8 h-8 text-blue-500 animate-pulse" />
            Complete Your Profile Setup
          </h1>
          <p className="text-gray-500 dark:text-gray-400 max-w-xl mx-auto">
            Fill out your details to match you with top industry alumni mentors who can help you achieve your career goals.
          </p>
        </div>

        <ProgressBar percentage={completion} />

        {/* Stepper Header */}
        <div className="flex justify-between items-center bg-gray-50 dark:bg-gray-900/50 p-4 rounded-xl border border-gray-200 dark:border-gray-800">
          {[
            { step: 1, label: 'Academic & Location', icon: GraduationCap },
            { step: 2, label: 'Career & Skills', icon: Award },
            { step: 3, label: 'Links & Photo', icon: LinkIcon }
          ].map((item) => {
            const StepIcon = item.icon;
            const isCompleted = completion >= 100 || wizardStep > item.step;
            const isActive = wizardStep === item.step;

            return (
              <div key={item.step} className="flex items-center gap-2">
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-semibold transition-all duration-300 ${
                    isCompleted
                      ? 'bg-green-500 text-white shadow-md'
                      : isActive
                        ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/25 ring-2 ring-blue-500/50'
                        : 'bg-gray-200 dark:bg-gray-800 text-gray-500'
                  }`}
                >
                  {isCompleted ? <CheckCircle className="w-5 h-5" /> : <StepIcon className="w-4 h-4" />}
                </div>
                <span className={`text-xs font-semibold hidden md:inline ${isActive ? 'text-blue-600 dark:text-blue-400' : 'text-gray-500'}`}>
                  {item.label}
                </span>
                {item.step < 3 && <div className="w-8 h-px bg-gray-300 dark:bg-gray-700 hidden md:block" />}
              </div>
            );
          })}
        </div>

        <Card padding="lg" className="backdrop-blur-sm bg-white/95 dark:bg-gray-950/95 shadow-xl border-gray-100 dark:border-gray-900">
          <div className="space-y-6">
            
            {/* STEP 1: Academic & Location */}
            {wizardStep === 1 && (
              <div className="space-y-4 animate-fadeIn">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2 border-b pb-2">
                  <GraduationCap className="w-5 h-5 text-blue-500" />
                  Academic & Basic Info
                </h3>
                
                <Input
                  label="Full Name *"
                  icon={User}
                  placeholder="Your full name"
                  error={profileForm.formState.errors.name?.message}
                  {...profileForm.register('name')}
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="University *"
                    placeholder="e.g. MIT"
                    error={profileForm.formState.errors.university?.message}
                    {...profileForm.register('university')}
                  />
                  <Input
                    label="Graduation Year *"
                    type="number"
                    placeholder="e.g. 2026"
                    error={profileForm.formState.errors.graduation_year?.message}
                    {...profileForm.register('graduation_year')}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="Faculty *"
                    placeholder="e.g. Faculty of Science"
                    error={profileForm.formState.errors.faculty?.message}
                    {...profileForm.register('faculty')}
                  />
                  <Input
                    label="Department *"
                    placeholder="e.g. Computer Science"
                    error={profileForm.formState.errors.department?.message}
                    {...profileForm.register('department')}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Input
                    label="Country *"
                    placeholder="e.g. Egypt"
                    error={profileForm.formState.errors.country?.message}
                    {...profileForm.register('country')}
                  />
                  <Input
                    label="City *"
                    placeholder="e.g. Cairo"
                    error={profileForm.formState.errors.city?.message}
                    {...profileForm.register('city')}
                  />
                  <Input
                    label="Timezone"
                    placeholder="e.g. Africa/Cairo"
                    error={profileForm.formState.errors.timezone?.message}
                    {...profileForm.register('timezone')}
                  />
                </div>
              </div>
            )}

            {/* STEP 2: Career, Bio & Skills */}
            {wizardStep === 2 && (
              <div className="space-y-4 animate-fadeIn">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2 border-b pb-2">
                  <Briefcase className="w-5 h-5 text-purple-500" />
                  Career Goals & Skill Sets
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="Career Goal *"
                    placeholder="e.g. Artificial Intelligence Engineer"
                    error={profileForm.formState.errors.career_goal?.message}
                    {...profileForm.register('career_goal')}
                  />
                  <Input
                    label="Target Job *"
                    placeholder="e.g. Software Engineer"
                    error={profileForm.formState.errors.target_job?.message}
                    {...profileForm.register('target_job')}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="Languages *"
                    placeholder="e.g. Arabic, English"
                    error={profileForm.formState.errors.languages?.message}
                    {...profileForm.register('languages')}
                  />
                  <Select
                    label="Preferred Meeting Type *"
                    error={profileForm.formState.errors.preferred_meeting_type?.message}
                    {...profileForm.register('preferred_meeting_type')}
                    options={[
                      { value: '', label: 'Select option' },
                      { value: 'Online', label: 'Online' },
                      { value: 'In-Person', label: 'In-Person' },
                      { value: 'Hybrid', label: 'Hybrid' },
                    ]}
                  />
                </div>

                {/* Skills Tag Input */}
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">Skills *</label>
                  <div className="flex gap-2">
                    <Input
                      placeholder="e.g. Python, React, Data Analysis"
                      value={skillInput}
                      onChange={(e) => setSkillInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addSkill();
                        }
                      }}
                    />
                    <Button type="button" onClick={addSkill} variant="secondary">Add</Button>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {skillsList.map((s, i) => (
                      <span key={i} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 border border-blue-200 dark:border-blue-800">
                        {s}
                        <button type="button" onClick={() => removeSkill(s)} className="hover:text-red-500 font-bold transition-colors">
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                  {profileForm.formState.errors.skills && (
                    <p className="text-sm text-red-500">{profileForm.formState.errors.skills.message}</p>
                  )}
                </div>

                <TextArea
                  label="Bio / Profile Description *"
                  rows={4}
                  placeholder="Introduce yourself to prospective mentors. Write a summary of your academic path and professional interests."
                  error={profileForm.formState.errors.bio?.message}
                  {...profileForm.register('bio')}
                />
              </div>
            )}

            {/* STEP 3: Photo & Links */}
            {wizardStep === 3 && (
              <div className="space-y-6 animate-fadeIn">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2 border-b pb-2">
                  <LinkIcon className="w-5 h-5 text-indigo-500" />
                  Profile Photo & Social Connections
                </h3>

                <div className="flex flex-col md:flex-row gap-6 items-center border border-dashed border-gray-200 dark:border-gray-800 p-6 rounded-2xl">
                  {/* Photo Uploader */}
                  <div className="relative shrink-0">
                    {user?.avatar || profileInner?.avatar_url ? (
                      <img
                        src={user?.avatar || profileInner?.avatar_url}
                        alt={user?.name}
                        className="w-28 h-28 rounded-full object-cover shadow-lg"
                      />
                    ) : (
                      <div className="w-28 h-28 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-3xl font-bold shadow-lg">
                        {profileForm.watch('name')?.charAt(0)?.toUpperCase() || 'U'}
                      </div>
                    )}
                    <input
                      ref={avatarInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={handleAvatarChange}
                    />
                    <button
                      type="button"
                      onClick={() => avatarInputRef.current?.click()}
                      disabled={avatarMutation.isPending}
                      className="absolute bottom-0 right-0 p-2 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-lg cursor-pointer transition-colors"
                      title="Upload photo"
                    >
                      <Camera className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="space-y-1 text-center md:text-left">
                    <h4 className="font-bold text-gray-900 dark:text-white">Profile Photo (Optional)</h4>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      Adding a photo helps build trust with potential mentors. Max 2MB (JPG, PNG, WEBP).
                    </p>
                  </div>
                </div>

                {/* CV Section — inline upload, no navigation */}
                <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-900/30 flex gap-3 items-start">
                  <FileText className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-semibold text-blue-900 dark:text-blue-300">CV Upload & Analysis (Recommended)</h4>
                    <p className="text-xs text-blue-800 dark:text-blue-400 mt-1">
                      Upload your CV so the AI recommendation engine can automatically enrich your profile. PDF, DOC, DOCX · max 10 MB.
                    </p>

                    {/* Hidden file input */}
                    <input
                      ref={cvInputRef}
                      type="file"
                      accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                      className="hidden"
                      onChange={handleCvChange}
                    />

                    {/* Upload trigger + status indicator */}
                    <div className="mt-3 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => cvInputRef.current?.click()}
                        disabled={cvUpload.status === 'uploading'}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white transition-colors shadow-sm cursor-pointer disabled:cursor-not-allowed"
                      >
                        {cvUpload.status === 'uploading' ? (
                          <>
                            <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin inline-block" />
                            Uploading…
                          </>
                        ) : (
                          <>
                            <Upload className="w-3.5 h-3.5" />
                            {cvUpload.status === 'success' ? 'Replace CV' : 'Upload CV'}
                          </>
                        )}
                      </button>

                      {cvUpload.status === 'success' && cvUpload.fileName && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-green-700 dark:text-green-400">
                          <CheckCircle className="w-3.5 h-3.5" />
                          <span className="truncate max-w-[200px]" title={cvUpload.fileName}>{cvUpload.fileName}</span>
                        </span>
                      )}

                      {cvUpload.status === 'error' && (
                        <span className="text-xs font-medium text-red-600 dark:text-red-400">
                          Upload failed — try again.
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Input
                    label="LinkedIn Profile URL"
                    placeholder="https://linkedin.com/in/..."
                    error={profileForm.formState.errors.linkedin_url?.message}
                    {...profileForm.register('linkedin_url')}
                  />
                  <Input
                    label="GitHub Profile URL"
                    placeholder="https://github.com/..."
                    error={profileForm.formState.errors.github_url?.message}
                    {...profileForm.register('github_url')}
                  />
                  <Input
                    label="Personal Website URL"
                    placeholder="https://..."
                    error={profileForm.formState.errors.website_url?.message}
                    {...profileForm.register('website_url')}
                  />
                </div>

                <div className="flex items-center gap-2 border-t pt-4">
                  <input
                    type="checkbox"
                    id="is_public"
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    {...profileForm.register('is_public')}
                  />
                  <label htmlFor="is_public" className="text-sm text-gray-700 dark:text-gray-300">
                    Allow mentors to discover my profile (Make Profile Public)
                  </label>
                </div>
              </div>
            )}

            {/* Stepper Footer Controls */}
            <div className="flex justify-between items-center border-t pt-4">
              {wizardStep > 1 ? (
                <Button type="button" variant="outline" onClick={handleWizardBack} icon={ArrowLeft}>
                  Back
                </Button>
              ) : (
                <div />
              )}

              {wizardStep < 3 ? (
                <Button type="button" onClick={handleWizardNext} icon={ArrowRight}>
                  Next Step
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={handleWizardSave}
                  loading={updateMutation.isPending}
                  icon={Save}
                >
                  Save & Complete Profile
                </Button>
              )}
            </div>
          </div>
        </Card>
      </div>
    );
  }

  // RENDER TRADITIONAL MENTOR / ADMIN VIEW
  return (
    <div className="space-y-6">
      <PageHeader title="My Profile" description="Manage your personal information" />

      <ProgressBar percentage={completion} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-4">
          <Card padding="lg">
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="relative">
                {user?.avatar || profileInner?.avatar_url ? (
                  <img
                    src={user?.avatar || profileInner?.avatar_url}
                    alt={user?.name}
                    className="w-28 h-28 rounded-full object-cover shadow-lg"
                  />
                ) : (
                  <div className="w-28 h-28 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-3xl font-bold shadow-lg">
                    {profile?.user?.name?.charAt(0)?.toUpperCase() || 'U'}
                  </div>
                )}
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={handleAvatarChange}
                />
                <button
                  onClick={() => avatarInputRef.current?.click()}
                  disabled={avatarMutation.isPending}
                  className="absolute bottom-0 right-0 p-1.5 rounded-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-sm hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors cursor-pointer disabled:opacity-50"
                  title="Change avatar"
                >
                  {avatarMutation.isPending ? (
                    <div className="w-3.5 h-3.5 border-2 border-gray-300 border-t-blue-500 rounded-full animate-spin" />
                  ) : (
                    <Camera className="w-3.5 h-3.5 text-gray-600 dark:text-gray-300" />
                  )}
                </button>
              </div>

              <div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">
                  {profile?.user?.name || user?.name}
                </h2>
                {profileInner.headline && (
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    {profileInner.headline}
                  </p>
                )}
              </div>

              <span
                className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold capitalize
                  ${
                    user?.role === 'mentor'
                      ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400'
                      : user?.role === 'admin'
                        ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                        : 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                  }`}
              >
                {user?.role}
              </span>

              <CompletionRing percentage={completion} />
            </div>
          </Card>
        </div>

        <div className="lg:col-span-2 space-y-4">
          <div className="flex gap-1 border-b border-gray-200 dark:border-gray-700">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors cursor-pointer ${
                  activeTab === tab.id
                    ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
                    : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'profile' && (
            <Card padding="lg">
              <form
                onSubmit={profileForm.handleSubmit((data) => {
                  updateMutation.mutate(data);
                })}
                className="space-y-5"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="Full Name"
                    placeholder="Your full name"
                    error={profileForm.formState.errors.name?.message}
                    {...profileForm.register('name')}
                  />
                  <Input
                    label="Headline"
                    icon={Briefcase}
                    placeholder="e.g. Software Engineer at Google"
                    error={profileForm.formState.errors.headline?.message}
                    {...profileForm.register('headline')}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="University"
                    placeholder="e.g. MIT"
                    error={profileForm.formState.errors.university?.message}
                    {...profileForm.register('university')}
                  />
                  <Input
                    label="Graduation Year"
                    type="number"
                    placeholder="e.g. 2024"
                    error={profileForm.formState.errors.graduation_year?.message}
                    {...profileForm.register('graduation_year')}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="Current Company"
                    placeholder="e.g. Google"
                    error={profileForm.formState.errors.current_company?.message}
                    {...profileForm.register('current_company')}
                  />
                  <Input
                    label="Current Role"
                    placeholder="e.g. Senior Software Engineer"
                    error={profileForm.formState.errors.current_role?.message}
                    {...profileForm.register('current_role')}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Input
                    label="City"
                    placeholder="e.g. New York"
                    error={profileForm.formState.errors.city?.message}
                    {...profileForm.register('city')}
                  />
                  <Input
                    label="Country"
                    placeholder="e.g. USA"
                    error={profileForm.formState.errors.country?.message}
                    {...profileForm.register('country')}
                  />
                  <Input
                    label="Timezone"
                    placeholder="e.g. America/New_York"
                    error={profileForm.formState.errors.timezone?.message}
                    {...profileForm.register('timezone')}
                  />
                </div>

                <div className="flex items-center gap-2 mt-2">
                  <input
                    type="checkbox"
                    id="is_public"
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    {...profileForm.register('is_public')}
                  />
                  <label htmlFor="is_public" className="text-sm text-gray-700 dark:text-gray-300">
                    Make Profile Public
                  </label>
                </div>

                <TextArea
                  label="Bio"
                  rows={4}
                  placeholder="Tell the community about yourself, your journey, and what drives you..."
                  error={profileForm.formState.errors.bio?.message}
                  {...profileForm.register('bio')}
                />

                <div>
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3 flex items-center gap-1.5">
                    <LinkIcon className="w-4 h-4" />
                    Social Links
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Input
                      label="LinkedIn"
                      placeholder="https://linkedin.com/in/..."
                      error={profileForm.formState.errors.linkedin_url?.message}
                      {...profileForm.register('linkedin_url')}
                    />
                    <Input
                      label="GitHub"
                      placeholder="https://github.com/..."
                      error={profileForm.formState.errors.github_url?.message}
                      {...profileForm.register('github_url')}
                    />
                    <Input
                      label="Website"
                      placeholder="https://..."
                      error={profileForm.formState.errors.website_url?.message}
                      {...profileForm.register('website_url')}
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <Button type="submit" loading={updateMutation.isPending} icon={Save}>
                    Save Changes
                  </Button>
                </div>
              </form>
            </Card>
          )}

          {activeTab === 'mentor' && (
            <Card padding="lg">
              <form
                onSubmit={mentorForm.handleSubmit((data) => {
                  mentorMutation.mutate(data);
                })}
                className="space-y-6"
              >
                {/* ── Section: General Settings ── */}
                <div>
                  <p className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                    <Award className="w-4 h-4" />
                    General Settings
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input
                      label="Years of Experience"
                      type="number"
                      placeholder="e.g. 5"
                      error={mentorForm.formState.errors.years_experience?.message}
                      {...mentorForm.register('years_experience')}
                    />
                    <Input
                      label="Max Active Mentees"
                      type="number"
                      placeholder="e.g. 10"
                      error={mentorForm.formState.errors.max_mentees?.message}
                      {...mentorForm.register('max_mentees')}
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                    <Input
                      label="Hourly Rate (Cents)"
                      type="number"
                      placeholder="e.g. 5000 for $50"
                      error={mentorForm.formState.errors.hourly_rate_cents?.message}
                      {...mentorForm.register('hourly_rate_cents')}
                    />
                    <Input
                      label="Currency"
                      placeholder="e.g. USD"
                      error={mentorForm.formState.errors.currency?.message}
                      {...mentorForm.register('currency')}
                    />
                  </div>
                  <div className="flex items-center gap-2 mt-4">
                    <input
                      type="checkbox"
                      id="accepting_new_mentees"
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      {...mentorForm.register('accepting_new_mentees')}
                    />
                    <label htmlFor="accepting_new_mentees" className="text-sm text-gray-700 dark:text-gray-300">
                      Accepting New Mentees
                    </label>
                  </div>
                </div>

                {/* ── Section: Professional Details ── */}
                <div className="border-t border-gray-100 dark:border-gray-800 pt-5">
                  <p className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                    <Briefcase className="w-4 h-4" />
                    Professional Details
                  </p>
                  <div>
                    <Select
                      label="Industry"
                      error={mentorForm.formState.errors.industry?.message}
                      {...mentorForm.register('industry')}
                    >
                      <option value="">Select industry…</option>
                      {['Technology','Finance','Healthcare','Education','Marketing','Design','Consulting','Legal','Engineering','Research','Media','Non-profit','Other'].map(i => (
                        <option key={i} value={i}>{i}</option>
                      ))}
                    </Select>
                  </div>
                  <div className="mt-4">
                    <Select
                      label="Session Duration (minutes)"
                      error={mentorForm.formState.errors.meeting_duration?.message}
                      {...mentorForm.register('meeting_duration')}
                    >
                      <option value="">Select duration…</option>
                      {[15,30,45,60,90,120].map(d => (
                        <option key={d} value={d}>{d} min</option>
                      ))}
                    </Select>
                  </div>
                </div>

                {/* ── Section: Specializations ── */}
                <div className="border-t border-gray-100 dark:border-gray-800 pt-5">
                  <p className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" />
                    Specializations
                  </p>
                  {mentorForm.formState.errors.specializations && (
                    <p className="text-xs text-red-500 mb-2">{mentorForm.formState.errors.specializations.message}</p>
                  )}
                  <div className="flex flex-wrap gap-2 mb-2">
                    {specs.map((s) => (
                      <span key={s} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300">
                        {s}
                        <button type="button" onClick={() => removeSpec(s)} className="hover:text-red-500 cursor-pointer"><X className="w-3 h-3" /></button>
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <div className="flex-1">
                      <Input
                        placeholder="e.g. Machine Learning"
                        value={specInput}
                        onChange={(e) => setSpecInput(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addSpec(); } }}
                      />
                    </div>
                    <button type="button" onClick={addSpec} className="px-3 py-2 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-sm font-medium flex items-center gap-1 cursor-pointer transition-colors">
                      <Plus className="w-4 h-4" /> Add
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {['React','Node.js','Python','Data Science','Machine Learning','Cloud (AWS)','Product Management','UX Design','DevOps','Cybersecurity'].filter(p => !specs.includes(p)).map(p => (
                      <button key={p} type="button" onClick={() => mentorForm.setValue('specializations', [...specs, p], { shouldValidate: true })}
                        className="px-2 py-0.5 text-xs rounded-full border border-dashed border-purple-300 dark:border-purple-700 text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-900/20 cursor-pointer transition-colors">
                        + {p}
                      </button>
                    ))}
                  </div>
                </div>

                {/* ── Section: Session Types ── */}
                <div className="border-t border-gray-100 dark:border-gray-800 pt-5">
                  <p className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                    <FileText className="w-4 h-4" />
                    Session Types
                  </p>
                  {mentorForm.formState.errors.session_types && (
                    <p className="text-xs text-red-500 mb-2">{mentorForm.formState.errors.session_types.message}</p>
                  )}
                  <div className="flex flex-wrap gap-2 mb-2">
                    {sessTypes.map((s) => (
                      <span key={s} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                        {s}
                        <button type="button" onClick={() => removeSessType(s)} className="hover:text-red-500 cursor-pointer"><X className="w-3 h-3" /></button>
                      </span>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {['1:1 Mentoring','Mock Interview','Code Review','Portfolio Review','Career Coaching','Technical Deep-dive','Resume Review','Project Guidance'].filter(p => !sessTypes.includes(p)).map(p => (
                      <button key={p} type="button" onClick={() => mentorForm.setValue('session_types', [...sessTypes, p], { shouldValidate: true })}
                        className="px-2 py-0.5 text-xs rounded-full border border-dashed border-blue-300 dark:border-blue-700 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 cursor-pointer transition-colors">
                        + {p}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2 mt-2">
                    <div className="flex-1">
                      <Input
                        placeholder="Custom session type…"
                        value={sessTypeInput}
                        onChange={(e) => setSessTypeInput(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addSessType(); } }}
                      />
                    </div>
                    <button type="button" onClick={addSessType} className="px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium flex items-center gap-1 cursor-pointer transition-colors">
                      <Plus className="w-4 h-4" /> Add
                    </button>
                  </div>
                </div>

                {/* ── Section: Mentoring Topics ── */}
                <div className="border-t border-gray-100 dark:border-gray-800 pt-5">
                  <p className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                    <GraduationCap className="w-4 h-4" />
                    Mentoring Topics
                  </p>
                  {mentorForm.formState.errors.mentoring_topics && (
                    <p className="text-xs text-red-500 mb-2">{mentorForm.formState.errors.mentoring_topics.message}</p>
                  )}
                  <div className="flex flex-wrap gap-2 mb-2">
                    {topics.map((t) => (
                      <span key={t} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300">
                        {t}
                        <button type="button" onClick={() => removeTopic(t)} className="hover:text-red-500 cursor-pointer"><X className="w-3 h-3" /></button>
                      </span>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {['Career Development','Interview Prep','System Design','Algorithms','Leadership','Entrepreneurship','Open Source','Networking','Job Search','Salary Negotiation'].filter(p => !topics.includes(p)).map(p => (
                      <button key={p} type="button" onClick={() => mentorForm.setValue('mentoring_topics', [...topics, p], { shouldValidate: true })}
                        className="px-2 py-0.5 text-xs rounded-full border border-dashed border-green-300 dark:border-green-700 text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/20 cursor-pointer transition-colors">
                        + {p}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <div className="flex-1">
                      <Input
                        placeholder="Custom topic…"
                        value={topicInput}
                        onChange={(e) => setTopicInput(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTopic(); } }}
                      />
                    </div>
                    <button type="button" onClick={addTopic} className="px-3 py-2 rounded-lg bg-green-600 hover:bg-green-700 text-white text-sm font-medium flex items-center gap-1 cursor-pointer transition-colors">
                      <Plus className="w-4 h-4" /> Add
                    </button>
                  </div>
                </div>

                {/* ── Section: Certificates ── */}
                <div className="border-t border-gray-100 dark:border-gray-800 pt-5">
                  <p className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                    <CheckCircle className="w-4 h-4" />
                    Certificates & Credentials
                    <span className="text-xs font-normal text-gray-400 ml-1">(optional)</span>
                  </p>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {certs.map((c) => (
                      <span key={c} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
                        {c}
                        <button type="button" onClick={() => removeCert(c)} className="hover:text-red-500 cursor-pointer"><X className="w-3 h-3" /></button>
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <div className="flex-1">
                      <Input
                        placeholder="e.g. AWS Solutions Architect"
                        value={certInput}
                        onChange={(e) => setCertInput(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCert(); } }}
                      />
                    </div>
                    <button type="button" onClick={addCert} className="px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-sm font-medium flex items-center gap-1 cursor-pointer transition-colors">
                      <Plus className="w-4 h-4" /> Add
                    </button>
                  </div>
                </div>

                <div className="flex justify-end pt-2 border-t border-gray-100 dark:border-gray-800">
                  <Button type="submit" loading={mentorMutation.isPending} icon={Save}>
                    Update Mentor Profile
                  </Button>
                </div>
              </form>
            </Card>
          )}

          {activeTab === 'account' && (
            <Card padding="lg">
              <div className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-1">
                    <label className="flex items-center gap-1.5 text-sm font-medium text-gray-500 dark:text-gray-400">
                      <User className="w-4 h-4" />
                      Name
                    </label>
                    <p className="text-gray-900 dark:text-gray-100 font-medium">
                      {profile?.user?.name || user?.name}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <label className="flex items-center gap-1.5 text-sm font-medium text-gray-500 dark:text-gray-400">
                      <Mail className="w-4 h-4" />
                      Email
                    </label>
                    <p className="text-gray-900 dark:text-gray-100 font-medium">
                      {profile?.user?.email || user?.email}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <label className="flex items-center gap-1.5 text-sm font-medium text-gray-500 dark:text-gray-400">
                      <Briefcase className="w-4 h-4" />
                      Role
                    </label>
                    <p className="text-gray-900 dark:text-gray-100 font-medium capitalize">
                      {user?.role}
                    </p>
                  </div>
                </div>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
