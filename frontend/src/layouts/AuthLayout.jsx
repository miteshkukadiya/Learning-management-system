import { Link, Outlet } from 'react-router-dom';

export default function AuthLayout() {
  return (
    <div className="grid min-h-screen bg-paper lg:grid-cols-2">
      <div className="relative flex flex-col justify-center px-6 py-10 sm:px-10 lg:px-16 xl:px-20">
        <div className="absolute inset-x-0 top-0 h-56 bg-[radial-gradient(circle_at_top_left,rgba(59,79,224,0.08),transparent_65%)] lg:hidden" />
        <Link to="/" className="relative mb-10 flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-grad-cobalt font-display text-sm font-bold text-white">
            L
          </span>
          <span className="font-display text-xl font-bold text-ink-900">LearnHub</span>
        </Link>
        <div className="relative mx-auto w-full max-w-sm rounded-3xl border border-ink-900/8 bg-white/85 p-6 shadow-card backdrop-blur-xl sm:p-8 lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none">
          <Outlet />
        </div>
      </div>

      <div className="relative hidden overflow-hidden bg-grad-cobalt lg:block">
        <div className="absolute inset-0 opacity-[0.15]" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '28px 28px' }} />
        <div className="absolute -left-24 top-16 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute bottom-6 right-0 h-80 w-80 rounded-full bg-gold-400/15 blur-3xl" />
        <div className="relative flex h-full flex-col justify-center px-16 text-white">
          <p className="max-w-md font-display text-4xl font-semibold leading-tight xl:text-5xl">
            Learn without limits.
          </p>
          <p className="mt-4 max-w-md text-white/70">
            Courses taught by practitioners, progress you can track, and certificates that mean something.
          </p>
          <div className="mt-10 flex items-center gap-4">
            <div className="flex -space-x-3">
              {['S', 'A', 'M', 'R'].map((l) => (
                <span key={l} className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-cobalt-500 bg-white/15 text-sm font-bold backdrop-blur">
                  {l}
                </span>
              ))}
            </div>
            <p className="text-sm text-white/70">Join thousands of learners already growing their skills</p>
          </div>
        </div>
      </div>
    </div>
  );
}
