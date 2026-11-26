import { useEffect, useState } from 'react';
import { adminService } from '../../services/adminService';
import { Skeleton } from '../../components/ui/Skeleton';
import { formatPrice, formatDate } from '../../utils/formatters';

const PERIODS = [
  { key: '7days', label: '7 days' },
  { key: '30days', label: '30 days' },
  { key: '90days', label: '90 days' },
  { key: 'all', label: 'All time' },
];

export default function AdminRevenue() {
  const [period, setPeriod] = useState('30days');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    adminService.getRevenue(period).then(setData).catch(() => {}).finally(() => setLoading(false));
  }, [period]);

  const byCourse = data ? Object.entries(data.revenueByCourse).sort((a, b) => b[1] - a[1]) : [];
  const maxCourseRevenue = byCourse[0]?.[1] || 1;

  const byDate = data ? Object.entries(data.revenueByDate).sort(([a], [b]) => a.localeCompare(b)) : [];
  const maxDateRevenue = Math.max(1, ...byDate.map(([, v]) => v));

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold text-ink-900">Revenue reports</h1>
        <div className="flex gap-1.5">
          {PERIODS.map((p) => (
            <button
              key={p.key}
              onClick={() => setPeriod(p.key)}
              className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${
                period === p.key ? 'bg-cobalt-500 text-white' : 'bg-ink-900/5 text-ink-900/60 hover:bg-ink-900/10'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {loading || !data ? (
        <Skeleton className="mt-6 h-96 w-full" />
      ) : (
        <>
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-ink-900/8 bg-white p-5">
              <p className="font-display text-2xl font-bold text-ink-900">{formatPrice(data.totalRevenue)}</p>
              <p className="text-xs text-ink-900/50">Total revenue in this period</p>
            </div>
            <div className="rounded-2xl border border-ink-900/8 bg-white p-5">
              <p className="font-display text-2xl font-bold text-ink-900">{data.transactionCount}</p>
              <p className="text-xs text-ink-900/50">Transactions</p>
            </div>
            <div className="rounded-2xl border border-ink-900/8 bg-white p-5">
              <p className="font-display text-2xl font-bold text-ink-900">{formatPrice(data.subscriptionRevenue || 0)}</p>
              <p className="text-xs text-ink-900/50">Subscription revenue</p>
            </div>
            <div className="rounded-2xl border border-ink-900/8 bg-white p-5">
              <p className="font-display text-2xl font-bold text-ink-900">{formatPrice(data.courseRevenue || 0)}</p>
              <p className="text-xs text-ink-900/50">Course revenue</p>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-ink-900/8 bg-white p-5">
              <h2 className="text-sm font-semibold text-ink-900">Revenue by day</h2>
              <div className="mt-4 space-y-2.5">
                {byDate.length === 0 ? (
                  <p className="text-xs text-ink-900/40">No revenue in this period.</p>
                ) : (
                  byDate.map(([date, amount]) => (
                    <div key={date} className="flex items-center gap-3">
                      <span className="w-20 shrink-0 text-xs text-ink-900/45">{date}</span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-ink-900/5">
                        <div className="h-full rounded-full bg-cobalt-500" style={{ width: `${(amount / maxDateRevenue) * 100}%` }} />
                      </div>
                      <span className="w-20 shrink-0 text-right text-xs font-semibold text-ink-900">{formatPrice(amount)}</span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-ink-900/8 bg-white p-5">
              <h2 className="text-sm font-semibold text-ink-900">Revenue by course</h2>
              <div className="mt-4 space-y-2.5">
                {byCourse.length === 0 ? (
                  <p className="text-xs text-ink-900/40">No revenue in this period.</p>
                ) : (
                  byCourse.map(([title, amount]) => (
                    <div key={title} className="flex items-center gap-3">
                      <span className="w-24 shrink-0 truncate text-xs text-ink-900/45">{title}</span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-ink-900/5">
                        <div className="h-full rounded-full bg-gold-400" style={{ width: `${(amount / maxCourseRevenue) * 100}%` }} />
                      </div>
                      <span className="w-20 shrink-0 text-right text-xs font-semibold text-ink-900">{formatPrice(amount)}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <h2 className="mt-8 text-sm font-semibold text-ink-900">Recent payments</h2>
          <div className="mt-3 overflow-x-auto rounded-2xl border border-ink-900/8 bg-white">
            <table className="w-full min-w-[480px] text-sm">
              <tbody>
                {data.recentPayments.map((p) => (
                  <tr key={p._id} className="border-b border-ink-900/6 last:border-0">
                    <td className="px-5 py-3 text-ink-900/70">{p.course?.title}</td>
                    <td className="px-5 py-3 font-medium text-ink-900">{formatPrice(p.amount)}</td>
                    <td className="px-5 py-3 text-ink-900/45">{formatDate(p.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2 className="mt-8 text-sm font-semibold text-ink-900">Recent subscription payments</h2>
          <div className="mt-3 overflow-x-auto rounded-2xl border border-ink-900/8 bg-white">
            <table className="w-full min-w-[480px] text-sm">
              <tbody>
                {(data.recentSubscriptionPayments || []).map((p) => (
                  <tr key={p._id} className="border-b border-ink-900/6 last:border-0">
                    <td className="px-5 py-3 text-ink-900/70">{p.plan?.name || p.instructor?.name || 'Subscription'}</td>
                    <td className="px-5 py-3 font-medium text-ink-900">{formatPrice(p.amount)}</td>
                    <td className="px-5 py-3 text-ink-900/45">{formatDate(p.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
