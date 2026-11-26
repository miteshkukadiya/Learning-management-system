import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  FiPlayCircle,
  FiClock,
  FiBarChart2,
  FiHeart,
  FiCheckCircle,
  FiLock,
  FiChevronDown,
  FiStar,
  FiEdit2,
} from 'react-icons/fi';
import Rating from '../../components/ui/Rating';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Skeleton';
import { courseService } from '../../services/courseService';
import { enrollmentService } from '../../services/enrollmentService';
import { reviewService } from '../../services/reviewService';
import { authService } from '../../services/authService';
import { useAuth } from '../../hooks/useAuth';
import { formatPrice, levelLabel, initials, formatDate } from '../../utils/formatters';

export default function CourseDetail() {
  const { id } = useParams();
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reviews, setReviews] = useState([]);
  const [enrollment, setEnrollment] = useState(null);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [enrolling, setEnrolling] = useState(false);
  const [openLesson, setOpenLesson] = useState(null);
  const [myReview, setMyReview] = useState(null);
  const [reviewForm, setReviewForm] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    let ignore = false;
    async function load() {
      setLoading(true);
      try {
        const [courseData, reviewsData] = await Promise.all([
          courseService.getCourse(id),
          reviewService.getCourseReviews(id).catch(() => []),
        ]);
        if (ignore) return;
        setCourse(courseData);
        setReviews(reviewsData);

        if (isAuthenticated) {
          const [enrollCheck, wishlist] = await Promise.all([
            enrollmentService.checkEnrollment(id).catch(() => null),
            authService.getWishlist().catch(() => ({ data: [] })),
          ]);
          if (ignore) return;
          if (enrollCheck?.isEnrolled) setEnrollment(enrollCheck.enrollment);
          setIsWishlisted(wishlist.data.some((c) => c._id === id));

          if (enrollCheck?.isEnrolled) {
            const existing = await reviewService.getMyReview(id).catch(() => null);
            if (!ignore && existing) {
              setMyReview(existing);
              setReviewRating(existing.rating);
              setReviewComment(existing.comment || '');
            }
          }
        }
      } catch (err) {
        toast.error('This course could not be found.');
      } finally {
        if (!ignore) setLoading(false);
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, [id, isAuthenticated]);

  const handleEnroll = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: `/courses/${id}` } } });
      return;
    }
    if (course.price > 0) {
      navigate(`/checkout/${id}`);
      return;
    }
    setEnrolling(true);
    try {
      const data = await enrollmentService.enrollFree(id);
      setEnrollment(data);
      toast.success('Enrolled! Start learning now.');
    } catch (err) {
      toast.error(err.message || 'Could not enroll in this course');
    } finally {
      setEnrolling(false);
    }
  };

  const submitReview = async () => {
    setSubmittingReview(true);
    try {
      const saved = myReview
        ? await reviewService.updateReview(myReview._id, { rating: reviewRating, comment: reviewComment })
        : await reviewService.addReview(id, { rating: reviewRating, comment: reviewComment });
      setMyReview(saved);
      setReviewForm(false);
      const refreshed = await reviewService.getCourseReviews(id).catch(() => reviews);
      setReviews(refreshed);
      toast.success(myReview ? 'Review updated' : 'Thanks for your review!');
    } catch (err) {
      toast.error(err.message || 'Could not save your review');
    } finally {
      setSubmittingReview(false);
    }
  };

  const toggleWishlist = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: `/courses/${id}` } } });
      return;
    }
    try {
      if (isWishlisted) {
        await authService.removeFromWishlist(id);
        setIsWishlisted(false);
      } else {
        await authService.addToWishlist(id);
        setIsWishlisted(true);
      }
    } catch (err) {
      toast.error(err.message || 'Could not update wishlist');
    }
  };

  if (loading) {
    return (
      <div className="container-page grid grid-cols-1 gap-10 py-10 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-64 w-full" />
        </div>
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="container-page py-24 text-center">
        <h1 className="font-display text-2xl font-bold">Course not found</h1>
        <Link to="/courses" className="mt-4 inline-block text-cobalt-600 hover:underline">
          Browse all courses
        </Link>
      </div>
    );
  }

  const isOwnCourse = user?._id && course.instructor?._id === user._id;
  const isEnrolled = !!enrollment || isOwnCourse;

  return (
    <div>
      <section className="bg-ink-950 text-white">
        <div className="container-page grid grid-cols-1 gap-10 py-12 lg:grid-cols-[1fr_360px]">
          <div>
            <div className="flex items-center gap-2 text-xs text-white/50">
              <Link to="/courses" className="hover:text-white">Courses</Link>
              <span>/</span>
              <Link to={`/courses?category=${encodeURIComponent(course.category)}`} className="hover:text-white">
                {course.category}
              </Link>
            </div>
            <div className="mt-4 flex items-center gap-2">
              <Badge variant="gold">{levelLabel(course.level)}</Badge>
              {isEnrolled && <Badge variant="success">Enrolled</Badge>}
            </div>
            <h1 className="mt-3 font-display text-2xl font-bold leading-tight sm:text-3xl">{course.title}</h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/65">{course.description}</p>

            <div className="mt-5 flex flex-wrap items-center gap-4 text-sm text-white/70">
              <Rating value={course.averageRating} count={course.totalRatings} />
              <span className="inline-flex items-center gap-1.5">
                <FiPlayCircle size={15} /> {course.lessons?.length || 0} lessons
              </span>
              {course.totalDuration && course.totalDuration !== '0:00' && (
                <span className="inline-flex items-center gap-1.5">
                  <FiClock size={15} /> {course.totalDuration}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <FiBarChart2 size={15} /> {course.enrollmentCount} enrolled
              </span>
            </div>

            <div className="mt-5 flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-sm font-bold">
                {initials(course.instructor?.name)}
              </span>
              <div>
                <p className="text-xs text-white/50">Created by</p>
                <p className="text-sm font-semibold">{course.instructor?.name}</p>
              </div>
            </div>
          </div>

          {/* Purchase card */}
          <div className="lg:relative">
            <div className="overflow-hidden rounded-2xl bg-white text-ink-900 shadow-glass lg:sticky lg:top-24">
              <div className="relative aspect-video w-full bg-ink-900/5">
                <img src={course.thumbnail} alt={course.title} className="h-full w-full object-cover" />
              </div>
              <div className="p-6">
                <p className="font-display text-3xl font-bold">{formatPrice(course.price)}</p>

                {isEnrolled ? (
                  <Link to={`/learn/${course._id}`}>
                    <Button className="mt-5 w-full">Continue learning</Button>
                  </Link>
                ) : isOwnCourse ? (
                  <Link to={`/instructor/courses/${course._id}/edit`}>
                    <Button className="mt-5 w-full" variant="outline">Manage this course</Button>
                  </Link>
                ) : (
                  <Button className="mt-5 w-full" onClick={handleEnroll} loading={enrolling}>
                    {course.price > 0 ? 'Enroll now' : 'Enroll for free'}
                  </Button>
                )}

                <button
                  onClick={toggleWishlist}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-ink-900/12 py-2.5 text-sm font-semibold text-ink-900/70 hover:border-red-300 hover:text-red-500"
                >
                  <FiHeart size={15} className={isWishlisted ? 'fill-red-500 text-red-500' : ''} />
                  {isWishlisted ? 'Saved to wishlist' : 'Save to wishlist'}
                </button>

                <div className="mt-6 space-y-2.5 border-t border-ink-900/8 pt-5 text-sm text-ink-900/60">
                  <p className="flex items-center gap-2"><FiCheckCircle size={15} className="text-emerald-500" /> Full lifetime access</p>
                  <p className="flex items-center gap-2"><FiCheckCircle size={15} className="text-emerald-500" /> Certificate on completion</p>
                  <p className="flex items-center gap-2"><FiCheckCircle size={15} className="text-emerald-500" /> Learn on any device</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="container-page grid grid-cols-1 gap-10 py-12 lg:grid-cols-[1fr_360px]">
        <div className="space-y-12">
          {/* Curriculum */}
          <div id="curriculum">
            <h2 className="font-display text-xl font-bold text-ink-900">Course content</h2>
            <p className="mt-1 text-sm text-ink-900/50">{course.lessons?.length || 0} lessons · {course.totalDuration}</p>
            <div className="mt-4 divide-y divide-ink-900/8 overflow-hidden rounded-2xl border border-ink-900/8 bg-white">
              {(course.lessons || []).length === 0 && (
                <p className="p-5 text-sm text-ink-900/50">This instructor hasn't added lessons yet.</p>
              )}
              {(course.lessons || []).map((lesson, idx) => {
                const completed = enrollment?.completedLessons?.includes(lesson._id);
                const locked = !isEnrolled && idx > 0;
                return (
                  <div key={lesson._id}>
                    <button
                      onClick={() => setOpenLesson(openLesson === lesson._id ? null : lesson._id)}
                      className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left hover:bg-ink-900/[0.02]"
                    >
                      <span className="flex items-center gap-3 text-sm">
                        {completed ? (
                          <FiCheckCircle className="shrink-0 text-emerald-500" size={17} />
                        ) : locked ? (
                          <FiLock className="shrink-0 text-ink-900/30" size={15} />
                        ) : (
                          <FiPlayCircle className="shrink-0 text-cobalt-500" size={17} />
                        )}
                        <span className="font-medium text-ink-900">
                          {idx + 1}. {lesson.title}
                        </span>
                      </span>
                      <span className="flex shrink-0 items-center gap-3 text-xs text-ink-900/45">
                        {lesson.duration}
                        <FiChevronDown
                          size={14}
                          className={`transition-transform ${openLesson === lesson._id ? 'rotate-180' : ''}`}
                        />
                      </span>
                    </button>
                    {openLesson === lesson._id && (
                      <div className="px-5 pb-4 pl-11 text-sm text-ink-900/55">
                        {locked
                          ? 'Enroll in this course to unlock this lesson.'
                          : lesson.description || 'No additional notes for this lesson.'}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Instructor */}
          <div>
            <h2 className="font-display text-xl font-bold text-ink-900">Your instructor</h2>
            <div className="mt-4 flex items-start gap-4 rounded-2xl border border-ink-900/8 bg-white p-6">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-cobalt-100 text-base font-bold text-cobalt-600">
                {initials(course.instructor?.name)}
              </span>
              <div>
                <p className="font-display text-base font-semibold text-ink-900">{course.instructor?.name}</p>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-900/60">
                  {course.instructor?.bio || 'This instructor hasn\u2019t added a bio yet.'}
                </p>
              </div>
            </div>
          </div>

          {/* Reviews */}
          <div>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-ink-900">
                Student reviews {reviews.length > 0 && `(${reviews.length})`}
              </h2>
              {isEnrolled && !isOwnCourse && !reviewForm && (
                <button
                  onClick={() => setReviewForm(true)}
                  className="flex items-center gap-1.5 text-sm font-semibold text-cobalt-600 hover:underline"
                >
                  <FiEdit2 size={13} /> {myReview ? 'Edit your review' : 'Write a review'}
                </button>
              )}
            </div>

            {reviewForm && (
              <div className="mt-4 rounded-2xl border border-ink-900/8 bg-white p-5">
                <p className="text-sm font-semibold text-ink-900">Your rating</p>
                <div className="mt-2 flex gap-1">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <button key={i} type="button" onClick={() => setReviewRating(i)} aria-label={`${i} stars`}>
                      <FiStar
                        size={24}
                        className={i <= reviewRating ? 'fill-gold-400 text-gold-400' : 'text-ink-900/15'}
                      />
                    </button>
                  ))}
                </div>
                <textarea
                  rows={3}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  maxLength={500}
                  placeholder="What did you think of this course? (optional)"
                  className="mt-3 w-full rounded-xl border border-ink-900/15 bg-white px-4 py-2.5 text-sm outline-none focus:border-cobalt-500"
                />
                <div className="mt-3 flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => setReviewForm(false)}>Cancel</Button>
                  <Button size="sm" onClick={submitReview} loading={submittingReview}>
                    {myReview ? 'Update review' : 'Submit review'}
                  </Button>
                </div>
              </div>
            )}

            {reviews.length === 0 ? (
              <p className="mt-4 text-sm text-ink-900/50">No reviews yet — be the first to finish and review this course.</p>
            ) : (
              <div className="mt-4 space-y-4">
                {reviews.map((r) => (
                  <div key={r._id} className="rounded-2xl border border-ink-900/8 bg-white p-5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ink-900/5 text-xs font-bold text-ink-900/70">
                          {initials(r.user?.name)}
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-ink-900">{r.user?.name}</p>
                          <p className="text-xs text-ink-900/45">{formatDate(r.createdAt)}</p>
                        </div>
                      </div>
                      <Rating value={r.rating} showValue={false} size={13} />
                    </div>
                    {r.comment && <p className="mt-3 text-sm leading-relaxed text-ink-900/65">{r.comment}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="hidden lg:block" />
      </section>
    </div>
  );
}
