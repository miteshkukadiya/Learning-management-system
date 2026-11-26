import { Link } from 'react-router-dom';
import Button from '../../components/ui/Button';

export default function Forbidden() {
  return (
    <div className="container-page flex min-h-[70vh] flex-col items-center justify-center text-center">
      <p className="font-display text-8xl font-bold text-gold-100">403</p>
      <h1 className="mt-2 font-display text-2xl font-bold text-ink-900">Access denied</h1>
      <p className="mt-2 max-w-sm text-sm text-ink-900/55">
        You don't have permission to view this page with your current account.
      </p>
      <Link to="/" className="mt-6">
        <Button>Back to home</Button>
      </Link>
    </div>
  );
}
