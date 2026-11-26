import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { FiMail, FiCheckCircle } from 'react-icons/fi';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { authService } from '../../services/authService';

export default function ForgotPassword() {
  const [sent, setSent] = useState(false);
  const [serverError, setServerError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm();

  const onSubmit = async ({ email }) => {
    setServerError('');
    try {
      await authService.forgotPassword(email);
      setSent(true);
    } catch (err) {
      setServerError(err.message || 'Something went wrong');
    }
  };

  if (sent) {
    return (
      <div className="text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-cobalt-50 text-cobalt-500">
          <FiCheckCircle size={28} />
        </div>
        <h1 className="mt-4 font-display text-2xl font-bold text-ink-900">Check your inbox</h1>
        <p className="mt-2 text-sm text-ink-900/55">
          If an account exists for that email, we've sent a link to reset your password. It expires in 30 minutes.
        </p>
        <Link to="/login" className="mt-6 inline-block text-sm font-semibold text-cobalt-600 hover:underline">
          Back to log in
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-ink-900">Reset your password</h1>
      <p className="mt-1.5 text-sm text-ink-900/55">Enter your email and we'll send you a reset link.</p>

      {serverError && (
        <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
        <Input
          label="Email address"
          type="email"
          icon={FiMail}
          placeholder="you@example.com"
          error={errors.email?.message}
          {...register('email', { required: 'Email is required' })}
        />
        <Button type="submit" className="w-full" loading={isSubmitting}>
          Send reset link
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-900/60">
        <Link to="/login" className="font-semibold text-cobalt-600 hover:underline">
          Back to log in
        </Link>
      </p>
    </div>
  );
}
