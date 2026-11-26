import { useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { FiLock } from 'react-icons/fi';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { authService } from '../../services/authService';
import { tokenStorage } from '../../utils/tokenStorage';
import { useAuth } from '../../hooks/useAuth';

export default function Settings() {
  const { user } = useAuth();
  const [serverError, setServerError] = useState('');
  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm();
  const newPassword = watch('newPassword');

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const res = await authService.updatePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      tokenStorage.set(res.data.token, !!localStorage.getItem('learnhub_persist'));
      toast.success('Password updated');
      reset();
    } catch (err) {
      setServerError(err.message || 'Could not update password');
    }
  };

  return (
    <div className="max-w-md">
      <h1 className="font-display text-2xl font-bold text-ink-900">Settings</h1>

      <div className="mt-6 rounded-2xl border border-ink-900/8 bg-white p-5">
        <p className="text-sm font-semibold text-ink-900">Account</p>
        <div className="mt-3 space-y-1.5 text-sm text-ink-900/60">
          <p>Email: {user?.email}</p>
          <p>Role: <span className="capitalize">{user?.role}</span></p>
          {user?.role === 'instructor' && <p>Instructor status: <span className="capitalize">{user?.instructorStatus}</span></p>}
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-ink-900/8 bg-white p-5">
        <p className="text-sm font-semibold text-ink-900">Change password</p>

        {serverError && (
          <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-600">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-4">
          <Input
            label="Current password"
            type="password"
            icon={FiLock}
            error={errors.currentPassword?.message}
            {...register('currentPassword', { required: 'Required' })}
          />
          <Input
            label="New password"
            type="password"
            icon={FiLock}
            error={errors.newPassword?.message}
            {...register('newPassword', {
              required: 'Required',
              minLength: { value: 6, message: 'Must be at least 6 characters' },
            })}
          />
          <Input
            label="Confirm new password"
            type="password"
            icon={FiLock}
            error={errors.confirmPassword?.message}
            {...register('confirmPassword', {
              required: 'Required',
              validate: (v) => v === newPassword || 'Passwords do not match',
            })}
          />
          <Button type="submit" loading={isSubmitting}>Update password</Button>
        </form>
      </div>
    </div>
  );
}
