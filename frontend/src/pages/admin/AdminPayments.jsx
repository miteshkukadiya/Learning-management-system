import { useEffect, useState } from 'react';
import { FiSearch, FiDollarSign } from 'react-icons/fi';
import Badge from '../../components/ui/Badge';
import EmptyState from '../../components/ui/EmptyState';
import { Skeleton } from '../../components/ui/Skeleton';
import { paymentService } from '../../services/paymentService';
import { formatPrice, formatDate } from '../../utils/formatters';
import Pagination from '../../components/ui/Pagination';

const STATUS_VARIANT = { success: 'success', pending: 'gold', failed: 'danger' };

export default function AdminPayments() {
  const [data, setData] = useState({ items: [], totalAmount: 0, totalPayments: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);

  useEffect(() => {
    setLoading(true);
    paymentService.getAllPayments({ page, limit: 10 })
      .then((result) => { setData(result); setPages(result.pages || 1); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [page]);

  const filtered = data.items.filter((p) => {
    const q = search.toLowerCase();
    return !q || p.user?.name?.toLowerCase().includes(q) || p.course?.title?.toLowerCase().includes(q);
  });

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-ink-900">Orders &amp; payments</h1>

      <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-ink-900/8 bg-white p-5">
          <p className="font-display text-2xl font-bold text-ink-900">{formatPrice(data.totalAmount)}</p>
          <p className="text-xs text-ink-900/50">Total revenue (successful)</p>
        </div>
        <div className="rounded-2xl border border-ink-900/8 bg-white p-5">
          <p className="font-display text-2xl font-bold text-ink-900">{data.totalPayments}</p>
          <p className="text-xs text-ink-900/50">Total transactions</p>
        </div>
      </div>

      <div className="mt-6 flex justify-end">
        <div className="relative">
          <FiSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-900/35" size={15} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by student or course..."
            className="rounded-xl border border-ink-900/12 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-cobalt-500"
          />
        </div>
      </div>

      <div className="mt-4">
        {loading ? (
          <Skeleton className="h-64 w-full" />
        ) : filtered.length === 0 ? (
          <EmptyState icon={FiDollarSign} title="No payments found" />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-ink-900/8 bg-white">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-ink-900/8 text-left text-xs text-ink-900/45">
                  <th className="px-5 py-3 font-medium">Student</th>
                  <th className="px-5 py-3 font-medium">Course</th>
                  <th className="px-5 py-3 font-medium">Amount</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Date</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p._id} className="border-b border-ink-900/6 last:border-0">
                    <td className="px-5 py-3">
                      <p className="font-medium text-ink-900">{p.user?.name}</p>
                      <p className="text-xs text-ink-900/45">{p.user?.email}</p>
                    </td>
                    <td className="px-5 py-3 text-ink-900/60">{p.course?.title}</td>
                    <td className="px-5 py-3 font-medium text-ink-900">{formatPrice(p.amount)}</td>
                    <td className="px-5 py-3"><Badge variant={STATUS_VARIANT[p.status]}>{p.status}</Badge></td>
                    <td className="px-5 py-3 text-ink-900/60">{formatDate(p.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <Pagination page={page} pages={pages} onPageChange={setPage} className="mt-6" />
    </div>
  );
}
