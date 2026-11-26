import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  FiPlus,
  FiSearch,
  FiEdit2,
  FiTrash2,
  FiCheckCircle,
  FiXCircle,
  FiRefreshCw,
  FiClock,
  FiUsers,
  FiCreditCard,
} from 'react-icons/fi';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import { Skeleton } from '../../components/ui/Skeleton';
import { subscriptionService } from '../../services/subscriptionService';
import { useDebounce } from '../../hooks/useDebounce';
import Pagination from '../../components/ui/Pagination';
import { formatDate, formatPrice } from '../../utils/formatters';

const SUB_STATUS = [
  { key: '', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'inactive', label: 'Inactive' },
  { key: 'expired', label: 'Expired' },
];

const STATUS_VARIANT = { active: 'success', inactive: 'gold', expired: 'danger' };

const emptyPlan = {
  name: '',
  price: '',
  duration: '',
  description: '',
  currency: 'INR',
  sortOrder: 0,
  status: 'active',
  featuresText: '',
};

export default function AdminSubscriptions() {
  const [plans, setPlans] = useState([]);
  const [subscriptions, setSubscriptions] = useState({ items: [], total: 0, pages: 1, page: 1 });
  const [payments, setPayments] = useState({ items: [], totalAmount: 0, totalPayments: 0 });
  const [planLoading, setPlanLoading] = useState(true);
  const [subscriptionLoading, setSubscriptionLoading] = useState(true);
  const [paymentLoading, setPaymentLoading] = useState(true);
  const [editingPlanId, setEditingPlanId] = useState(null);
  const [planForm, setPlanForm] = useState(emptyPlan);
  const [savingPlan, setSavingPlan] = useState(false);
  const [subscriptionStatus, setSubscriptionStatus] = useState('');
  const [expiringWithin, setExpiringWithin] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const search = useDebounce(searchInput, 350);
  const [page, setPage] = useState(1);
  const [paymentPage, setPaymentPage] = useState(1);
  const [activeView, setActiveView] = useState('subscriptions');

  const loadPlans = useCallback(async () => {
    setPlanLoading(true);
    try {
      setPlans(await subscriptionService.getAdminPlans());
    } catch (error) {
      toast.error(error.message || 'Could not load plans');
    } finally {
      setPlanLoading(false);
    }
  }, []);

  const loadSubscriptions = useCallback(async () => {
    setSubscriptionLoading(true);
    try {
      const res = await subscriptionService.getAdminSubscriptions({
        status: subscriptionStatus || undefined,
        search: search || undefined,
        expiringWithin: expiringWithin || undefined,
        page,
        limit: 10,
      });
      setSubscriptions(res);
    } catch (error) {
      toast.error(error.message || 'Could not load subscriptions');
    } finally {
      setSubscriptionLoading(false);
    }
  }, [subscriptionStatus, search, expiringWithin, page]);

  const loadPayments = async () => {
    setPaymentLoading(true);
    try {
      setPayments(await subscriptionService.getAdminPayments({ page: paymentPage, limit: 10 }));
    } catch (error) {
      toast.error(error.message || 'Could not load payments');
    } finally {
      setPaymentLoading(false);
    }
  };

  useEffect(() => {
    loadPlans();
  }, [loadPlans]);

  useEffect(() => {
    loadSubscriptions();
  }, [loadSubscriptions]);

  useEffect(() => {
    loadPayments();
  }, [paymentPage]);

  const planMetrics = useMemo(() => {
    const active = subscriptions.items.filter((item) => item.status === 'active').length;
    const expired = subscriptions.items.filter((item) => item.status === 'expired').length;
    return { active, expired };
  }, [subscriptions.items]);

  const resetForm = () => {
    setEditingPlanId(null);
    setPlanForm(emptyPlan);
  };

  const editPlan = (plan) => {
    setEditingPlanId(plan._id);
    setPlanForm({
      name: plan.name || '',
      price: plan.price ?? '',
      duration: plan.duration ?? '',
      description: plan.description || '',
      currency: plan.currency || 'INR',
      sortOrder: plan.sortOrder ?? 0,
      status: plan.status || (plan.isActive !== false ? 'active' : 'inactive'),
      featuresText: Array.isArray(plan.features) ? plan.features.join('\n') : '',
    });
  };

  const submitPlan = async (e) => {
    e.preventDefault();
    setSavingPlan(true);
    try {
      const payload = {
        ...planForm,
        price: Number(planForm.price),
        duration: Number(planForm.duration),
        sortOrder: Number(planForm.sortOrder || 0),
        features: String(planForm.featuresText || '')
          .split('\n')
          .map((feature) => feature.trim())
          .filter(Boolean),
        isActive: planForm.status === 'active',
      };

      if (editingPlanId) {
        await subscriptionService.updatePlan(editingPlanId, payload);
        toast.success('Subscription plan updated successfully');
      } else {
        await subscriptionService.createPlan(payload);
        toast.success('Subscription plan created successfully');
      }
      await loadPlans();
      resetForm();
    } catch (error) {
      toast.error(error.message || 'Could not save plan');
    } finally {
      setSavingPlan(false);
    }
  };

  const removePlan = async (plan) => {
    if (!window.confirm(`Delete ${plan.name}?`)) return;
    try {
      await subscriptionService.deletePlan(plan._id);
      setPlans((items) => items.filter((item) => item._id !== plan._id));
      toast.success('Plan deleted');
    } catch (error) {
      toast.error(error.message || 'Could not delete plan');
    }
  };

  const toggleSubscription = async (subscription, status) => {
    try {
      const updated = await subscriptionService.updateSubscriptionStatus(subscription._id, status);
      setSubscriptions((state) => ({
        ...state,
        items: state.items.map((item) => (item._id === updated._id ? updated : item)),
      }));
      toast.success(`Subscription marked ${status}`);
    } catch (error) {
      toast.error(error.message || 'Could not update subscription');
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="rounded-3xl border border-ink-900/8 bg-gradient-to-br from-cobalt-50/80 via-white to-amber-50/70 px-5 py-6 shadow-card sm:px-7 sm:py-7">
        <h1 className="font-display text-2xl font-bold text-ink-900 sm:text-3xl">Instructor subscriptions</h1>
        <p className="mt-1 max-w-2xl text-sm text-ink-900/55">Manage plans, subscriptions, and subscription payments without leaving the admin panel.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard icon={FiUsers} label="Active subscriptions" value={subscriptions.items.filter((item) => item.status === 'active').length} />
        <MetricCard icon={FiClock} label="Expiring / expired" value={planMetrics.expired + subscriptions.items.filter((item) => item.status === 'inactive').length} />
        <MetricCard icon={FiCreditCard} label="Subscription revenue" value={formatPrice(payments.totalAmount || 0)} />
        <MetricCard icon={FiRefreshCw} label="Transactions" value={payments.totalPayments || 0} />
      </div>

      <section className="surface-card p-2">
        <div className="flex flex-wrap gap-2">
          {[
            { key: 'plans', label: 'Plans' },
            { key: 'subscriptions', label: 'Subscriptions' },
            { key: 'payments', label: 'Payments' },
          ].map((view) => (
            <button
              key={view.key}
              type="button"
              onClick={() => setActiveView(view.key)}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                activeView === view.key
                  ? 'bg-cobalt-600 text-white shadow-sm'
                  : 'bg-white text-ink-900/70 hover:bg-ink-900/5'
              }`}
            >
              {view.label}
            </button>
          ))}
        </div>
      </section>

      {activeView === 'plans' && (
        <section className="surface-card p-5 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-ink-900">Subscription plans</h2>
              <p className="mt-1 text-sm text-ink-900/55">Create monthly, quarterly, and yearly plans.</p>
            </div>
            <Button variant="outline" onClick={resetForm} className="w-full sm:w-auto">Reset</Button>
          </div>

          <form onSubmit={submitPlan} className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <label className="block lg:col-span-2">
                <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-900/45">Plan name</span>
                <input value={planForm.name} onChange={(e) => setPlanForm((f) => ({ ...f, name: e.target.value }))} className="w-full rounded-xl border border-ink-900/12 px-4 py-2.5 text-sm outline-none focus:border-cobalt-500" placeholder="Monthly" />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-900/45">Price</span>
                <input type="number" min="0" value={planForm.price} onChange={(e) => setPlanForm((f) => ({ ...f, price: e.target.value }))} className="w-full rounded-xl border border-ink-900/12 px-4 py-2.5 text-sm outline-none focus:border-cobalt-500" placeholder="499" />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-900/45">Duration (days)</span>
                <input type="number" min="1" value={planForm.duration} onChange={(e) => setPlanForm((f) => ({ ...f, duration: e.target.value }))} className="w-full rounded-xl border border-ink-900/12 px-4 py-2.5 text-sm outline-none focus:border-cobalt-500" placeholder="30" />
              </label>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <label className="block">
                <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-900/45">Sort order</span>
                <input type="number" min="0" value={planForm.sortOrder} onChange={(e) => setPlanForm((f) => ({ ...f, sortOrder: e.target.value }))} className="w-full rounded-xl border border-ink-900/12 px-4 py-2.5 text-sm outline-none focus:border-cobalt-500" placeholder="1" />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-900/45">Currency</span>
                <input value={planForm.currency} onChange={(e) => setPlanForm((f) => ({ ...f, currency: e.target.value }))} className="w-full rounded-xl border border-ink-900/12 px-4 py-2.5 text-sm outline-none focus:border-cobalt-500" placeholder="INR" />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-900/45">Status</span>
                <select value={planForm.status} onChange={(e) => setPlanForm((f) => ({ ...f, status: e.target.value }))} className="w-full rounded-xl border border-ink-900/12 px-4 py-2.5 text-sm outline-none focus:border-cobalt-500">
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </label>
              <div className="flex items-end">
                <Button type="submit" loading={savingPlan} className="w-full lg:w-auto">
                  <FiPlus size={15} /> {editingPlanId ? 'Update plan' : 'Create plan'}
                </Button>
              </div>
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-900/45">Description</span>
                <textarea rows="3" value={planForm.description} onChange={(e) => setPlanForm((f) => ({ ...f, description: e.target.value }))} className="w-full rounded-xl border border-ink-900/12 px-4 py-2.5 text-sm outline-none focus:border-cobalt-500" placeholder="Publish unlimited courses for 30 days." />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-900/45">Features, one per line</span>
                <textarea rows="3" value={planForm.featuresText} onChange={(e) => setPlanForm((f) => ({ ...f, featuresText: e.target.value }))} className="w-full rounded-xl border border-ink-900/12 px-4 py-2.5 text-sm outline-none focus:border-cobalt-500" placeholder="Publish unlimited courses\nPriority support\nAdvanced analytics" />
              </label>
            </div>
          </form>

          <div className="mt-6">
            {planLoading ? (
              <Skeleton className="h-48 w-full" />
            ) : plans.length === 0 ? (
              <EmptyState icon={FiClock} title="No plans yet" description="Create the first instructor plan to get started." />
            ) : (
              <div className="grid gap-3 lg:grid-cols-2">
                {plans.map((plan) => (
                  <div key={plan._id} className={`rounded-2xl border p-4 ${editingPlanId === plan._id ? 'border-cobalt-300 bg-cobalt-50/30' : 'border-ink-900/8 bg-ink-900/[0.02]'}`}>
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-semibold text-ink-900">{plan.name}</h3>
                          <Badge variant={plan.status === 'active' ? 'success' : 'neutral'}>{plan.status || (plan.isActive ? 'active' : 'inactive')}</Badge>
                        </div>
                        <p className="mt-1 text-sm text-ink-900/55">{plan.description || 'No description provided.'}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-display text-lg font-bold text-ink-900">{formatPrice(plan.price)}</p>
                        <p className="text-xs text-ink-900/45">{plan.duration} days</p>
                      </div>
                    </div>
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <button onClick={() => editPlan(plan)} className="inline-flex items-center gap-1.5 rounded-xl border border-ink-900/12 px-3 py-2 text-xs font-semibold text-ink-900/70 hover:bg-white"><FiEdit2 size={13} /> Edit</button>
                      <button onClick={() => removePlan(plan)} className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"><FiTrash2 size={13} /> Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {activeView === 'subscriptions' && (
        <section className="surface-card p-5 sm:p-6">
          <div className="flex flex-col gap-4 lg:gap-5">
            <div>
              <h2 className="font-display text-lg font-bold text-ink-900">Instructor subscriptions</h2>
              <p className="mt-1 text-sm text-ink-900/55">Search, filter, and manually control subscription status.</p>
            </div>
            <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-[minmax(240px,1.4fr)_minmax(140px,1fr)_minmax(170px,1fr)]">
              <div className="relative md:col-span-2 xl:col-span-1">
                <FiSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-900/35" size={15} />
                <input
                  value={searchInput}
                  onChange={(e) => { setSearchInput(e.target.value); setPage(1); }}
                  placeholder="Search instructors..."
                  className="w-full rounded-2xl border border-ink-900/12 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-cobalt-500"
                />
              </div>
              <select
                value={subscriptionStatus}
                onChange={(e) => { setSubscriptionStatus(e.target.value); setPage(1); }}
                className="w-full rounded-2xl border border-ink-900/12 bg-white px-3 py-2.5 text-sm outline-none focus:border-cobalt-500"
              >
                {SUB_STATUS.map((item) => <option key={item.key} value={item.key}>{item.label}</option>)}
              </select>
              <select
                value={expiringWithin}
                onChange={(e) => { setExpiringWithin(e.target.value); setPage(1); }}
                className="w-full rounded-2xl border border-ink-900/12 bg-white px-3 py-2.5 text-sm outline-none focus:border-cobalt-500"
              >
                <option value="">All expiries</option>
                <option value="7">Expiring in 7 days</option>
                <option value="30">Expiring in 30 days</option>
                <option value="90">Expiring in 90 days</option>
              </select>
            </div>
          </div>

          <div className="mt-5">
            {subscriptionLoading ? (
              <Skeleton className="h-64 w-full" />
            ) : subscriptions.items.length === 0 ? (
              <EmptyState icon={FiUsers} title="No subscriptions found" description="Adjust filters or create a plan first." />
            ) : (
              <>
                <div className="space-y-3 md:hidden">
                    {subscriptions.items.map((subscription) => (
                    <div key={subscription._id} className="rounded-2xl border border-ink-900/8 bg-white p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold text-ink-900">{subscription.instructor?.name}</p>
                          <p className="text-xs text-ink-900/45">{subscription.instructor?.email}</p>
                        </div>
                        <Badge variant={STATUS_VARIANT[subscription.status] || 'neutral'}>{subscription.status}</Badge>
                      </div>
                      <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                        <div>
                          <p className="text-xs uppercase tracking-wide text-ink-900/45">Plan</p>
                          <p className="mt-1 font-medium text-ink-900">{subscription.plan?.name}</p>
                          <p className="text-xs text-ink-900/45">{subscription.plan?.duration} days</p>
                        </div>
                        <div>
                          <p className="text-xs uppercase tracking-wide text-ink-900/45">Expiry</p>
                          <p className="mt-1 text-ink-900/70">{subscription.expiryDate ? formatDate(subscription.expiryDate) : '-'}</p>
                        </div>
                        <div>
                          <p className="text-xs uppercase tracking-wide text-ink-900/45">Amount</p>
                          <p className="mt-1 font-medium text-ink-900">{formatPrice(subscription.amount || 0)}</p>
                        </div>
                      </div>
                      <div className="mt-4 flex flex-wrap gap-2">
                        {subscription.status !== 'active' && (
                          <button onClick={() => toggleSubscription(subscription, 'active')} className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50" aria-label="Activate subscription" title="Activate"><FiCheckCircle size={13} /> Activate</button>
                        )}
                        {subscription.status !== 'inactive' && (
                          <button onClick={() => toggleSubscription(subscription, 'inactive')} className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 px-3 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-50" aria-label="Deactivate subscription" title="Deactivate"><FiXCircle size={13} /> Deactivate</button>
                        )}
                        {subscription.status !== 'expired' && (
                          <button onClick={() => toggleSubscription(subscription, 'expired')} className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50" aria-label="Expire subscription" title="Expire"><FiClock size={13} /> Expire</button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="hidden overflow-x-auto rounded-2xl border border-ink-900/8 md:block">
                <table className="w-full min-w-[860px] text-sm">
                  <thead>
                    <tr className="border-b border-ink-900/8 bg-ink-900/[0.02] text-left text-xs text-ink-900/45">
                      <th className="px-5 py-3 font-medium">Instructor</th>
                      <th className="px-5 py-3 font-medium">Plan</th>
                      <th className="px-5 py-3 font-medium">Status</th>
                      <th className="px-5 py-3 font-medium">Expiry</th>
                      <th className="px-5 py-3 font-medium">Amount</th>
                      <th className="px-5 py-3 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {subscriptions.items.map((subscription) => (
                      <tr key={subscription._id} className="border-b border-ink-900/6 last:border-0">
                        <td className="px-5 py-3">
                          <p className="font-medium text-ink-900">{subscription.instructor?.name}</p>
                          <p className="text-xs text-ink-900/45">{subscription.instructor?.email}</p>
                        </td>
                        <td className="px-5 py-3">
                          <p className="font-medium text-ink-900">{subscription.plan?.name}</p>
                          <p className="text-xs text-ink-900/45">{subscription.plan?.duration} days</p>
                        </td>
                        <td className="px-5 py-3"><Badge variant={STATUS_VARIANT[subscription.status] || 'neutral'}>{subscription.status}</Badge></td>
                        <td className="px-5 py-3 text-ink-900/70">{subscription.expiryDate ? formatDate(subscription.expiryDate) : '-'}</td>
                        <td className="px-5 py-3 text-ink-900/70">{formatPrice(subscription.amount || 0)}</td>
                        <td className="px-5 py-3">
                          <div className="flex items-center justify-end gap-1.5">
                            {subscription.status !== 'active' && (
                              <button onClick={() => toggleSubscription(subscription, 'active')} className="rounded-lg p-2 text-emerald-600 hover:bg-emerald-50" aria-label="Activate subscription" title="Activate"><FiCheckCircle size={15} /></button>
                            )}
                            {subscription.status !== 'inactive' && (
                              <button onClick={() => toggleSubscription(subscription, 'inactive')} className="rounded-lg p-2 text-amber-600 hover:bg-amber-50" aria-label="Deactivate subscription" title="Deactivate"><FiXCircle size={15} /></button>
                            )}
                            {subscription.status !== 'expired' && (
                              <button onClick={() => toggleSubscription(subscription, 'expired')} className="rounded-lg p-2 text-red-500 hover:bg-red-50" aria-label="Expire subscription" title="Expire"><FiClock size={15} /></button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
              </>
            )}
          </div>

          {subscriptions.pages > 1 && (
            <div className="mt-5 flex items-center justify-center gap-2">
              <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} className="rounded-lg border border-ink-900/12 px-3 py-2 text-sm disabled:opacity-30">Prev</button>
              <span className="text-sm text-ink-900/60">Page {page} of {subscriptions.pages}</span>
              <button onClick={() => setPage((p) => Math.min(subscriptions.pages, p + 1))} disabled={page >= subscriptions.pages} className="rounded-lg border border-ink-900/12 px-3 py-2 text-sm disabled:opacity-30">Next</button>
            </div>
          )}
        </section>
      )}

      {activeView === 'payments' && (
        <section className="surface-card p-5 sm:p-6">
          <div>
            <h2 className="font-display text-lg font-bold text-ink-900">Subscription payments</h2>
            <p className="mt-1 text-sm text-ink-900/55">Track every instructor payment and subscription receipt.</p>
          </div>

          {paymentLoading ? (
            <Skeleton className="mt-5 h-48 w-full" />
          ) : payments.items.length === 0 ? (
            <div className="mt-5"><EmptyState icon={FiCreditCard} title="No payments yet" /></div>
          ) : (
            <>
              <div className="mt-5 space-y-3 md:hidden">
                {payments.items.map((payment) => (
                  <div key={payment._id} className="rounded-2xl border border-ink-900/8 bg-white p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-ink-900">{payment.instructor?.name}</p>
                        <p className="text-xs text-ink-900/45">{payment.instructor?.email}</p>
                      </div>
                      <Badge variant={payment.status === 'success' ? 'success' : payment.status === 'failed' ? 'danger' : 'gold'}>{payment.status}</Badge>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <p className="text-xs uppercase tracking-wide text-ink-900/45">Plan</p>
                        <p className="mt-1 text-ink-900/70">{payment.plan?.name}</p>
                      </div>
                      <div>
                        <p className="text-xs uppercase tracking-wide text-ink-900/45">Amount</p>
                        <p className="mt-1 font-medium text-ink-900">{formatPrice(payment.amount)}</p>
                      </div>
                      <div>
                        <p className="text-xs uppercase tracking-wide text-ink-900/45">Date</p>
                        <p className="mt-1 text-ink-900/70">{formatDate(payment.createdAt)}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-5 hidden overflow-x-auto rounded-2xl border border-ink-900/8 md:block">
                <table className="w-full min-w-[760px] text-sm">
                <thead>
                  <tr className="border-b border-ink-900/8 bg-ink-900/[0.02] text-left text-xs text-ink-900/45">
                    <th className="px-5 py-3 font-medium">Instructor</th>
                    <th className="px-5 py-3 font-medium">Plan</th>
                    <th className="px-5 py-3 font-medium">Amount</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                    <th className="px-5 py-3 font-medium">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.items.map((payment) => (
                    <tr key={payment._id} className="border-b border-ink-900/6 last:border-0">
                      <td className="px-5 py-3">
                        <p className="font-medium text-ink-900">{payment.instructor?.name}</p>
                        <p className="text-xs text-ink-900/45">{payment.instructor?.email}</p>
                      </td>
                      <td className="px-5 py-3 text-ink-900/70">{payment.plan?.name}</td>
                      <td className="px-5 py-3 font-medium text-ink-900">{formatPrice(payment.amount)}</td>
                      <td className="px-5 py-3"><Badge variant={payment.status === 'success' ? 'success' : payment.status === 'failed' ? 'danger' : 'gold'}>{payment.status}</Badge></td>
                      <td className="px-5 py-3 text-ink-900/70">{formatDate(payment.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </>
          )}
          <Pagination page={payments.page || paymentPage} pages={payments.pages || 1} onPageChange={setPaymentPage} className="mt-5" />
        </section>
      )}
    </div>
  );
}

function MetricCard({ icon: Icon, label, value }) {
  return (
    <div className="rounded-2xl border border-ink-900/8 bg-white p-5 shadow-card">
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-cobalt-50 text-cobalt-500"><Icon size={17} /></span>
      <p className="mt-3 font-display text-2xl font-bold text-ink-900">{value}</p>
      <p className="text-xs text-ink-900/50">{label}</p>
    </div>
  );
}