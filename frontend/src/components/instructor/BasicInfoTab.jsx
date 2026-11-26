import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { FiUpload, FiImage, FiCheck, FiInfo } from 'react-icons/fi';
import Input from '../ui/Input';
import Button from '../ui/Button';
import { courseService } from '../../services/courseService';
import { CATEGORIES_FALLBACK, LEVELS } from '../../constants';

// The backend requires a `thumbnail` URL at course-creation time (before any
// file can be uploaded, since /courses POST has no upload middleware). We
// create the course with this neutral placeholder, then immediately replace
// it with the instructor's real image via the dedicated upload endpoint.
const PLACEHOLDER_THUMBNAIL = 'https://placehold.co/800x450/3B4FE0/FFFFFF?text=LearnHub+Course';

export default function BasicInfoTab({ course, onCreated, onUpdated }) {
  const [categories, setCategories] = useState(CATEGORIES_FALLBACK);
  const [thumbnailFile, setThumbnailFile] = useState(null);
  const [thumbnailPreview, setThumbnailPreview] = useState(course?.thumbnail || '');
  const [uploading, setUploading] = useState(false);
  const [titlePreview, setTitlePreview] = useState(course?.title || '');
  const [descriptionPreview, setDescriptionPreview] = useState(course?.description || '');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      title: course?.title || '',
      description: course?.description || '',
      category: course?.category || '',
      level: course?.level || 'beginner',
      price: course?.price ?? 0,
    },
  });

  useEffect(() => {
    courseService.getCategories().then(setCategories).catch(() => {});
  }, []);

  const onFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setThumbnailFile(file);
    setThumbnailPreview(URL.createObjectURL(file));
  };

  const onSubmit = async (values) => {
    const payload = { ...values, price: Number(values.price) };
    try {
      if (!course) {
        const created = await courseService.createCourse({ ...payload, thumbnail: PLACEHOLDER_THUMBNAIL });
        if (thumbnailFile) {
          try {
            const withThumb = await courseService.uploadThumbnail(created._id, thumbnailFile);
            onCreated(withThumb);
            return;
          } catch (err) {
            toast.error('Course created, but the thumbnail upload failed — you can retry it here.');
          }
        }
        onCreated(created);
      } else {
        let updated = await courseService.updateCourse(course._id, payload);
        if (thumbnailFile) {
          setUploading(true);
          updated = await courseService.uploadThumbnail(course._id, thumbnailFile);
          setUploading(false);
        }
        onUpdated(updated);
        toast.success('Course updated');
      }
    } catch (err) {
      toast.error(err.message || 'Could not save this course');
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
      <section className="rounded-3xl border border-ink-900/8 bg-white p-5 shadow-card sm:p-6">
        <div className="border-b border-ink-900/8 pb-4">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-cobalt-600">Course details</p>
          <h2 className="mt-1 font-display text-xl font-bold text-ink-900">Basic information</h2>
          <p className="mt-1 text-sm text-ink-900/50">Give students a clear preview of what they will learn.</p>
        </div>

        <div className="mt-5 space-y-5">
      <div>
        <span className="mb-2 block text-sm font-medium text-ink-900">Course thumbnail</span>
        <label className="group flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-ink-900/20 bg-ink-900/[0.015] p-5 text-center transition hover:border-cobalt-400 hover:bg-cobalt-50/40 sm:min-h-36">
          {thumbnailPreview ? (
            <img src={thumbnailPreview} alt="Course thumbnail" className="h-28 w-full max-w-xs rounded-xl object-cover shadow-sm" />
          ) : (
            <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-cobalt-50 text-cobalt-500"><FiImage size={26} /></span>
          )}
          <span className="flex items-center gap-2 text-sm font-semibold text-cobalt-600">
            <FiUpload size={15} /> {thumbnailPreview ? 'Change cover image' : 'Upload cover image'}
          </span>
          <input type="file" accept="image/*" onChange={onFileChange} className="hidden" />
        </label>
      </div>

      <Input
        label="Course title"
        placeholder="e.g. Complete React Developer Course"
        error={errors.title?.message}
        {...register('title', { required: 'Title is required', maxLength: { value: 200, message: 'Max 200 characters' }, onChange: (event) => setTitlePreview(event.target.value) })}
      />

      <label className="block">
        <span className="mb-1.5 block text-sm font-medium text-ink-900">Description</span>
        <textarea
          rows={5}
          className="w-full rounded-xl border border-ink-900/15 bg-white px-4 py-2.5 text-sm outline-none focus:border-cobalt-500"
          placeholder="What will students learn in this course?"
          {...register('description', { required: 'Description is required', onChange: (event) => setDescriptionPreview(event.target.value) })}
        />
        {errors.description && <span className="mt-1 block text-xs font-medium text-red-500">{errors.description.message}</span>}
      </label>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-ink-900">Category</span>
          <select
            className="w-full rounded-xl border border-ink-900/15 bg-white px-4 py-2.5 text-sm outline-none focus:border-cobalt-500"
            {...register('category', { required: 'Required' })}
          >
            <option value="">Select category</option>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-ink-900">Level</span>
          <select
            className="w-full rounded-xl border border-ink-900/15 bg-white px-4 py-2.5 text-sm outline-none focus:border-cobalt-500"
            {...register('level')}
          >
            {LEVELS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
          </select>
        </label>
      </div>

      <Input
        label="Price (INR — 0 for a free course)"
        type="number"
        min={0}
        step={1}
        error={errors.price?.message}
        {...register('price', { required: 'Required', min: { value: 0, message: 'Cannot be negative' } })}
      />

          <div className="flex flex-col-reverse gap-2 border-t border-ink-900/8 pt-5 sm:flex-row sm:justify-end">
            <Button type="submit" size="lg" loading={isSubmitting || uploading}>
              {course ? 'Save changes' : 'Create course'}
            </Button>
          </div>
        </div>
      </section>

      <aside className="space-y-5">
        <div className="overflow-hidden rounded-3xl border border-ink-900/8 bg-white shadow-card">
          <div className="border-b border-ink-900/8 px-5 py-4">
            <p className="text-sm font-bold text-ink-900">Course preview</p>
          </div>
          <div className="p-5">
            <div className="aspect-video overflow-hidden rounded-2xl border border-ink-900/8 bg-ink-900/5">
              {thumbnailPreview ? (
                <img src={thumbnailPreview} alt="Course thumbnail preview" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center text-ink-900/25"><FiImage size={28} /></div>
              )}
            </div>
            <p className="mt-4 line-clamp-2 font-display text-lg font-bold text-ink-900">
              {titlePreview || 'Untitled course'}
            </p>
            <p className="mt-2 line-clamp-3 text-sm leading-6 text-ink-900/50">
              {descriptionPreview || 'Your course description will appear here.'}
            </p>
          </div>
        </div>

        <div className="rounded-3xl border border-cobalt-100 bg-cobalt-50/70 p-5">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cobalt-500 text-white"><FiInfo size={16} /></span>
            <div>
              <p className="text-sm font-bold text-ink-900">Before publishing</p>
              <ul className="mt-3 space-y-2 text-xs leading-5 text-ink-900/55">
                <li className="flex items-start gap-2"><FiCheck size={13} className="mt-1 text-cobalt-600" /> Add a clear title and description.</li>
                <li className="flex items-start gap-2"><FiCheck size={13} className="mt-1 text-cobalt-600" /> Upload a useful cover image.</li>
                <li className="flex items-start gap-2"><FiCheck size={13} className="mt-1 text-cobalt-600" /> Choose the correct category and level.</li>
              </ul>
            </div>
          </div>
        </div>
      </aside>
    </form>
  );
}
