import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiHelpCircle } from 'react-icons/fi';
import EmptyState from '../../components/ui/EmptyState';
import { Skeleton } from '../../components/ui/Skeleton';
import { quizService } from '../../services/quizService';
import Pagination from '../../components/ui/Pagination';

export default function InstructorQuizzes() {
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);

  useEffect(() => {
    quizService.getMyQuizzes({ page, limit: 10 })
      .then((data) => { setQuizzes(data.quizzes || data.items || []); setPages(data.pages || 1); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [page]);

  if (loading) return <Skeleton className="h-64 w-full" />;

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-ink-900">Quizzes</h1>
      <p className="mt-1 text-sm text-ink-900/55">Quizzes across all of your courses.</p>

      <div className="mt-6">
        {quizzes.length === 0 ? (
          <EmptyState
            icon={FiHelpCircle}
            title="No quizzes yet"
            description="Open a course and add a quiz from its Quiz tab."
          />
        ) : (
          <div className="divide-y divide-ink-900/8 overflow-hidden rounded-2xl border border-ink-900/8 bg-white">
            {quizzes.map((q) => (
              <Link
                key={q._id}
                to={`/instructor/courses/${q.course?._id}/edit`}
                className="flex items-center justify-between px-5 py-3.5 hover:bg-ink-900/[0.02]"
              >
                <div>
                  <p className="text-sm font-semibold text-ink-900">{q.title}</p>
                  <p className="text-xs text-ink-900/45">{q.course?.title}</p>
                </div>
                <span className="text-xs text-ink-900/45">{q.questions.length} questions · pass at {q.passingScore}%</span>
              </Link>
            ))}
          </div>
        )}
        <Pagination page={page} pages={pages} onPageChange={setPage} className="mt-6" />
      </div>
    </div>
  );
}
