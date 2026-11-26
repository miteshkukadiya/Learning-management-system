import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { FiClock, FiCreditCard, FiDownload, FiRefreshCw, FiShield } from 'react-icons/fi';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import { Skeleton } from '../../components/ui/Skeleton';
import { subscriptionService } from '../../services/subscriptionService';
import { formatDate, formatPrice } from '../../utils/formatters';
import Pagination from '../../components/ui/Pagination';

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);  
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function InvoiceButton({ payment }) {
  const openInvoice = () => {
    const popup = window.open('', '_blank', 'width=900,height=720');
    if (!popup) {
      toast.error('Popup blocked. Allow popups to download the invoice.');
      return;
    }

    const planName = payment.plan?.name || 'Subscription plan';
    const html = `
      <!doctype html>
      <html>
      <head>
        <title>Invoice ${payment._id}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 0; padding: 32px; color: #111827; background: #f8fafc; }
          .card { max-width: 760px; margin: 0 auto; background: white; border: 1px solid #e5e7eb; border-radius: 20px; padding: 28px; }
          .top { display: flex; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
          h1 { margin: 0; font-size: 28px; }
          .muted { color: #6b7280; font-size: 13px; }
          .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; margin-top: 24px; }
          .item { border: 1px solid #e5e7eb; border-radius: 16px; padding: 14px; background: #fafafa; }
          .label { font-size: 12px; color: #6b7280; text-transform: uppercase; letter-spacing: .08em; }
          .value { margin-top: 6px; font-weight: 700; font-size: 15px; }
          .footer { margin-top: 28px; font-size: 12px; color: #6b7280; }
          .btn { display: inline-block; margin-top: 24px; background: #3b82f6; color: white; padding: 10px 14px; border-radius: 10px; text-decoration: none; }
          @media print { body { background: white; padding: 0; } .card { border: none; border-radius: 0; } .btn { display:none; } }
        </style>
      </head>
      <body>
        <div class="card">
          <div class="top">
            <div>
              <div class="muted">LearnHub Instructor Subscription</div>
              <h1>Invoice</h1>
            </div>
            <div class="muted">${formatDate(payment.createdAt)}</div>
          </div>

          <div class="grid">
            <div class="item"><div class="label">Plan</div><div class="value">${planName}</div></div>
            <div class="item"><div class="label">Amount</div><div class="value">${formatPrice(payment.amount)}</div></div>
            <div class="item"><div class="label">Payment ID</div><div class="value">${payment.razorpayPaymentId || '-'}</div></div>
            <div class="item"><div class="label">Order ID</div><div class="value">${payment.razorpayOrderId || '-'}</div></div>
            <div class="item"><div class="label">Status</div><div class="value">${payment.status}</div></div>
            <div class="item"><div class="label">Instructor</div><div class="value">${payment.instructor?.name || '-'}</div></div>
          </div>

          <p class="footer">This is a simple HTML invoice generated from your LearnHub subscription payment history.</p>
          <a class="btn" href="javascript:window.print()">Print / Save PDF</a>
        </div>
      </body>
      </html>
    `;

    popup.document.open();
    popup.document.write(html);
    popup.document.close();
  };

  return (
    <button onClick={openInvoice} className="inline-flex items-center gap-1.5 text-xs font-semibold text-cobalt-600 hover:underline">
      <FiDownload size={13} /> Invoice
    </button>
  );
}

export default function Subscription() {
  const [plans, setPlans] = useState([]);
  const [currentSubscription, setCurrentSubscription] = useState(null);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingPlanId, setProcessingPlanId] = useState(null);
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [paymentPage, setPaymentPage] = useState(1);
  const [paymentPages, setPaymentPages] = useState(1);

  const activePlans = useMemo(() => plans.filter((plan) => plan.isActive !== false), [plans]);

  const load = async () => {
    setLoading(true);
    try {
      const [planItems, current, paymentItems] = await Promise.all([
        subscriptionService.getPlans(),
        subscriptionService.getCurrentSubscription().catch(() => null),
        subscriptionService.getMyPayments({ page: paymentPage, limit: 10 }).catch(() => ({ payments: [] })),
      ]);

      setPlans(planItems);
      setCurrentSubscription(current);
      setPayments(paymentItems.payments || paymentItems.items || paymentItems);
      setPaymentPages(paymentItems.pages || 1);
      setSelectedPlanId((current?.plan?._id || planItems[0]?._id || ''));
    } catch (error) {
      toast.error(error.message || 'Could not load subscription data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [paymentPage]);

  const startCheckout = async (planId, type = 'purchase') => {
    if (!planId) {
      toast.error('Please choose a plan first');
      return;
    }

    setProcessingPlanId(planId);
    try {
      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded) {
        toast.error('Razorpay failed to load. Please try again.');
        return;
      }

      const order = type === 'renewal'
        ? await subscriptionService.renew(planId)
        : await subscriptionService.createOrder(planId, type);

      const selectedPlan = plans.find((plan) => plan._id === planId) || order.plan;

      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID || '',
        amount: order.amount,
        currency: order.currency,
        name: 'LearnHub',
        description: `Instructor subscription - ${selectedPlan?.name || 'Plan'}`,
        order_id: order.orderId,
        prefill: {
          name: currentSubscription?.instructor?.name || '',
          email: currentSubscription?.instructor?.email || '',
        },
        theme: { color: '#3B4FE0' },
        handler: async (response) => {
          try {
            await subscriptionService.verifyPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              paymentId: order.paymentId,
            });
            toast.success(type === 'renewal' ? 'Subscription renewed successfully' : 'Subscription activated successfully');
            await load();
          } catch (error) {
            toast.error(error.message || 'Payment verification failed');
          } finally {
            setProcessingPlanId(null);
          }
        },
        modal: {
          ondismiss: () => setProcessingPlanId(null),
        },
      };

      const razorpay = new window.Razorpay(options);
      razorpay.on('payment.failed', () => {
        toast.error('Payment failed. Please try again.');
        setProcessingPlanId(null);
      });
      razorpay.open();
    } catch (error) {
      toast.error(error.message || 'Could not start checkout');
      setProcessingPlanId(null);
    }
  };

  const status = currentSubscription?.status || 'inactive';
  const statusLabel =
    status === 'active' ? 'Active' : status === 'expired' ? 'Expired' : 'Inactive';
  const statusVariant =
    status === 'active' ? 'success' : status === 'expired' ? 'danger' : 'gold';
  const primaryPlan = currentSubscription?.plan || activePlans.find((plan) => plan._id === selectedPlanId) || activePlans[0];

  if (loading) {
    return <Skeleton className="h-[32rem] w-full" />;
  }

  return (
    <div className="space-y-6">
      <div className="overflow-hidden rounded-3xl border border-ink-900/8 bg-white shadow-card">
        <div className="grid gap-0 lg:grid-cols-[1.35fr_0.95fr]">
          <div className={`p-6 sm:p-8 ${status === 'active' ? 'bg-emerald-50/70' : status === 'expired' ? 'bg-amber-50/70' : 'bg-cobalt-50/70'}`}>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={statusVariant}>{statusLabel}</Badge>
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-900/45">Instructor subscription</span>
            </div>
            <h1 className="mt-4 font-display text-3xl font-bold text-ink-900">Subscription center</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-900/60">
              Keep your instructor publishing rights active. Subscription is required to publish new courses and republish drafts.
            </p>

            <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Stat label="Current plan" value={currentSubscription?.plan?.name || 'No active plan'} icon={FiShield} />
              <Stat label="Days remaining" value={currentSubscription?.daysRemaining ?? 0} icon={FiClock} suffix="days" />
              <Stat label="Amount paid" value={formatPrice(currentSubscription?.amount || 0)} icon={FiCreditCard} />
              <Stat label="Expiry date" value={currentSubscription?.expiryDate ? formatDate(currentSubscription.expiryDate) : 'Not set'} icon={FiClock} />
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              {status !== 'active' ? (
                <Button onClick={() => startCheckout(primaryPlan?._id)} disabled={!primaryPlan} loading={processingPlanId === primaryPlan?._id}>
                  {status === 'expired' ? 'Renew now' : 'Buy subscription'}
                </Button>
              ) : (
                <Button onClick={() => startCheckout(primaryPlan?._id, 'renewal')} disabled={!primaryPlan} loading={processingPlanId === primaryPlan?._id}>
                  Renew subscription
                </Button>
              )}
              <Button variant="outline" onClick={load}>
                <FiRefreshCw size={15} /> Refresh status
              </Button>
            </div>
          </div>

          <div className="border-t border-ink-900/8 p-6 sm:p-8 lg:border-l lg:border-t-0">
            <h2 className="font-display text-lg font-bold text-ink-900">How it works</h2>
            <div className="mt-4 space-y-4 text-sm text-ink-900/60">
              <div className="rounded-2xl border border-ink-900/8 bg-ink-900/[0.02] p-4">
                <p className="font-semibold text-ink-900">1. Pick a plan</p>
                <p className="mt-1">Choose Monthly, Quarterly, or Yearly to unlock publishing.</p>
              </div>
              <div className="rounded-2xl border border-ink-900/8 bg-ink-900/[0.02] p-4">
                <p className="font-semibold text-ink-900">2. Pay with Razorpay</p>
                <p className="mt-1">Your payment is verified server-side before the subscription becomes active.</p>
              </div>
              <div className="rounded-2xl border border-ink-900/8 bg-ink-900/[0.02] p-4">
                <p className="font-semibold text-ink-900">3. Publish courses</p>
                <p className="mt-1">Draft courses stay available, but publishing is blocked until your subscription is active.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {activePlans.length > 0 ? (
        <div className="grid gap-4 lg:grid-cols-3">
          {plans.map((plan) => {
            const isCurrent = currentSubscription?.plan?._id === plan._id;
            return (
              <div
                key={plan._id}
                className={`rounded-3xl border p-6 shadow-card transition-all ${
                  isCurrent ? 'border-cobalt-300 bg-cobalt-50/30' : 'border-ink-900/8 bg-white'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Badge variant={plan.isActive ? 'success' : 'neutral'}>{plan.isActive ? 'Active' : 'Inactive'}</Badge>
                    <h3 className="mt-3 font-display text-xl font-bold text-ink-900">{plan.name}</h3>
                  </div>
                  <div className="rounded-2xl bg-ink-900/5 px-3 py-2 text-right">
                    <p className="font-display text-xl font-bold text-ink-900">{formatPrice(plan.price)}</p>
                    <p className="text-[11px] text-ink-900/45">{plan.duration} days</p>
                  </div>
                </div>

                <p className="mt-4 min-h-[3rem] text-sm leading-6 text-ink-900/60">{plan.description || 'Publish unlimited courses while the subscription is active.'}</p>

                {Array.isArray(plan.features) && plan.features.length > 0 && (
                  <ul className="mt-4 space-y-2 text-sm text-ink-900/65">
                    {plan.features.slice(0, 4).map((feature) => (
                      <li key={feature} className="flex items-start gap-2">
                        <span className="mt-1 h-1.5 w-1.5 rounded-full bg-cobalt-500" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="mt-5 flex gap-2">
                  <Button
                    className="flex-1"
                    disabled={!plan.isActive}
                    loading={processingPlanId === plan._id}
                    onClick={() => {
                      setSelectedPlanId(plan._id);
                      startCheckout(plan._id, isCurrent && status === 'active' ? 'renewal' : 'purchase');
                    }}
                  >
                    {isCurrent && status === 'active' ? 'Renew plan' : 'Select plan'}
                  </Button>
                </div>

                {isCurrent && currentSubscription?.renewalDate && (
                  <p className="mt-3 text-xs text-ink-900/45">Next renewal date: {formatDate(currentSubscription.renewalDate)}</p>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={FiShield}
          title="No active plans available"
          description="Ask an admin to create and enable instructor subscription plans."
        />
      )}

      <div className="rounded-3xl border border-ink-900/8 bg-white p-6 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-ink-900">Payment history</h2>
            <p className="mt-1 text-sm text-ink-900/55">All subscription transactions and invoices in one place.</p>
          </div>
        </div>

        {payments.length === 0 ? (
          <div className="mt-5">
            <EmptyState icon={FiCreditCard} title="No subscription payments yet" />
          </div>
        ) : (
          <div className="mt-5 overflow-x-auto rounded-2xl border border-ink-900/8">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-ink-900/8 bg-ink-900/[0.02] text-left text-xs text-ink-900/45">
                  <th className="px-5 py-3 font-medium">Plan</th>
                  <th className="px-5 py-3 font-medium">Amount</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Date</th>
                  <th className="px-5 py-3 font-medium">Payment ID</th>
                  <th className="px-5 py-3 font-medium text-right">Invoice</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((payment) => (
                  <tr key={payment._id} className="border-b border-ink-900/6 last:border-0">
                    <td className="px-5 py-3">
                      <p className="font-medium text-ink-900">{payment.plan?.name || 'Subscription'}</p>
                      <p className="text-xs text-ink-900/45">{payment.plan?.duration} days</p>
                    </td>
                    <td className="px-5 py-3 font-medium text-ink-900">{formatPrice(payment.amount)}</td>
                    <td className="px-5 py-3"><Badge variant={payment.status === 'success' ? 'success' : payment.status === 'failed' ? 'danger' : 'gold'}>{payment.status}</Badge></td>
                    <td className="px-5 py-3 text-ink-900/60">{formatDate(payment.createdAt)}</td>
                    <td className="px-5 py-3 text-xs text-ink-900/50">{payment.razorpayPaymentId || payment.razorpayOrderId || '-'}</td>
                    <td className="px-5 py-3 text-right">{payment.status === 'success' ? <InvoiceButton payment={payment} /> : <span className="text-xs text-ink-900/35">Unavailable</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <Pagination page={paymentPage} pages={paymentPages} onPageChange={setPaymentPage} className="mt-5" />
    </div>
  );
}

function Stat({ label, value, icon: Icon, suffix }) {
  return (
    <div className="rounded-2xl border border-ink-900/8 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-ink-900/40">
        <Icon size={13} /> {label}
      </div>
      <p className="mt-3 font-display text-2xl font-bold text-ink-900">
        {value}
        {suffix ? <span className="ml-1 text-sm font-semibold text-ink-900/45">{suffix}</span> : null}
      </p>
    </div>
  );
}