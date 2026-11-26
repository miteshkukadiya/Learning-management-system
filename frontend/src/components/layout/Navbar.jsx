import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { FiSearch, FiHeart, FiMenu, FiX, FiChevronDown, FiLogOut, FiUser, FiGrid } from 'react-icons/fi';
import { useAuth } from '../../hooks/useAuth';
import { initials } from '../../utils/formatters';
import NotificationBell from './NotificationBell';

const DASHBOARD_PATH = {
  student: '/dashboard',
  instructor: '/instructor',
  admin: '/admin',
};

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('search') || '');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    function onClick(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    }
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const submitSearch = (e) => {
    e.preventDefault();
    navigate(query.trim() ? `/courses?search=${encodeURIComponent(query.trim())}` : '/courses');
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-ink-900/8 bg-white/85 backdrop-blur-xl">
      <div className="container-page flex min-h-16 items-center gap-3 py-3 sm:gap-4">
        <Link to="/" className="flex shrink-0 items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-grad-cobalt font-display text-sm font-bold text-white">
            L
          </span>
          <span className="font-display text-lg font-bold text-ink-900">LearnHub</span>
        </Link>

        <form onSubmit={submitSearch} className="relative hidden flex-1 max-w-xl lg:block">
          <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-900/40" size={17} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search for courses, skills, instructors..."
            className="w-full rounded-full border border-ink-900/12 bg-ink-900/[0.03] py-2.5 pl-10 pr-4 text-sm outline-none transition-colors focus:border-cobalt-500 focus:bg-white"
          />
        </form>

        {/* <nav className="ml-auto hidden items-center gap-6 text-sm font-medium text-ink-900/70 lg:flex">
          <Link to="/courses" className="hover:text-ink-900">Explore Courses</Link>
          {(!isAuthenticated || user?.role === 'student') && (
            <Link to={isAuthenticated ? '/instructor-request' : '/register'} className="hover:text-ink-900">
              Teach on LearnHub
            </Link>
          )}
        </nav> */}

        <nav className="ml-auto hidden items-center gap-6 text-sm font-medium text-ink-900/70 lg:flex">
          <Link to="/courses" className="hover:text-ink-900">
            Explore Courses
          </Link>

          {!isAuthenticated && (
            <Link to="/register" className="hover:text-ink-900">
              Teach on LearnHub
            </Link>
          )}
        </nav>

        <div className="ml-auto flex items-center gap-2 lg:ml-0">
          {isAuthenticated && (
            <Link
              to="/dashboard/wishlist"
              className="hidden h-10 w-10 items-center justify-center rounded-full text-ink-900/60 hover:bg-ink-900/5 hover:text-ink-900 sm:flex"
              aria-label="Wishlist"
            >
              <FiHeart size={19} />
            </Link>
          )}

          {isAuthenticated && <NotificationBell user={user} />}

          {isAuthenticated ? (
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setMenuOpen((o) => !o)}
                className="flex items-center gap-2 rounded-full border border-ink-900/10 py-1 pl-1 pr-2.5 hover:border-ink-900/20"
              >
                {user.profileImage ? (
                  <img src={user.profileImage} alt={user.name} className="h-8 w-8 rounded-full object-cover" />
                ) : (
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-cobalt-100 text-xs font-bold text-cobalt-600">
                    {initials(user.name)}
                  </span>
                )}
                <FiChevronDown size={14} className="hidden text-ink-900/50 sm:block" />
              </button>

              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-ink-900/8 bg-white py-1.5 shadow-cardHover"
                  >
                    <div className="border-b border-ink-900/8 px-4 py-3">
                      <p className="truncate text-sm font-semibold text-ink-900">{user.name}</p>
                      <p className="truncate text-xs text-ink-900/50">{user.email}</p>
                    </div>
                    <Link
                      to={DASHBOARD_PATH[user.role] || '/dashboard'}
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-ink-900/80 hover:bg-ink-900/5"
                    >
                      <FiGrid size={16} /> Dashboard
                    </Link>
                    <Link
                      to="/dashboard/profile"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-ink-900/80 hover:bg-ink-900/5"
                    >
                      <FiUser size={16} /> Profile Settings
                    </Link>
                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        logout();
                        navigate('/');
                      }}
                      className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm text-red-500 hover:bg-red-50"
                    >
                      <FiLogOut size={16} /> Log out
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link to="/login">
                <span className="rounded-xl px-4 py-2 text-sm font-semibold text-ink-900/75 hover:bg-ink-900/5">
                  Log in
                </span>
              </Link>
              <Link to="/register">
                <span className="rounded-xl bg-cobalt-500 px-4 py-2 text-sm font-semibold text-white shadow-card hover:bg-cobalt-600">
                  Sign up
                </span>
              </Link>
            </div>
          )}

          <button
            onClick={() => setMobileOpen((o) => !o)}
            className="flex h-10 w-10 items-center justify-center rounded-full text-ink-900/70 hover:bg-ink-900/5 lg:hidden"
            aria-label="Menu"
          >
            {mobileOpen ? <FiX size={20} /> : <FiMenu size={20} />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden border-t border-ink-900/8 lg:hidden"
          >
            <div className="container-page flex flex-col gap-4 py-4">
              <form onSubmit={submitSearch} className="relative">
                <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-900/40" size={17} />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search courses..."
                  className="w-full rounded-full border border-ink-900/12 bg-ink-900/[0.03] py-2.5 pl-10 pr-4 text-sm outline-none focus:border-cobalt-500"
                />
              </form>
              <Link to="/courses" onClick={() => setMobileOpen(false)} className="rounded-2xl bg-ink-900/[0.03] px-4 py-3 text-sm font-medium text-ink-900/80">
                Explore Courses
              </Link>
              {isAuthenticated ? (
                <div className="grid gap-2 pt-1 sm:grid-cols-2">
                  <Link to={DASHBOARD_PATH[user.role] || '/dashboard'} onClick={() => setMobileOpen(false)} className="rounded-2xl bg-cobalt-50 px-4 py-3 text-sm font-semibold text-cobalt-600">
                    Dashboard
                  </Link>
                  <Link to="/dashboard/profile" onClick={() => setMobileOpen(false)} className="rounded-2xl bg-ink-900/[0.03] px-4 py-3 text-sm font-semibold text-ink-900/80">
                    Profile
                  </Link>
                  <Link to="/dashboard/wishlist" onClick={() => setMobileOpen(false)} className="rounded-2xl bg-ink-900/[0.03] px-4 py-3 text-sm font-semibold text-ink-900/80 sm:col-span-2">
                    Wishlist
                  </Link>
                  <button
                    onClick={() => {
                      setMobileOpen(false);
                      logout();
                      navigate('/');
                    }}
                    className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600 sm:col-span-2"
                  >
                    Log out
                  </button>
                </div>
              ) : (
                <div className="flex gap-2 pt-2">
                  <Link to="/login" className="flex-1" onClick={() => setMobileOpen(false)}>
                    <span className="block rounded-2xl border border-ink-900/15 py-2.5 text-center text-sm font-semibold">
                      Log in
                    </span>
                  </Link>
                  <Link to="/register" className="flex-1" onClick={() => setMobileOpen(false)}>
                    <span className="block rounded-2xl bg-cobalt-500 py-2.5 text-center text-sm font-semibold text-white">
                      Sign up
                    </span>
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
