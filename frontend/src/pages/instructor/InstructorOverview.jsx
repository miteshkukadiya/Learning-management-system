import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiBookOpen, FiUsers, FiStar, FiDollarSign, FiPlus } from 'react-icons/fi';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Skeleton';
import { courseService } from '../../services/courseService';
import { subscriptionService } from '../../services/subscriptionService';
import { formatPrice } from '../../utils/formatters';
import { useAuth } from '../../hooks/useAuth';

export default function InstructorOverview() {
  const { user } = useAuth();
  const [courses, setCourses] = useState([]);
  const [subscription, setSubscription] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      courseService.getInstructorCourses().catch(() => []),
      subscriptionService.getCurrentSubscription().catch(() => null),
    ])
      .then(([courseItems, currentSubscription]) => {
        setCourses(courseItems);
        setSubscription(currentSubscription);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const totalStudents = courses.reduce((sum, c) => sum + (c.enrollmentCount || 0), 0);
  const estimatedRevenue = courses.reduce((sum, c) => sum + c.price * (c.enrollmentCount || 0), 0);
  const avgRating = courses.length
    ? (courses.reduce((sum, c) => sum + (c.averageRating || 0), 0) / courses.length).toFixed(1)
    : '0.0';

  return (
    <div>
      <div className={`mb-6 rounded-3xl border px-5 py-4 ${subscription?.status === 'active' ? 'border-emerald-200 bg-emerald-50' : subscription?.status === 'expired' ? 'border-amber-200 bg-amber-50' : 'border-cobalt-200 bg-cobalt-50'}`}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={subscription?.status === 'active' ? 'success' : subscription?.status === 'expired' ? 'danger' : 'gold'}>
                {subscription?.status === 'active' ? 'Active' : subscription?.status === 'expired' ? 'Expired' : 'Inactive'}
              </Badge>
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-900/45">Subscription</span>
            </div>
            <p className="mt-2 text-sm text-ink-900/70">
              {subscription?.status === 'active'
                ? `Your ${subscription.plan?.name} plan is active. ${subscription.daysRemaining} days remaining.`
                : subscription?.status === 'expired'
                  ? 'Subscription expired. Renew now to publish courses again.'
                  : 'Your subscription is inactive. Purchase a subscription to publish courses.'}
            </p>
          </div>
          <Link to="/instructor/subscription">
            <Button variant={subscription?.status === 'active' ? 'outline' : 'primary'}>
              {subscription?.status === 'active' ? 'Manage subscription' : 'Buy subscription'}
            </Button>
          </Link>
        </div>
      </div>

      {user?.instructorStatus !== 'approved' && (
        <div className="mb-6 rounded-xl border border-gold-200 bg-gold-50 px-4 py-3 text-sm text-gold-700">
          Your instructor account is <strong>{user?.instructorStatus}</strong>. Course creation is available, but publishing still depends on subscription and admin approval flow.
        </div>
      )}

      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink-900">Instructor dashboard</h1>
          <p className="mt-1 text-sm text-ink-900/55">Welcome back, {user?.name?.split(' ')[0]}.</p>
        </div>
        <Link to="/instructor/courses/new">
          <Button><FiPlus size={15} /> New course</Button>
        </Link>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={FiBookOpen} label="Courses" value={courses.length} color="cobalt" />
        <StatCard icon={FiUsers} label="Total students" value={totalStudents} color="emerald" />
        <StatCard icon={FiStar} label="Avg. rating" value={avgRating} color="gold" />
        <StatCard icon={FiDollarSign} label="Est. revenue" value={formatPrice(estimatedRevenue)} color="cobalt" small />
      </div>

      <div className="mt-10 flex items-center justify-between">
        <h2 className="font-display text-lg font-bold text-ink-900">Your courses</h2>
        <Link to="/instructor/courses" className="text-sm font-semibold text-cobalt-600 hover:underline">View all</Link>
      </div>

      <div className="mt-4 divide-y divide-ink-900/8 overflow-hidden rounded-2xl border border-ink-900/8 bg-white">
        {loading ? (
          <div className="p-5"><Skeleton className="h-24 w-full" /></div>
        ) : courses.length === 0 ? (
          <div className="p-8 text-center text-sm text-ink-900/50">
            You haven't created a course yet.{' '}
            <Link to="/instructor/courses/new" className="font-semibold text-cobalt-600 hover:underline">Create your first course</Link>
          </div>
        ) : (
          courses.slice(0, 5).map((course) => (
            <Link key={course._id} to={`/instructor/courses/${course._id}/edit`} className="flex items-center gap-4 px-5 py-3.5 hover:bg-ink-900/[0.02]">
              <img src={course.thumbnail} alt="" className="h-12 w-16 shrink-0 rounded-lg object-cover" />
              <div className="min-w-0 flex-1">
                <p className="line-clamp-1 text-sm font-semibold text-ink-900">{course.title}</p>
                <p className="text-xs text-ink-900/45">{course.enrollmentCount} students · {course.lessons?.length || 0} lessons</p>
              </div>
              <Badge variant={course.isPublished ? 'success' : 'neutral'}>{course.isPublished ? 'Published' : 'Draft'}</Badge>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color, small }) {
  const colors = {
    cobalt: 'bg-cobalt-50 text-cobalt-500',
    emerald: 'bg-emerald-50 text-emerald-500',
    gold: 'bg-gold-50 text-gold-500',
  };
  return (
    <div className="rounded-2xl border border-ink-900/8 bg-white p-5">
      <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${colors[color]}`}><Icon size={17} /></span>
      <p className={`mt-3 font-display font-bold text-ink-900 ${small ? 'text-lg' : 'text-2xl'}`}>{value}</p>
      <p className="text-xs text-ink-900/50">{label}</p>
    </div>
  );
}
