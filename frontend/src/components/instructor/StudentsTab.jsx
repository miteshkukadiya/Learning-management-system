import { useEffect, useState } from 'react';
import { FiUsers } from 'react-icons/fi';
import EmptyState from '../ui/EmptyState';
import { Skeleton } from '../ui/Skeleton';
import ProgressRing from '../ui/ProgressRing';
import { enrollmentService } from '../../services/enrollmentService';
import { initials, formatDate } from '../../utils/formatters';
import Pagination from '../ui/Pagination';

export default function StudentsTab({ course }) {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);

  useEffect(() => {
    enrollmentService
      .getCourseStudents(course._id, { page, limit: 10 })
      .then((data) => { setStudents(data.enrollments || data.items || []); setPages(data.pages || 1); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [course._id, page]);

  if (loading) return <Skeleton className="h-64 w-full" />;

  if (students.length === 0) {
    return <EmptyState icon={FiUsers} title="No students yet" description="Enrolled students will show up here with their progress." />;
  }

  return (
    <div>
      <h2 className="font-display text-lg font-bold text-ink-900">Students ({students.length})</h2>
      <div className="mt-4 overflow-x-auto rounded-2xl border border-ink-900/8 bg-white">
        <table className="w-full min-w-[520px] text-sm">
          <thead>
            <tr className="border-b border-ink-900/8 text-left text-xs text-ink-900/45">
              <th className="px-5 py-3 font-medium">Student</th>
              <th className="px-5 py-3 font-medium">Enrolled</th>
              <th className="px-5 py-3 font-medium">Progress</th>
            </tr>
          </thead>
          <tbody>
            {students.map((e) => (
              <tr key={e._id} className="border-b border-ink-900/6 last:border-0">
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    {e.student?.profileImage ? (
                      <img src={e.student.profileImage} alt="" className="h-8 w-8 rounded-full object-cover" />
                    ) : (
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-cobalt-100 text-xs font-bold text-cobalt-600">
                        {initials(e.student?.name)}
                      </span>
                    )}
                    <div>
                      <p className="font-medium text-ink-900">{e.student?.name}</p>
                      <p className="text-xs text-ink-900/45">{e.student?.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-3 text-ink-900/60">{formatDate(e.enrolledAt)}</td>
                <td className="px-5 py-3">
                  <div className="flex items-center gap-2">
                    <ProgressRing value={e.progress} size={28} stroke={3} />
                    <span className="text-ink-900/60">{e.progress}%</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination page={page} pages={pages} onPageChange={setPage} className="mt-5" />
    </div>
  );
}
