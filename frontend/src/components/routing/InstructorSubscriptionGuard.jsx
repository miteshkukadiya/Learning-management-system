import { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { subscriptionService } from '../../services/subscriptionService';

export default function InstructorSubscriptionGuard() {
  const [loading, setLoading] = useState(true);
  const [subscription, setSubscription] = useState(null);
  const location = useLocation();

  useEffect(() => {
    let alive = true;

    subscriptionService
      .getCurrentSubscription()
      .then((data) => {
        if (alive) setSubscription(data);
      })
      .catch(() => {
        if (alive) setSubscription(null);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <span className="h-8 w-8 animate-spin rounded-full border-2 border-cobalt-500 border-t-transparent" />
      </div>
    );
  }

  if (subscription?.status !== 'active') {
    return <Navigate to="/instructor/subscription" replace state={{ from: location }} />;
  }

  return <Outlet />;
}