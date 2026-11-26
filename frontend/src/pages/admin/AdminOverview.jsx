import { useEffect, useState } from 'react';
import { FiUsers, FiBookOpen, FiDollarSign, FiUserCheck, FiClock, FiShield } from 'react-icons/fi';
import { Skeleton } from '../../components/ui/Skeleton';
import { initials, formatDate, formatPrice } from '../../utils/formatters';
import { adminService } from '../../services/adminService';

export default function AdminOverview() {
  const [stats, setStats] = useState(null);
  const [activity, setActivity] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([adminService.getStats(), adminService.getActivity()])
      .then(([s, a]) => {
        setStats(s);
        setActivity(a);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Skeleton className="h-96 w-full" />;
  if (!stats) return null;

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-ink-900">Admin dashboard</h1>

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat icon={FiUsers} label="Total users" value={stats.users.total} sub={`${stats.users.students} students · ${stats.users.instructors} instructors`} />
        <Stat icon={FiBookOpen} label="Courses" value={stats.courses.total} sub={`${stats.courses.published} published · ${stats.courses.pending} pending`} />
        <Stat icon={FiDollarSign} label="Revenue" value={formatPrice(stats.revenue.combinedTotal || stats.revenue.total)} sub={`${stats.revenue.transactions + (stats.subscriptions?.transactions || 0)} transactions`} />
        <Stat icon={FiUserCheck} label="Pending instructors" value={stats.users.pendingInstructors} sub="Awaiting approval" highlight={stats.users.pendingInstructors > 0} />
        <Stat icon={FiShield} label="Active subscriptions" value={stats.subscriptions?.active || 0} sub={`${stats.subscriptions?.plans || 0} plans · ${stats.subscriptions?.expired || 0} expired`} />
      </div>

      <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <ActivityList title="New users" items={activity.recentUsers.map((u) => ({
          key: u._id, primary: u.name, secondary: `${u.role} · ${formatDate(u.createdAt)}`,
        }))} />
        <ActivityList title="New enrollments" items={activity.recentEnrollments.map((e) => ({
          key: e._id, primary: e.course?.title, secondary: `${e.student?.name} · ${formatDate(e.enrolledAt)}`,
        }))} />
        <ActivityList title="Recent payments" items={activity.recentPayments.map((p) => ({
          key: p._id, primary: p.course?.title, secondary: `${p.user?.name} · ${formatPrice(p.amount)}`,
        }))} />
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label, value, sub, highlight }) {
  return (
    <div className={`rounded-2xl border p-5 ${highlight ? 'border-gold-300 bg-gold-50' : 'border-ink-900/8 bg-white'}`}>
      <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${highlight ? 'bg-gold-100 text-gold-600' : 'bg-cobalt-50 text-cobalt-500'}`}>
        <Icon size={17} />
      </span>
      <p className="mt-3 font-display text-2xl font-bold text-ink-900">{value}</p>
      <p className="text-xs text-ink-900/50">{label}</p>
      {sub && <p className="mt-0.5 text-[11px] text-ink-900/40">{sub}</p>}
    </div>
  );
}

function ActivityList({ title, items }) {
  return (
    <div className="rounded-2xl border border-ink-900/8 bg-white p-5">
      <h3 className="flex items-center gap-1.5 text-sm font-semibold text-ink-900"><FiClock size={14} /> {title}</h3>
      <div className="mt-3 space-y-3">
        {items.length === 0 ? (
          <p className="text-xs text-ink-900/40">Nothing yet.</p>
        ) : (
          items.map((item) => (
            <div key={item.key} className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink-900/5 text-[10px] font-bold text-ink-900/60">
                {initials(item.primary || '?')}
              </span>
              <div className="min-w-0">
                <p className="line-clamp-1 text-xs font-semibold text-ink-900">{item.primary}</p>
                <p className="text-[11px] text-ink-900/45">{item.secondary}</p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
