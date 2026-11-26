import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiLock, FiCheckCircle } from 'react-icons/fi';
import Button from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Skeleton';
import { courseService } from '../../services/courseService';
import { paymentService } from '../../services/paymentService';
import { useAuth } from '../../hooks/useAuth';
import { formatPrice } from '../../utils/formatters';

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

export default function Checkout() {
  const { courseId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    courseService
      .getCourse(courseId)
      .then(setCourse)
      .catch(() => toast.error('Could not load this course'))
      .finally(() => setLoading(false));
  }, [courseId]);

  const handlePay = async () => {
    setPaying(true);
    try {
      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded) {
        toast.error('Payment gateway failed to load. Check your connection and try again.');
        return;
      }

      const order = await paymentService.createOrder(courseId);

      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID || '',
        amount: order.amount,
        currency: order.currency,
        name: 'LearnHub',
        description: course.title,
        order_id: order.orderId,
        prefill: { name: user?.name, email: user?.email },
        theme: { color: '#3B4FE0' },
        handler: async (response) => {
          try {
            await paymentService.verifyPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              paymentId: order.paymentId,
            });
            toast.success('Payment successful — you are enrolled!');
            navigate(`/courses/${courseId}`, { replace: true });
          } catch (err) {
            toast.error(err.message || 'Payment verification failed');
          }
        },
        modal: {
          ondismiss: () => setPaying(false),
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', () => {
        toast.error('Payment failed. Please try again.');
        setPaying(false);
      });
      rzp.open();
    } catch (err) {
      toast.error(err.message || 'Could not start checkout');
      setPaying(false);
    }
  };

  if (loading) {
    return (
      <div className="container-page max-w-lg py-16">
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!course) return null;

  return (
    <div className="container-page flex justify-center py-16">
      <div className="w-full max-w-lg rounded-2xl border border-ink-900/8 bg-white p-8 shadow-card">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-cobalt-500">
          <FiLock size={13} /> Secure checkout
        </div>
        <h1 className="mt-3 font-display text-2xl font-bold text-ink-900">Complete your enrollment</h1>

        <div className="mt-6 flex items-center gap-4 rounded-xl border border-ink-900/8 p-4">
          <img src={course.thumbnail} alt={course.title} className="h-16 w-24 shrink-0 rounded-lg object-cover" />
          <div className="min-w-0">
            <p className="line-clamp-2 text-sm font-semibold text-ink-900">{course.title}</p>
            <p className="mt-1 text-xs text-ink-900/50">{course.instructor?.name}</p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between border-t border-ink-900/8 pt-5">
          <span className="text-sm text-ink-900/60">Total due today</span>
          <span className="font-display text-2xl font-bold text-ink-900">{formatPrice(course.price)}</span>
        </div>

        <Button className="mt-6 w-full" onClick={handlePay} loading={paying}>
          Pay {formatPrice(course.price)} with Razorpay
        </Button>

        <ul className="mt-5 space-y-2 text-xs text-ink-900/50">
          <li className="flex items-center gap-1.5"><FiCheckCircle size={13} className="text-emerald-500" /> Payments are processed securely by Razorpay</li>
          <li className="flex items-center gap-1.5"><FiCheckCircle size={13} className="text-emerald-500" /> Instant access after payment is verified</li>
        </ul>

        <Link to={`/courses/${courseId}`} className="mt-5 block text-center text-xs font-semibold text-ink-900/40 hover:text-ink-900/60">
          Cancel and go back
        </Link>
      </div>
    </div>
  );
}
