import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiSearch, FiArrowRight, FiAward, FiVideo, FiUsers, FiTrendingUp } from 'react-icons/fi';
import CourseCard from '../components/ui/CourseCard';
import { CourseCardSkeleton } from '../components/ui/Skeleton';
import { courseService } from '../services/courseService';
import { CATEGORIES_FALLBACK } from '../constants';

const CATEGORY_ICONS = {
  Programming: '{ }',
  'Web Development': '</>',
  'Mobile Development': '▢',
  'Data Science': '⌗',
  'Machine Learning': '◈',
  DevOps: '⚙',
  'Cloud Computing': '☁',
  Database: '▤',
  'UI/UX Design': '✎',
  Business: '◎',
  Marketing: '▲',
  Finance: '¤',
  Other: '✦',
};

const VALUE_PROPS = [
  {
    icon: FiVideo,
    title: 'Learn at your own pace',
    body: 'Every lesson stays unlocked. Pause, rewind, and pick up progress right where you left off.',
  },
  {
    icon: FiUsers,
    title: 'Taught by practitioners',
    body: 'Instructors ship the same skills they teach — not recycled textbook slides.',
  },
  {
    icon: FiAward,
    title: 'Certificates that hold up',
    body: 'Finish a course and get a certificate with a verifiable ID anyone can check.',
  },
  {
    icon: FiTrendingUp,
    title: 'Track real progress',
    body: 'Lesson-by-lesson completion tracking so you always know exactly where you stand.',
  },
];

export default function Home() {
  const [query, setQuery] = useState('');
  const [featured, setFeatured] = useState([]);
  const [categories, setCategories] = useState(CATEGORIES_FALLBACK);
  const [loading, setLoading] = useState(true);
  const [totalCourses, setTotalCourses] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    let ignore = false;
    async function load() {
      setLoading(true);
      try {
        const [coursesRes, categoriesRes] = await Promise.all([
          courseService.getCourses({ sort: 'rating', limit: 8 }),
          courseService.getCategories(),
        ]);
        if (!ignore) {
          setFeatured(coursesRes.items);
          setTotalCourses(coursesRes.total);
          setCategories(categoriesRes);
        }
      } catch (err) {
        // Non-fatal on the homepage — sections simply render empty.
      } finally {
        if (!ignore) setLoading(false);
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, []);

  const submitSearch = (e) => {
    e.preventDefault();
    navigate(query.trim() ? `/courses?search=${encodeURIComponent(query.trim())}` : '/courses');
  };

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-grad-cobalt">
        <div
          className="absolute inset-0 opacity-[0.12]"
          style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '30px 30px' }}
        />
        <div className="container-page relative flex flex-col items-center py-16 text-center sm:py-20 lg:py-28">
          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="max-w-3xl font-display text-4xl font-semibold leading-tight text-white sm:text-5xl lg:text-6xl"
          >
            Learn a real skill.
            <br /> Prove you learned it.
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="mt-5 max-w-xl text-base text-white/70 sm:text-lg"
          >
            {totalCourses ? `${totalCourses}+ courses` : 'Courses'} across programming, design, data, and business — taught by people who do the work.
          </motion.p>

          <motion.form
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            onSubmit={submitSearch}
            className="mt-9 flex w-full max-w-xl flex-col gap-2 rounded-3xl bg-white p-2 shadow-glass sm:flex-row sm:items-center sm:rounded-full"
          >
            <div className="relative flex-1">
              <FiSearch className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-900/40" size={18} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="What do you want to learn today?"
                className="h-full w-full rounded-2xl py-3 pl-11 pr-4 text-sm text-ink-900 outline-none sm:rounded-full"
              />
            </div>
            <button
              type="submit"
              className="shrink-0 rounded-2xl bg-cobalt-500 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-cobalt-600 sm:rounded-full"
            >
              Search
            </button>
          </motion.form>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-xs text-white/55">
            <span>Popular:</span>
            {['Web Development', 'Data Science', 'UI/UX Design'].map((c) => (
              <Link
                key={c}
                to={`/courses?category=${encodeURIComponent(c)}`}
                className="rounded-full border border-white/20 px-3 py-1 transition-colors hover:border-white/50 hover:text-white"
              >
                {c}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="container-page py-16">
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <h2 className="font-display text-2xl font-bold text-ink-900 sm:text-3xl">Browse by category</h2>
          <Link to="/courses" className="hidden items-center gap-1 text-sm font-semibold text-cobalt-600 hover:underline sm:flex">
            View all courses <FiArrowRight size={14} />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {categories.slice(0, 10).map((cat) => (
            <Link
              key={cat}
              to={`/courses?category=${encodeURIComponent(cat)}`}
              className="group flex flex-col gap-3 rounded-2xl border border-ink-900/8 bg-white p-5 shadow-card transition-all hover:-translate-y-0.5 hover:border-cobalt-200 hover:shadow-cardHover"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-cobalt-50 font-display text-base text-cobalt-600">
                {CATEGORY_ICONS[cat] || '✦'}
              </span>
              <span className="text-sm font-semibold text-ink-900 group-hover:text-cobalt-600">{cat}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured courses */}
      <section className="bg-ink-900/[0.02] py-16">
        <div className="container-page">
          <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-display text-2xl font-bold text-ink-900 sm:text-3xl">Featured courses</h2>
              <p className="mt-1.5 text-sm text-ink-900/55">Highest rated, picked by learners like you.</p>
            </div>
            <Link to="/courses" className="hidden items-center gap-1 text-sm font-semibold text-cobalt-600 hover:underline sm:flex">
              View all <FiArrowRight size={14} />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {loading
              ? Array.from({ length: 4 }).map((_, i) => <CourseCardSkeleton key={i} />)
              : featured.map((course) => <CourseCard key={course._id} course={course} />)}
          </div>

          {!loading && featured.length === 0 && (
            <p className="py-10 text-center text-sm text-ink-900/50">
              No published courses yet — check back soon.
            </p>
          )}
        </div>
      </section>

      {/* Why LearnHub */}
      <section className="container-page py-16">
        <h2 className="mb-10 text-center font-display text-2xl font-bold text-ink-900 sm:text-3xl">Why learn with LearnHub</h2>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {VALUE_PROPS.map((v) => (
            <div key={v.title} className="rounded-2xl border border-ink-900/8 bg-white p-6 shadow-card">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-50 text-gold-500">
                <v.icon size={20} />
              </span>
              <h3 className="mt-4 font-display text-base font-semibold text-ink-900">{v.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-900/55">{v.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="container-page pb-20">
        <div className="relative overflow-hidden rounded-3xl bg-grad-cobalt px-6 py-14 text-center sm:px-8 sm:py-16">
          <div
            className="absolute inset-0 opacity-[0.1]"
            style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '26px 26px' }}
          />
          <div className="relative">
            <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">Ready to start learning?</h2>
            <p className="mx-auto mt-3 max-w-md text-sm text-white/70">
              Create a free account and enroll in your first course today.
            </p>
            <Link
              to="/register"
              className="mt-7 inline-flex items-center gap-2 rounded-full bg-white px-7 py-3 text-sm font-semibold text-cobalt-600 shadow-glass transition-transform hover:-translate-y-0.5"
            >
              Get started free <FiArrowRight size={15} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
