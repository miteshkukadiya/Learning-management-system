import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiPlus, FiEdit2, FiTrash2, FiEye, FiEyeOff, FiBookOpen } from 'react-icons/fi';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import { Skeleton } from '../../components/ui/Skeleton';
import { courseService } from '../../services/courseService';
import { formatPrice } from '../../utils/formatters';
import Pagination from '../../components/ui/Pagination';

const STATUS_VARIANT = { pending: 'gold', approved: 'success', rejected: 'danger' };

export default function InstructorCourses() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);

  const load = () => {
    setLoading(true);
    courseService.getInstructorCourses({ page, limit: 10 })
      .then((data) => { setCourses(data.courses || data.items || []); setPages(data.pages || 1); })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(load, [page]);

  const togglePublish = async (course) => {
    try {
      const updated = await courseService.publishCourse(course._id);
      setCourses((cs) => cs.map((c) => (c._id === course._id ? updated : c)));
      toast.success(updated.isPublished ? 'Course published' : 'Course unpublished');
    } catch (err) {
      toast.error(err.message || 'Could not update course');
    }
  };

  const doDelete = async (course) => {
    try {
      await courseService.deleteCourse(course._id);
      setCourses((cs) => cs.filter((c) => c._id !== course._id));
      toast.success('Course deleted');
    } catch (err) {
      toast.error(err.message || 'Could not delete course');
    } finally {
      setConfirmDelete(null);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold text-ink-900">My courses</h1>
        <Link to="/instructor/courses/new">
          <Button><FiPlus size={15} /> New course</Button>
        </Link>
      </div>

      <div className="mt-6">
        {loading ? (
          <Skeleton className="h-64 w-full" />
        ) : courses.length === 0 ? (
          <EmptyState
            icon={FiBookOpen}
            title="No courses yet"
            description="Create your first course to start teaching."
            action={<Link to="/instructor/courses/new"><Button size="sm">Create a course</Button></Link>}
          />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-ink-900/8 bg-white">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-ink-900/8 text-left text-xs text-ink-900/45">
                  <th className="px-5 py-3 font-medium">Course</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Price</th>
                  <th className="px-5 py-3 font-medium">Students</th>
                  <th className="px-5 py-3 font-medium">Rating</th>
                  <th className="px-5 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {courses.map((course) => (
                  <tr key={course._id} className="border-b border-ink-900/6 last:border-0">
                    <td className="px-5 py-3">
                      <Link to={`/instructor/courses/${course._id}/edit`} className="flex items-center gap-3">
                        <img src={course.thumbnail} alt="" className="h-10 w-14 shrink-0 rounded-lg object-cover" />
                        <span className="line-clamp-1 font-medium text-ink-900">{course.title}</span>
                      </Link>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex flex-col gap-1">
                        <Badge variant={course.isPublished ? 'success' : 'neutral'}>
                          {course.isPublished ? 'Published' : 'Draft'}
                        </Badge>
                        <Badge variant={STATUS_VARIANT[course.status]}>{course.status}</Badge>
                      </div>
                    </td>
                    <td className="px-5 py-3 whitespace-nowrap text-ink-900/70">{formatPrice(course.price)}</td>
                    <td className="px-5 py-3 text-ink-900/70">{course.enrollmentCount}</td>
                    <td className="px-5 py-3 text-ink-900/70">{course.averageRating?.toFixed(1) || '0.0'}</td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => togglePublish(course)}
                          title={course.isPublished ? 'Unpublish' : 'Publish'}
                          aria-label={course.isPublished ? 'Unpublish course' : 'Publish course'}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-900/50 hover:bg-ink-900/5 hover:text-ink-900"
                        >
                          {course.isPublished ? <FiEyeOff size={15} /> : <FiEye size={15} />}
                        </button>
                        <Link
                          to={`/instructor/courses/${course._id}/edit`}
                          aria-label="Edit course"
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-900/50 hover:bg-ink-900/5 hover:text-ink-900"
                        >
                          <FiEdit2 size={15} />
                        </Link>
                        <button
                          onClick={() => setConfirmDelete(course)}
                          aria-label="Delete course"
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-900/50 hover:bg-red-50 hover:text-red-500"
                        >
                          <FiTrash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Pagination page={page} pages={pages} onPageChange={setPage} className="mt-6" />

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6">
            <h3 className="font-display text-lg font-bold text-ink-900">Delete this course?</h3>
            <p className="mt-2 text-sm text-ink-900/55">
              "{confirmDelete.title}" and all its lessons will be permanently deleted. This can't be undone.
            </p>
            <div className="mt-5 flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setConfirmDelete(null)}>Cancel</Button>
              <Button variant="danger" className="flex-1" onClick={() => doDelete(confirmDelete)}>Delete</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
