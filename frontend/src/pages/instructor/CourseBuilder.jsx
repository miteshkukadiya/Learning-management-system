import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiArrowLeft, FiBookOpen, FiLayers, FiHelpCircle, FiUsers, FiBarChart2 } from 'react-icons/fi';
import Badge from '../../components/ui/Badge';
import { Skeleton } from '../../components/ui/Skeleton';
import { courseService } from '../../services/courseService';
import BasicInfoTab from '../../components/instructor/BasicInfoTab';
import CurriculumTab from '../../components/instructor/CurriculumTab';
import QuizTab from '../../components/instructor/QuizTab';
import StudentsTab from '../../components/instructor/StudentsTab';
import AnalyticsTab from '../../components/instructor/AnalyticsTab';

const TABS = [
  { key: 'info', label: 'Basic info', description: 'Details & thumbnail', icon: FiBookOpen },
  { key: 'curriculum', label: 'Curriculum', description: 'Lessons & videos', needsCourse: true, icon: FiLayers },
  { key: 'quiz', label: 'Quiz', description: 'Assessments', needsCourse: true, icon: FiHelpCircle },
  { key: 'students', label: 'Students', description: 'Enrollments', needsCourse: true, icon: FiUsers },
  { key: 'analytics', label: 'Analytics', description: 'Performance', needsCourse: true, icon: FiBarChart2 },
];

export default function CourseBuilder() {
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(!isNew);
  const [tab, setTab] = useState('info');

  const load = () => {
    if (isNew) return;
    setLoading(true);
    courseService
      .getInstructorCourses()
      .then((courses) => {
        const found = courses.find((c) => c._id === id);
        if (!found) throw new Error('not found');
        setCourse(found);
      })
      .catch(() => toast.error('Could not load this course'))
      .finally(() => setLoading(false));
  };

  useEffect(load, [id]); // Reload only when switching course routes.

  const handleCreated = (newCourse) => {
    toast.success('Course created — now add your lessons.');
    navigate(`/instructor/courses/${newCourse._id}/edit`, { replace: true });
  };

  if (loading) {
    return (
      <div>
        <Skeleton className="h-8 w-1/3" />
        <Skeleton className="mt-6 h-96 w-full" />
      </div>
    );
  }

  return (
    <div className="pb-8">
      <Link to="/instructor/courses" className="inline-flex items-center gap-2 rounded-lg px-1 py-1 text-sm font-semibold text-ink-900/55 transition hover:text-cobalt-600">
        <FiArrowLeft size={15} /> Back to my courses
      </Link>

      <div className="mt-5 overflow-hidden rounded-3xl border border-ink-900/8 bg-white shadow-card">
        <div className="border-b border-ink-900/8 bg-[linear-gradient(135deg,#f2f5ff_0%,#ffffff_62%,#fffaf0_100%)] px-5 py-5 sm:px-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-cobalt-600">Course builder</p>
              <h1 className="mt-1 font-display text-2xl font-bold text-ink-900 sm:text-3xl">
                {isNew ? 'Create a new course' : course?.title || 'Edit course'}
              </h1>
              <p className="mt-1.5 text-sm text-ink-900/50">
                {isNew ? 'Add the essential details, then build your curriculum.' : 'Manage course details, lessons, quizzes and student activity.'}
              </p>
            </div>
            {course && (
              <div className="flex flex-wrap gap-2">
                <Badge variant={course.isPublished ? 'success' : 'neutral'}>{course.isPublished ? 'Published' : 'Draft'}</Badge>
                <Badge variant={course.status === 'approved' ? 'success' : course.status === 'rejected' ? 'danger' : 'gold'}>{course.status}</Badge>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 overflow-x-auto p-3 sm:grid-cols-3 lg:grid-cols-5">
          {TABS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                disabled={item.needsCourse && isNew}
                onClick={() => setTab(item.key)}
                className={`flex min-h-20 min-w-0 items-start gap-2.5 rounded-2xl border p-3 text-left transition-all disabled:cursor-not-allowed disabled:opacity-35 ${active ? 'border-cobalt-200 bg-cobalt-50 text-cobalt-700 shadow-sm' : 'border-transparent text-ink-900/55 hover:border-ink-900/8 hover:bg-ink-900/[0.025]'}`}
              >
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${active ? 'bg-cobalt-500 text-white' : 'bg-ink-900/5 text-ink-900/45'}`}>
                  <Icon size={16} />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-bold">{item.label}</span>
                  <span className="mt-1 hidden text-xs text-ink-900/40 sm:block">{item.description}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-6">
        {tab === 'info' && <BasicInfoTab course={course} onCreated={handleCreated} onUpdated={setCourse} />}
        {tab === 'curriculum' && course && <CurriculumTab course={course} onUpdated={setCourse} />}
        {tab === 'quiz' && course && <QuizTab course={course} />}
        {tab === 'students' && course && <StudentsTab course={course} />}
        {tab === 'analytics' && course && <AnalyticsTab course={course} />}
      </div>
    </div>
  );
}
