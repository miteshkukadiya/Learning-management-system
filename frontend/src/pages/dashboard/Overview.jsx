import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiBookOpen, FiAward, FiTrendingUp, FiArrowRight } from 'react-icons/fi';
import CourseCard from '../../components/ui/CourseCard';
import { CourseCardSkeleton } from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import { enrollmentService } from '../../services/enrollmentService';
import { certificateService } from '../../services/certificateService';
import { useAuth } from '../../hooks/useAuth';

export default function Overview() {
  const { user } = useAuth();
  const [enrollments, setEnrollments] = useState([]);
  const [certCount, setCertCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      enrollmentService.getMyEnrollments().catch(() => []),
      certificateService.getMyCertificates().catch(() => []),
    ]).then(([enr, certs]) => {
      setEnrollments(enr);
      setCertCount(certs.length);
      setLoading(false);
    });
  }, []);

  const inProgress = enrollments.filter((e) => e.course && e.progress < 100).slice(0, 4);
  const avgProgress = enrollments.length
    ? Math.round(enrollments.reduce((sum, e) => sum + e.progress, 0) / enrollments.length)
    : 0;

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-ink-900">Welcome back, {user?.name?.split(' ')[0]}</h1>
      <p className="mt-1 text-sm text-ink-900/55">Here's where you left off.</p>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-ink-900/8 bg-white p-5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-cobalt-50 text-cobalt-500"><FiBookOpen size={17} /></span>
          <p className="mt-3 font-display text-2xl font-bold text-ink-900">{enrollments.length}</p>
          <p className="text-xs text-ink-900/50">Enrolled courses</p>
        </div>
        <div className="rounded-2xl border border-ink-900/8 bg-white p-5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gold-50 text-gold-500"><FiAward size={17} /></span>
          <p className="mt-3 font-display text-2xl font-bold text-ink-900">{certCount}</p>
          <p className="text-xs text-ink-900/50">Certificates earned</p>
        </div>
        <div className="rounded-2xl border border-ink-900/8 bg-white p-5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-500"><FiTrendingUp size={17} /></span>
          <p className="mt-3 font-display text-2xl font-bold text-ink-900">{avgProgress}%</p>
          <p className="text-xs text-ink-900/50">Average progress</p>
        </div>
      </div>

      <div className="mt-10 flex items-center justify-between">
        <h2 className="font-display text-lg font-bold text-ink-900">Continue learning</h2>
        <Link to="/dashboard/my-courses" className="flex items-center gap-1 text-sm font-semibold text-cobalt-600 hover:underline">
          View all <FiArrowRight size={13} />
        </Link>
      </div>

      <div className="mt-4">
        {loading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => <CourseCardSkeleton key={i} />)}
          </div>
        ) : inProgress.length === 0 ? (
          <EmptyState
            icon={FiBookOpen}
            title="No courses in progress"
            description="Enroll in a course to see it here."
            action={<Link to="/courses" className="text-sm font-semibold text-cobalt-600 hover:underline">Browse courses</Link>}
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {inProgress.map((e) => (
              <CourseCard key={e._id} course={e.course} progress={e.progress} linkTo={`/learn/${e.course._id}`} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
