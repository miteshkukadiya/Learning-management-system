import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { FiTag, FiPlus } from 'react-icons/fi';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { Skeleton } from '../../components/ui/Skeleton';
import { adminService } from '../../services/adminService';

export default function AdminCategories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState('');

  const loadCategories = async () => {
    try {
      const data = await adminService.getCategories();
      setCategories(data);
    } catch (error) {
      toast.error(error.message || 'Could not load categories');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const onSubmit = async (e) => {
    e.preventDefault();
    const trimmed = name.trim();

    if (!trimmed) {
      setNameError('Category name is required');
      return;
    }

    setNameError('');
    setSubmitting(true);

    try {
      const created = await adminService.createCategory({ name: trimmed });
      setCategories((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
      setName('');
      toast.success('Category created successfully');
    } catch (error) {
      toast.error(error.message || 'Could not create category');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-ink-900">Categories</h1>

      <form onSubmit={onSubmit} className="mt-4 grid gap-3 rounded-xl border border-ink-900/10 bg-white p-4 sm:grid-cols-[1fr_auto]">
        <Input
          label="Add Category"
          placeholder="e.g. Cyber Security"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (nameError) setNameError('');
          }}
          error={nameError}
          maxLength={60}
        />
        <div className="sm:self-end">
          <Button type="submit" loading={submitting} className="w-full sm:w-auto">
            <FiPlus size={16} /> Add
          </Button>
        </div>
      </form>

      <div className="mt-5">
        {loading ? (
          <Skeleton className="h-40 w-full" />
        ) : categories.length === 0 ? (
          <div className="rounded-xl border border-dashed border-ink-900/20 bg-white p-8 text-center text-sm text-ink-900/60">
            No categories yet. Add your first category above.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {categories.map((c) => (
              <div key={c._id} className="flex items-center gap-2.5 rounded-xl border border-ink-900/8 bg-white px-4 py-3">
                <FiTag size={14} className="text-cobalt-500" />
                <span className="text-sm font-medium text-ink-900">{c.name}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
