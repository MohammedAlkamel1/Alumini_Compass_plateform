import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import {
  UserPlus,
  Mail,
  Lock,
  User,
  GraduationCap,
  ArrowRight,
  BookOpen,
  CheckCircle,
  MailCheck,
  Rocket,
  ShieldCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import { useAuth } from '../../contexts/AuthContext';

const schema = yup.object({
  name: yup.string().required('Name is required').max(255),
  email: yup.string().email('Invalid email').required('Email is required'),
  password: yup.string().min(8, 'Min 8 characters').required('Password is required'),
  password_confirmation: yup
    .string()
    .oneOf([yup.ref('password')], 'Passwords must match')
    .required('Confirm password is required'),
  // Admin cannot self-register from the public UI
  role: yup.string().oneOf(['student', 'mentor'], 'Select a role').required('Role is required'),
});

const steps = [
  { icon: UserPlus, label: 'Register', description: 'Create your account' },
  { icon: MailCheck, label: 'Verify', description: 'Confirm your email' },
  { icon: Rocket, label: 'Start', description: 'Begin your journey' },
];

const roles = [
  {
    value: 'student',
    title: 'Student',
    description: 'Connect with mentors and grow your career',
    icon: BookOpen,
    gradient: 'from-blue-500 to-cyan-500',
    ring: 'ring-blue-500',
  },
  {
    value: 'mentor',
    title: 'Mentor',
    description: 'Guide students and share your experience',
    icon: GraduationCap,
    gradient: 'from-purple-500 to-pink-500',
    ring: 'ring-purple-500',
  },
];

export default function RegisterPage() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(schema),
    defaultValues: { role: 'student' },
  });

  const selectedRole = watch('role');

  const onSubmit = async (data) => {
    setSubmitting(true);
    try {
      const userData = await registerUser(data);
      toast.success('Registration successful!');
      const role = userData?.role?.toLowerCase?.();
      if (role === 'admin') {
        navigate('/admin', { replace: true });
      } else if (role === 'student') {
        navigate('/profile', { replace: true });
      } else {
        navigate('/dashboard', { replace: true });
      }
    } catch (err) {
      const msg = err?.response?.data?.message || err?.data?.message || 'Registration failed';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row dark:bg-gray-950 overflow-y-auto">
      {/* Left Panel - Branding & Steps */}
      <div className="hidden xl:flex xl:w-[38%] relative overflow-hidden bg-gradient-to-br from-purple-600 via-purple-700 to-indigo-800">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-10 right-10 w-80 h-80 bg-white rounded-full blur-3xl" />
          <div className="absolute bottom-10 left-10 w-64 h-64 bg-indigo-300 rounded-full blur-3xl" />
        </div>

        <div className="relative z-10 flex flex-col justify-between p-8 xl:p-10 w-full">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center">
              <GraduationCap className="w-6 h-6 text-white" />
            </div>
            <span className="text-xl font-bold text-white tracking-tight">Alumni Compass</span>
          </div>

          <div className="space-y-10">
            <div className="space-y-4">
              <h1 className="text-4xl font-extrabold text-white leading-tight tracking-tight">
                Start Your Journey
              </h1>
              <p className="text-lg text-purple-100 max-w-md leading-relaxed">
                Join a community of ambitious students and experienced mentors. Your path to success
                begins with a single step.
              </p>
            </div>

            {/* Steps Illustration */}
            <div className="space-y-4">
              {steps.map((step, i) => {
                const StepIcon = step.icon;
                return (
                  <div key={i} className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-white/15 backdrop-blur-sm rounded-xl flex items-center justify-center shrink-0">
                      <StepIcon className="w-6 h-6 text-white" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-purple-200 uppercase tracking-wider">
                          Step {i + 1}
                        </span>
                      </div>
                      <p className="text-white font-semibold">{step.label}</p>
                      <p className="text-purple-200 text-sm">{step.description}</p>
                    </div>
                    {i < steps.length - 1 && (
                      <div className="w-px h-8 bg-white/20 ml-6" />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <p className="text-sm text-purple-200">
            © 2026 Alumni Compass. Empowering the next generation.
          </p>
        </div>
      </div>

      {/* Right Panel - Form */}
      <div className="w-full xl:w-[62%] flex items-center justify-center p-4 sm:p-6 md:p-8 xl:p-12 bg-white dark:bg-gray-950">
        <div className="w-full max-w-sm sm:max-w-md md:max-w-lg lg:max-w-xl xl:max-w-2xl space-y-6 sm:space-y-8">
          {/* Mobile Logo */}
          <div className="xl:hidden flex items-center gap-3 mb-4 sm:mb-8">
            <div className="w-10 h-10 bg-purple-600 rounded-xl flex items-center justify-center">
              <GraduationCap className="w-6 h-6 text-white" />
            </div>
            <span className="text-xl font-bold text-gray-900 dark:text-white tracking-tight">
              Alumni Compass
            </span>
          </div>

          {/* Header */}
          <div className="space-y-2">
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white tracking-tight">
              Create account
            </h2>
            <p className="text-gray-500 dark:text-gray-400">
              Join our community and start connecting
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {/* Role Selector Cards */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                I want to join as
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {roles.map((role) => {
                  const RoleIcon = role.icon;
                  const isSelected = selectedRole === role.value;
                  return (
                    <button
                      key={role.value}
                      type="button"
                      onClick={() => setValue('role', role.value, { shouldValidate: true })}
                      className={`
                        relative flex flex-col items-center gap-2 sm:gap-3 p-3 sm:p-5 rounded-2xl border-2 transition-all duration-300 text-center
                        ${
                          isSelected
                            ? `border-transparent bg-gradient-to-br ${role.gradient} text-white shadow-lg scale-[1.02]`
                            : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 hover:border-gray-300 dark:hover:border-gray-600'
                        }
                      `}
                    >
                      {isSelected && (
                        <CheckCircle className="absolute top-2 right-2 w-5 h-5 text-white/80" />
                      )}
                      <div
                        className={`
                          w-10 h-10 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center
                          ${
                            isSelected
                              ? 'bg-white/20'
                              : 'bg-gray-100 dark:bg-gray-700'
                          }
                        `}
                      >
                        <RoleIcon
                          className={`w-6 h-6 ${isSelected ? 'text-white' : 'text-gray-500 dark:text-gray-400'}`}
                        />
                      </div>
                      <div>
                        <p
                          className={`font-semibold text-sm sm:text-base ${isSelected ? 'text-white' : 'text-gray-900 dark:text-white'}`}
                        >
                          {role.title}
                        </p>
                        <p
                          className={`text-xs mt-0.5 hidden sm:block ${isSelected ? 'text-white/80' : 'text-gray-500 dark:text-gray-400'}`}
                        >
                          {role.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
              {errors.role && (
                <p className="text-sm text-red-500 dark:text-red-400">{errors.role.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Input
                label="Full Name"
                placeholder="Your full name"
                leftIcon={User}
                error={errors.name?.message}
                {...register('name')}
              />
            </div>

            <div className="space-y-1.5">
              <Input
                label="Email"
                type="email"
                placeholder="you@university.edu"
                leftIcon={Mail}
                error={errors.email?.message}
                {...register('email')}
              />
            </div>

            <div className="space-y-1.5">
              <Input
                label="Password"
                type="password"
                placeholder="Min 8 characters"
                leftIcon={Lock}
                error={errors.password?.message}
                {...register('password')}
              />
            </div>

            <div className="space-y-1.5">
              <Input
                label="Confirm Password"
                type="password"
                placeholder="Repeat your password"
                leftIcon={Lock}
                error={errors.password_confirmation?.message}
                {...register('password_confirmation')}
              />
            </div>

            <Button
              type="submit"
              loading={submitting}
              className="w-full h-12 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-semibold rounded-xl shadow-lg shadow-purple-500/25 hover:shadow-purple-500/40 transition-all duration-300 border-0"
            >
              Create Account
              {!submitting && <ArrowRight className="w-4 h-4 ml-1" />}
            </Button>
          </form>

          {/* Terms */}
          <p className="text-center text-xs text-gray-400 dark:text-gray-500 leading-relaxed">
            By creating an account, you agree to our{' '}
            <Link to="/terms" className="text-blue-600 hover:text-blue-700 dark:text-blue-400">
              Terms of Service
            </Link>{' '}
            and{' '}
            <Link to="/privacy" className="text-blue-600 hover:text-blue-700 dark:text-blue-400">
              Privacy Policy
            </Link>
          </p>

          {/* Sign In Link */}
          <p className="text-center text-sm text-gray-500 dark:text-gray-400">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-semibold text-purple-600 hover:text-purple-700 dark:text-purple-400 dark:hover:text-purple-300 transition-colors"
            >
              Sign in instead
            </Link>
          </p>

          {/* Trust Badges */}
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 pt-2">
            <div className="flex items-center gap-1.5 text-gray-400 dark:text-gray-500">
              <CheckCircle className="w-4 h-4 text-green-500" />
              <span className="text-xs">Free forever</span>
            </div>
            <div className="flex items-center gap-1.5 text-gray-400 dark:text-gray-500">
              <CheckCircle className="w-4 h-4 text-green-500" />
              <span className="text-xs">No credit card</span>
            </div>
            <div className="flex items-center gap-1.5 text-gray-400 dark:text-gray-500">
              <CheckCircle className="w-4 h-4 text-green-500" />
              <span className="text-xs">Cancel anytime</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
