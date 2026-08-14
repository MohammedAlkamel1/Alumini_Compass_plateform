import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { ShieldCheck, ArrowLeft, Mail, CheckCircle, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import * as authApi from '../../api/auth';
import { useAuth } from '../../contexts/AuthContext';

const schema = yup.object({
  code: yup
    .string()
    .required('OTP code is required')
    .matches(/^\d{6}$/, 'Must be exactly 6 digits'),
});

export default function VerifyOtpPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [submitting, setSubmitting] = useState(false);
  const [purpose, setPurpose] = useState('register');
  const [email, setEmail] = useState('');
  const [registered, setRegistered] = useState(false);
  const [verified, setVerified] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const cooldownRef = useRef(null);

  useEffect(() => {
    if (searchParams.get('purpose')) {
      setPurpose(searchParams.get('purpose'));
    }
    if (searchParams.get('email')) {
      setEmail(searchParams.get('email'));
    }
    if (searchParams.get('registered')) {
      setRegistered(true);
    }
  }, [searchParams]);

  useEffect(() => {
    if (resendCooldown > 0) {
      cooldownRef.current = setTimeout(() => {
        setResendCooldown((prev) => prev - 1);
      }, 1000);
    }
    return () => clearTimeout(cooldownRef.current);
  }, [resendCooldown]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: yupResolver(schema) });

  const onSubmit = async (data) => {
    setSubmitting(true);
    try {
      const payload = { purpose, code: data.code };
      if (!user) {
        if (purpose === 'password_reset' && email) {
          navigate(`/reset-password?email=${encodeURIComponent(email)}&code=${data.code}`);
          return;
        }
      }
      await authApi.verifyOtp(payload);
      toast.success('Email verified successfully!');
      setVerified(true);
    } catch (err) {
      const msg = err?.response?.data?.message || err?.data?.message || 'Verification failed';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = useCallback(async () => {
    if (resendCooldown > 0) return;
    try {
      await authApi.resendOtp({ email, purpose });
      toast.success('A new verification code has been sent.');
      setResendCooldown(60);
    } catch (err) {
      const msg = err?.response?.data?.message || err?.data?.message || 'Failed to resend code';
      toast.error(msg);
    }
  }, [email, purpose, resendCooldown]);

  if (verified) {
    return (
      <div className="text-center">
        <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
          <CheckCircle className="w-8 h-8 text-green-600 dark:text-green-400" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">Email Verified!</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
          Your account has been verified. You can now sign in.
        </p>
        <Link
          to="/login"
          className="inline-flex items-center gap-2 px-6 py-3 bg-purple-600 text-white font-semibold rounded-xl hover:bg-purple-700 transition-colors"
        >
          Sign In
        </Link>
      </div>
    );
  }

  if (registered && !verified) {
    return (
      <div className="text-center">
        <div className="w-16 h-16 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
          <Mail className="w-8 h-8 text-purple-600 dark:text-purple-400" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">Check your email</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">
          We&apos;ve sent a 6-digit verification code to
        </p>
        {email && (
          <p className="text-sm font-semibold text-gray-900 dark:text-white mb-6">{email}</p>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input
            label="Verification Code"
            placeholder="000000"
            leftIcon={ShieldCheck}
            maxLength={6}
            error={errors.code?.message}
            {...register('code')}
          />

          <Button type="submit" loading={submitting} className="w-full">
            Verify Code
          </Button>
        </form>

        <div className="mt-6 space-y-3">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Didn&apos;t receive the code?
          </p>
          <button
            type="button"
            onClick={handleResend}
            disabled={resendCooldown > 0}
            className={`inline-flex items-center gap-2 text-sm font-medium transition-colors ${
              resendCooldown > 0
                ? 'text-gray-400 dark:text-gray-500 cursor-not-allowed'
                : 'text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300'
            }`}
          >
            <RefreshCw className={`w-4 h-4 ${resendCooldown > 0 ? '' : ''}`} />
            {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend OTP'}
          </button>
        </div>

        <p className="mt-6 text-center">
          <Link to="/login" className="text-sm text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1">
            <ArrowLeft className="w-4 h-4" /> Back to sign in
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">Verify OTP</h2>
      <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
        Enter the 6-digit code sent to your email
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          label="Verification Code"
          placeholder="000000"
          leftIcon={ShieldCheck}
          maxLength={6}
          error={errors.code?.message}
          {...register('code')}
        />

        <Button type="submit" loading={submitting} className="w-full">
          Verify Code
        </Button>
      </form>

      <p className="mt-6 text-center">
        <Link to="/login" className="text-sm text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1">
          <ArrowLeft className="w-4 h-4" /> Back to sign in
        </Link>
      </p>
    </div>
  );
}
