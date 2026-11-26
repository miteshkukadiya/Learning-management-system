import { useEffect, useState } from 'react';
import { FiUsers, FiStar, FiBookOpen, FiClock } from 'react-icons/fi';
import { Skeleton } from '../ui/Skeleton';
import Rating from '../ui/Rating';
import { courseService } from '../../services/courseService';
import { formatDate } from '../../utils/formatters';

export default function AnalyticsTab({ course }) {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    courseService
      .getAnalytics(course._id)
      .then(setAnalytics)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [course._id]);

  if (loading) return <Skeleton className="h-64 w-full" />;
  if (!analytics) return null;

  return (
    <div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat icon={FiUsers} label="Enrollments" value={analytics.totalEnrollments} />
        <Stat icon={FiStar} label="Avg. rating" value={analytics.averageRating?.toFixed(1) || '0.0'} />
        <Stat icon={FiBookOpen} label="Lessons" value={analytics.totalLessons} />
        <Stat icon={FiClock} label="Total duration" value={analytics.totalDuration} />
      </div>

      <h2 className="mt-8 font-display text-lg font-bold text-ink-900">Reviews ({analytics.reviews.length})</h2>
      <div className="mt-4 space-y-3">
        {analytics.reviews.length === 0 ? (
          <p className="text-sm text-ink-900/50">No reviews yet.</p>
        ) : (
          analytics.reviews.map((r) => (
            <div key={r._id} className="rounded-xl border border-ink-900/8 bg-white p-4">
              <div className="flex items-center justify-between">
                <Rating value={r.rating} showValue={false} size={13} />
                <span className="text-xs text-ink-900/40">{formatDate(r.createdAt)}</span>
              </div>
              {r.comment && <p className="mt-2 text-sm text-ink-900/65">{r.comment}</p>}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label, value }) {
  return (
    <div className="rounded-2xl border border-ink-900/8 bg-white p-5">
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-cobalt-50 text-cobalt-500"><Icon size={17} /></span>
      <p className="mt-3 font-display text-xl font-bold text-ink-900">{value}</p>
      <p className="text-xs text-ink-900/50">{label}</p>
    </div>
  );
}
