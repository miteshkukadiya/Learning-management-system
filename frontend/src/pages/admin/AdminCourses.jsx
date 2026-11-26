import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { FiSearch, FiCheck, FiX, FiChevronLeft, FiChevronRight, FiBookOpen } from 'react-icons/fi';
import Badge from '../../components/ui/Badge';
import EmptyState from '../../components/ui/EmptyState';
import { Skeleton } from '../../components/ui/Skeleton';
import { adminService } from '../../services/adminService';
import { useDebounce } from '../../hooks/useDebounce';
import { formatPrice } from '../../utils/formatters';

const STATUS_TABS = [
  { key: '', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
];
const STATUS_VARIANT = { pending: 'gold', approved: 'success', rejected: 'danger' };

export default function AdminCourses() {
  const [status, setStatus] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const search = useDebounce(searchInput, 400);
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ items: [], total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    adminService
      .getAllCourses({ status: status || undefined, search: search || undefined, page, limit: 10 })
      .then(setResult)
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(load, [status, search, page]);

  const setCourseStatus = async (course, newStatus) => {
    try {
      const updated = await adminService.updateCourseStatus(course._id, newStatus);
      setResult((r) => ({ ...r, items: r.items.map((c) => (c._id === course._id ? updated : c)) }));
      toast.success(`Course ${newStatus}`);
    } catch (err) {
      toast.error(err.message || 'Could not update course');
    }
  };

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-ink-900">Courses</h1>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1.5 overflow-x-auto">
          {STATUS_TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => { setStatus(t.key); setPage(1); }}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${
                status === t.key ? 'bg-cobalt-500 text-white' : 'bg-ink-900/5 text-ink-900/60 hover:bg-ink-900/10'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="relative">
          <FiSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-900/35" size={15} />
          <input
            value={searchInput}
            onChange={(e) => { setSearchInput(e.target.value); setPage(1); }}
            placeholder="Search courses..."
            className="rounded-xl border border-ink-900/12 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-cobalt-500"
          />
        </div>
      </div>

      <div className="mt-5">
        {loading ? (
          <Skeleton className="h-64 w-full" />
        ) : result.items.length === 0 ? (
          <EmptyState icon={FiBookOpen} title="No courses found" description="Try a different search or filter." />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-ink-900/8 bg-white">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-ink-900/8 text-left text-xs text-ink-900/45">
                  <th className="px-5 py-3 font-medium">Course</th>
                  <th className="px-5 py-3 font-medium">Instructor</th>
                  <th className="px-5 py-3 font-medium">Price</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {result.items.map((course) => (
                  <tr key={course._id} className="border-b border-ink-900/6 last:border-0">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <img src={course.thumbnail} alt="" className="h-10 w-14 shrink-0 rounded-lg object-cover" />
                        <span className="line-clamp-1 font-medium text-ink-900">{course.title}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-ink-900/60">{course.instructor?.name}</td>
                    <td className="px-5 py-3 text-ink-900/60">{formatPrice(course.price)}</td>
                    <td className="px-5 py-3"><Badge variant={STATUS_VARIANT[course.status]}>{course.status}</Badge></td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        {course.status !== 'approved' && (
                          <button onClick={() => setCourseStatus(course, 'approved')} title="Approve" aria-label="Approve course" className="flex h-8 w-8 items-center justify-center rounded-lg text-emerald-500 hover:bg-emerald-50">
                            <FiCheck size={15} />
                          </button>
                        )}
                        {course.status !== 'rejected' && (
                          <button onClick={() => setCourseStatus(course, 'rejected')} title="Reject" aria-label="Reject course" className="flex h-8 w-8 items-center justify-center rounded-lg text-red-500 hover:bg-red-50">
                            <FiX size={15} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {result.pages > 1 && (
          <div className="mt-6 flex items-center justify-center gap-2">
            <button onClick={() => setPage((p) => Math.max(1, p - 1))}
              aria-label="Previous page" disabled={page <= 1} className="flex h-9 w-9 items-center justify-center rounded-lg border border-ink-900/12 text-ink-900/60 disabled:opacity-30">
              <FiChevronLeft size={16} />
            </button>
            <span className="text-sm text-ink-900/60">Page {page} of {result.pages}</span>
            <button onClick={() => setPage((p) => Math.min(result.pages, p + 1))}
              aria-label="Next page" disabled={page >= result.pages} className="flex h-9 w-9 items-center justify-center rounded-lg border border-ink-900/12 text-ink-900/60 disabled:opacity-30">
              <FiChevronRight size={16} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
