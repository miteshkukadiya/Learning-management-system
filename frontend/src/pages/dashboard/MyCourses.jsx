import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiBookOpen } from 'react-icons/fi';
import CourseCard from '../../components/ui/CourseCard';
import { CourseCardSkeleton } from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import { enrollmentService } from '../../services/enrollmentService';
import Pagination from '../../components/ui/Pagination';

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'in-progress', label: 'In progress' },
  { key: 'completed', label: 'Completed' },
];

export default function MyCourses() {
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('all');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);

  useEffect(() => {
    setLoading(true);
    enrollmentService
      .getMyEnrollments({ page, limit: 9, status: tab === 'all' ? undefined : tab })
      .then((data) => {
        setEnrollments(data.enrollments || data.items || []);
        setPages(data.pages || 1);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [page, tab]);

  const filtered = enrollments.filter((e) => {
    if (!e.course) return false;
    if (tab === 'in-progress') return e.progress < 100;
    if (tab === 'completed') return e.progress >= 100;
    return true;
  });

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-ink-900">My courses</h1>

      <div className="mt-5 flex gap-2 border-b border-ink-900/8">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => { setTab(t.key); setPage(1); }}
            className={`border-b-2 px-3 py-2.5 text-sm font-semibold transition-colors ${
              tab === t.key ? 'border-cobalt-500 text-cobalt-600' : 'border-transparent text-ink-900/50 hover:text-ink-900/80'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {loading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => <CourseCardSkeleton key={i} />)}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={FiBookOpen}
            title="Nothing here yet"
            description="Courses you enroll in will show up here."
            action={<Link to="/courses" className="text-sm font-semibold text-cobalt-600 hover:underline">Browse courses</Link>}
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((e) => (
              <CourseCard key={e._id} course={e.course} progress={e.progress} linkTo={`/learn/${e.course._id}`} />
            ))}
          </div>
        )}
        <Pagination page={page} pages={pages} onPageChange={setPage} className="mt-6" />
      </div>
    </div>
  );
}
