import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { FiHeart } from 'react-icons/fi';
import CourseCard from '../../components/ui/CourseCard';
import EmptyState from '../../components/ui/EmptyState';
import { CourseCardSkeleton } from '../../components/ui/Skeleton';
import { authService } from '../../services/authService';

export default function Wishlist() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    authService
      .getWishlist()
      .then((res) => setCourses(res.data))
      .catch(() => toast.error('Could not load your wishlist'))
      .finally(() => setLoading(false));
  }, []);

  const remove = async (courseId) => {
    try {
      await authService.removeFromWishlist(courseId);
      setCourses((c) => c.filter((course) => course._id !== courseId));
      toast.success('Removed from wishlist');
    } catch (err) {
      toast.error(err.message || 'Could not update wishlist');
    }
  };

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-ink-900">My wishlist</h1>
      <p className="mt-1 text-sm text-ink-900/55">Courses you've saved for later.</p>

      <div className="mt-8">
        {loading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => <CourseCardSkeleton key={i} />)}
          </div>
        ) : courses.length === 0 ? (
          <EmptyState icon={FiHeart} title="Your wishlist is empty" description="Save courses you're interested in to find them here later." />
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {courses.map((course) => (
              <CourseCard key={course._id} course={course} onToggleWishlist={remove} isWishlisted />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
