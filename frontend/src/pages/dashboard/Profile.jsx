import { useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { FiUser, FiCamera } from 'react-icons/fi';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { authService } from '../../services/authService';
import { useAuth } from '../../hooks/useAuth';
import { initials } from '../../utils/formatters';

export default function Profile() {
  const { user, setUser } = useAuth();
  const [uploading, setUploading] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { name: user?.name, bio: user?.bio || '' } });

  const onSubmit = async (values) => {
    try {
      const res = await authService.updateProfile(values);
      setUser(res.data);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.message || 'Could not update profile');
    }
  };

  const onUploadImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await authService.updateProfileImage(file);
      setUser(res.data);
      toast.success('Profile photo updated');
    } catch (err) {
      toast.error(err.message || 'Could not upload image');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="max-w-2xl">
      <h1 className="font-display text-2xl font-bold text-ink-900">Profile settings</h1>

      <div className="mt-8 flex items-center gap-5">
        <div className="relative">
          {user?.profileImage ? (
            <img src={user.profileImage} alt={user.name} className="h-20 w-20 rounded-full object-cover" />
          ) : (
            <span className="flex h-20 w-20 items-center justify-center rounded-full bg-cobalt-100 text-xl font-bold text-cobalt-600">
              {initials(user?.name)}
            </span>
          )}
          <label className="absolute -bottom-1 -right-1 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-cobalt-500 text-white shadow-card hover:bg-cobalt-600">
            <FiCamera size={14} />
            <input type="file" accept="image/*" className="hidden" onChange={onUploadImage} disabled={uploading} />
          </label>
        </div>
        <div>
          <p className="font-semibold text-ink-900">{user?.name}</p>
          <p className="text-sm text-ink-900/50">{user?.email}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-4">
        <Input label="Full name" icon={FiUser} error={errors.name?.message} {...register('name', { required: 'Name is required' })} />
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-ink-900">Bio</span>
          <textarea
            rows={4}
            maxLength={500}
            className="w-full rounded-xl border border-ink-900/15 bg-white px-4 py-2.5 text-sm outline-none focus:border-cobalt-500"
            placeholder="Tell learners a bit about yourself..."
            {...register('bio')}
          />
        </label>
        <Button type="submit" loading={isSubmitting}>Save changes</Button>
      </form>
    </div>
  );
}
