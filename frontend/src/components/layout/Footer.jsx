import { Link } from 'react-router-dom';
import { FiTwitter, FiLinkedin, FiYoutube, FiInstagram } from 'react-icons/fi';

const COLUMNS = [
  {
    title: 'Learn',
    links: [
      { label: 'Explore courses', to: '/courses' },
      { label: 'Programming', to: '/courses?category=Programming' },
      { label: 'Data Science', to: '/courses?category=Data+Science' },
      { label: 'UI/UX Design', to: '/courses?category=UI%2FUX+Design' },
    ],
  },
  {
    title: 'Teach',
    links: [
      { label: 'Become an instructor', to: '/register' },
      { label: 'Instructor dashboard', to: '/instructor' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About', to: '/' },
      { label: 'Certificates', to: '/verify-certificate' },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="relative border-t border-ink-900/8 bg-ink-950 text-ink-50/70">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
      <div className="container-page grid grid-cols-1 gap-10 py-14 sm:grid-cols-2 lg:grid-cols-5">
        <div className="col-span-2">
          <Link to="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-grad-gold font-display text-sm font-bold text-ink-950">
              L
            </span>
            <span className="font-display text-lg font-bold text-white">LearnHub</span>
          </Link>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/50">
            Practical courses taught by working practitioners. Learn a skill, build a certificate, move forward.
          </p>
          <div className="mt-5 flex gap-3">
            {[FiTwitter, FiLinkedin, FiYoutube, FiInstagram].map((Icon, i) => (
              <span
                key={i}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-white/50 transition-colors hover:border-white/30 hover:text-white"
              >
                <Icon size={15} />
              </span>
            ))}
          </div>
        </div>

        {COLUMNS.map((col) => (
          <div key={col.title}>
            <h4 className="font-display text-sm font-semibold text-white">{col.title}</h4>
            <ul className="mt-4 space-y-2.5">
              {col.links.map((l) => (
                <li key={l.label}>
                  <Link to={l.to} className="text-sm text-white/50 transition-colors hover:text-white">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10 py-5">
        <p className="container-page text-center text-xs text-white/35">
          © {new Date().getFullYear()} LearnHub. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
