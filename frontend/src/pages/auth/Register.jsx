import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiUser, FiMail, FiLock } from 'react-icons/fi';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { useAuth } from '../../hooks/useAuth';

export default function Register() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState('student');
  const [serverError, setServerError] = useState('');
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm();

  const password = watch('password');

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const user = await registerUser({ ...values, role });
      toast.success(`Welcome to LearnHub, ${user.name.split(' ')[0]}!`);
      navigate('/', { replace: true });
    } catch (err) {
      setServerError(err.message || 'Could not create your account');
    }
  };

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-ink-900">Create your account</h1>
      <p className="mt-1.5 text-sm text-ink-900/55">Start learning — or start teaching — in under a minute.</p>

      <div className="mt-5 grid grid-cols-2 gap-2 rounded-xl bg-ink-900/5 p-1">
        {[
          { value: 'student', label: 'I want to learn' },
          { value: 'instructor', label: 'I want to teach' },
        ].map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => setRole(opt.value)}
            className={`rounded-lg py-2 text-sm font-semibold transition-colors ${
              role === opt.value ? 'bg-white text-cobalt-600 shadow-card' : 'text-ink-900/55'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
      {role === 'instructor' && (
        <p className="mt-2 text-xs text-ink-900/50">
          Instructor accounts are reviewed before you can publish courses.
        </p>
      )}

      {serverError && (
        <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4">
        <Input
          label="Full name"
          icon={FiUser}
          placeholder="Jordan Lee"
          error={errors.name?.message}
          {...register('name', { required: 'Name is required' })}
        />
        <Input
          label="Email address"
          type="email"
          icon={FiMail}
          placeholder="you@example.com"
          error={errors.email?.message}
          {...register('email', {
            required: 'Email is required',
            pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email' },
          })}
        />
        <Input
          label="Password"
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
          label="Confirm password"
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
          Create account
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-900/60">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-cobalt-600 hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}
