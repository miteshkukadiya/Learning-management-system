import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiClock, FiHeart } from 'react-icons/fi';
import Rating from './Rating';
import Badge from './Badge';
import { formatPrice, levelLabel } from '../../utils/formatters';

export default function CourseCard({ course, onToggleWishlist, isWishlisted, progress, linkTo }) {
  if (!course) return null;

  const instructorName = course.instructor?.name || 'LearnHub Instructor';
  const href = linkTo || `/courses/${course._id}`;

  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2 }}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-ink-900/8 bg-white shadow-card transition-shadow hover:shadow-cardHover"
    >
      <Link to={href} className="relative block h-40 overflow-hidden bg-ink-900/5">
        <img
          src={course.thumbnail}
          alt={course.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute left-2.5 top-2.5 flex gap-1.5">
          <Badge variant="cobalt">{levelLabel(course.level)}</Badge>
        </div>
        {typeof progress === 'number' && (
          <div className="absolute inset-x-0 bottom-0 h-1.5 bg-black/10">
            <div className="h-full bg-gold-400" style={{ width: `${progress}%` }} />
          </div>
        )}
      </Link>

      {onToggleWishlist && (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            onToggleWishlist(course._id);
          }}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-ink-900 shadow-sm transition-colors hover:text-red-500"
        >
          <FiHeart size={15} className={isWishlisted ? 'fill-red-500 text-red-500' : ''} />
        </button>
      )}

      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-cobalt-500">{course.category}</p>
        <Link to={href}>
          <h3 className="line-clamp-2 font-display text-base font-semibold leading-snug text-ink-900 transition-colors group-hover:text-cobalt-600">
            {course.title}
          </h3>
        </Link>
        <p className="text-sm text-ink-900/55">{instructorName}</p>

        <div className="flex items-center gap-3 text-xs text-ink-900/55">
          <Rating value={course.averageRating} count={course.totalRatings} />
          {course.totalDuration && course.totalDuration !== '0:00' && (
            <span className="inline-flex items-center gap-1">
              <FiClock size={12} /> {course.totalDuration}
            </span>
          )}
        </div>

        <div className="mt-auto flex items-center justify-between pt-2">
          <span className="font-display text-lg font-bold text-ink-900">{formatPrice(course.price)}</span>
          {typeof progress === 'number' && (
            <span className="text-xs font-semibold text-ink-900/50">{Math.round(progress)}% complete</span>
          )}
        </div>
      </div>
    </motion.div>
  );
}
