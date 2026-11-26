import { NavLink, Outlet } from 'react-router-dom';
import { FiHome, FiBookOpen, FiHeart, FiAward, FiUser, FiSettings, FiCreditCard } from 'react-icons/fi';

const NAV = [
  { to: '/dashboard', label: 'Overview', icon: FiHome, end: true },
  { to: '/dashboard/my-courses', label: 'My Courses', icon: FiBookOpen },
  { to: '/dashboard/payments', label: 'Payments', icon: FiCreditCard },
  { to: '/dashboard/wishlist', label: 'Wishlist', icon: FiHeart },
  { to: '/dashboard/certificates', label: 'Certificates', icon: FiAward },
  { to: '/dashboard/profile', label: 'Profile', icon: FiUser },
  { to: '/dashboard/settings', label: 'Settings', icon: FiSettings },
];

export default function DashboardLayout() {
  return (
    <div className="container-page py-6 sm:py-8">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[240px_1fr]">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <nav className="surface-card flex gap-1.5 overflow-x-auto p-2 lg:flex-col lg:overflow-visible">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex shrink-0 items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    isActive ? 'bg-cobalt-50 text-cobalt-600 shadow-sm' : 'text-ink-900/60 hover:bg-ink-900/5'
                  }`
                }
              >
                <item.icon size={16} />
                {item.label}
              </NavLink>
            ))}
          </nav>
        </aside>
        <div className="min-w-0">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
