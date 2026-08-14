import { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { Lock, ArrowLeft, KeyRound } from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import * as authApi from '../../api/auth';

const schema = yup.object({
  email: yup.string().email('Invalid email').required('Email is required'),
  code: yup.string().matches(/^\d{6}$/, 'Must be 6 digits').required('OTP code is required'),
  password: yup.string().min(8, 'Min 8 characters').required('Password is required'),
  password_confirmation: yup.string().oneOf([yup.ref('password')], 'Passwords must match').required('Confirm password is required'),
});

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [submitting, setSubmitting] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: yupResolver(schema),
    defaultValues: {
      email: searchParams.get('email') || '',
      code: searchParams.get('code') || '',
    },
  });

  const onSubmit = async (data) => {
    setSubmitting(true);
    try {
      await authApi.resetPassword(data);
      toast.success('Password reset successfully!');
      navigate('/login');
    } catch (err) {
      const msg = err?.response?.data?.message || err?.data?.message || 'Reset failed';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">Reset Password</h2>
      <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">Enter the OTP and your new password</p>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input label="Email" type="email" placeholder="you@example.com" error={errors.email?.message} {...register('email')} />
        <Input label="OTP Code" placeholder="000000" maxLength={6} leftIcon={KeyRound} error={errors.code?.message} {...register('code')} />
        <Input label="New Password" type="password" placeholder="Min 8 characters" leftIcon={Lock} error={errors.password?.message} {...register('password')} />
        <Input label="Confirm Password" type="password" placeholder="Repeat password" leftIcon={Lock} error={errors.password_confirmation?.message} {...register('password_confirmation')} />

        <Button type="submit" loading={submitting} className="w-full">Reset Password</Button>
      </form>

      <p className="mt-6 text-center">
        <Link to="/login" className="text-sm text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1">
          <ArrowLeft className="w-4 h-4" /> Back to sign in
        </Link>
      </p>
    </div>
  );
}
