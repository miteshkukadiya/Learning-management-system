import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiLock } from 'react-icons/fi';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { authService } from '../../services/authService';
import { tokenStorage } from '../../utils/tokenStorage';

export default function ResetPassword() {
  const { resettoken } = useParams();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm();
  const password = watch('password');

  const onSubmit = async ({ password }) => {
    setServerError('');
    try {
      const res = await authService.resetPassword(resettoken, password);
      tokenStorage.set(res.data.token, true);
      toast.success('Password reset. You are now logged in.');
      navigate('/', { replace: true });
    } catch (err) {
      setServerError(err.message || 'This reset link is invalid or expired');
    }
  };

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-ink-900">Set a new password</h1>
      <p className="mt-1.5 text-sm text-ink-900/55">Choose a strong password you haven't used before.</p>

      {serverError && (
        <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
          {serverError}{' '}
          <Link to="/forgot-password" className="font-semibold underline">
            Request a new link
          </Link>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
        <Input
          label="New password"
          type="password"
          icon={FiLock}
          placeholder="At least 6 characters"
          error={errors.password?.message}
          {...register('password', {
            required: 'Password is required',
            minLength: { value: 6, message: 'Must be at least 6 characters' },
          })}
        />
        <Input
          label="Confirm new password"
          type="password"
          icon={FiLock}
          placeholder="Re-enter your password"
          error={errors.confirmPassword?.message}
          {...register('confirmPassword', {
            required: 'Please confirm your password',
            validate: (v) => v === password || 'Passwords do not match',
          })}
        />
        <Button type="submit" className="w-full" loading={isSubmitting}>
          Reset password
        </Button>
      </form>
    </div>
  );
}
