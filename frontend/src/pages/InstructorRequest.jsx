import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiCheckCircle } from 'react-icons/fi';
import Button from '../components/ui/Button';
import { authService } from '../services/authService';
import { useAuth } from '../hooks/useAuth';

const BENEFITS = [
  'Publish unlimited courses once approved',
  'Track enrollments, revenue, and ratings from one dashboard',
  'Get paid directly through LearnHub checkout',
];

export default function InstructorRequest() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const alreadyInstructor = user?.role === 'instructor';

  const submit = async () => {
    setLoading(true);
    try {
      const res = await authService.requestInstructor();
      setUser(res.data);
      toast.success('Request submitted — we\'ll review it shortly.');
    } catch (err) {
      toast.error(err.message || 'Could not submit request');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container-page flex justify-center py-16">
      <div className="w-full max-w-lg rounded-2xl border border-ink-900/8 bg-white p-8 text-center shadow-card">
        <h1 className="font-display text-2xl font-bold text-ink-900">Teach on LearnHub</h1>
        <p className="mt-2 text-sm text-ink-900/55">Share what you know with learners around the world.</p>

        <ul className="mt-6 space-y-2.5 text-left text-sm text-ink-900/65">
          {BENEFITS.map((b) => (
            <li key={b} className="flex items-start gap-2">
              <FiCheckCircle className="mt-0.5 shrink-0 text-emerald-500" size={15} /> {b}
            </li>
          ))}
        </ul>

        {alreadyInstructor ? (
          <div className="mt-7 rounded-xl bg-cobalt-50 px-4 py-3 text-sm font-medium text-cobalt-600">
            {user.instructorStatus === 'approved'
              ? "You're an approved instructor already."
              : user.instructorStatus === 'rejected'
              ? 'Your last request was not approved.'
              : 'Your request is pending review.'}
          </div>
        ) : (
          <Button className="mt-7 w-full" onClick={submit} loading={loading}>
            Request instructor access
          </Button>
        )}

        <button onClick={() => navigate(-1)} className="mt-4 text-xs font-semibold text-ink-900/40 hover:text-ink-900/60">
          Go back
        </button>
      </div>
    </div>
  );
}
