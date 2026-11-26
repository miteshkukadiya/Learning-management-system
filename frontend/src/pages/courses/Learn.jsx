import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  FiCheckCircle,
  FiCircle,
  FiChevronLeft,
  FiChevronRight,
  FiMenu,
  FiX,
  FiAward,
  FiHelpCircle,
  FiFileText,
} from 'react-icons/fi';
import ProgressRing from '../../components/ui/ProgressRing';
import Button from '../../components/ui/Button';
import { courseService } from '../../services/courseService';
import { enrollmentService } from '../../services/enrollmentService';
import { quizService } from '../../services/quizService';
import { certificateService } from '../../services/certificateService';
import { discussionService } from '../../services/discussionService';
import { useAuth } from '../../hooks/useAuth';
import { ROLES } from '../../constants';
import { formatDate, initials } from '../../utils/formatters';

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];
const notesKey = (courseId, lessonId) => `learnhub_notes:${courseId}:${lessonId}`;

export default function Learn() {
  const { courseId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const videoRef = useRef(null);

  const [course, setCourse] = useState(null);
  const [enrollment, setEnrollment] = useState(null);
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [notes, setNotes] = useState('');
  const [notesSaved, setNotesSaved] = useState(true);
  const [claimingCert, setClaimingCert] = useState(false);
  const [discussions, setDiscussions] = useState([]);
  const [discussionLoading, setDiscussionLoading] = useState(false);
  const [discussionError, setDiscussionError] = useState('');
  const [questionText, setQuestionText] = useState('');
  const [postingQuestion, setPostingQuestion] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState({});

  useEffect(() => {
    let ignore = false;
    async function load() {
      setLoading(true);
      try {
        const courseData = await courseService.getCourse(courseId);
        if (ignore) return;

        const isOwnCourse = user?._id === courseData.instructor?._id;
        let enrollmentData = null;
        if (isOwnCourse) {
          setCourse(courseData);
          setEnrollment(null);
        } else {
          enrollmentData = await enrollmentService.getEnrollmentByCourse(courseId).catch(() => null);
          if (!enrollmentData) {
            toast.error('Enroll in this course to access the player.');
            navigate(`/courses/${courseId}`, { replace: true });
            return;
          }
          if (ignore) return;
          setCourse(enrollmentData.course || courseData);
          setEnrollment(enrollmentData);
        }

        const versionId = enrollmentData?.courseVersion?._id || enrollmentData?.courseVersion || null;
        (versionId ? quizService.getQuizzesByVersion(versionId) : quizService.getQuizzesByCourse(courseId))
          .then((items) => !ignore && setQuizzes(items))
          .catch(() => !ignore && setQuizzes([]));
      } catch (err) {
        toast.error('Could not load this course.');
      } finally {
        if (!ignore) setLoading(false);
      }
    }
    load();
    return () => {
      ignore = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId]);

  const lessons = course?.lessons || [];
  const completedIds = enrollment?.completedLessons?.map(String) || [];

  const currentLesson = useMemo(() => {
    const requested = searchParams.get('lesson');
    if (requested) {
      const found = lessons.find((l) => l._id === requested);
      if (found) return found;
    }
    // Resume: first incomplete lesson, else the first lesson.
    const firstIncomplete = lessons.find((l) => !completedIds.includes(l._id));
    return firstIncomplete || lessons[0];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessons, searchParams.get('lesson')]);

  useEffect(() => {
    let ignore = false;

    async function loadDiscussions() {
      if (!course || !currentLesson) {
        return;
      }

      const isOwnCourse = user?._id === course.instructor?._id;
      const canViewDiscussions = !!enrollment || isOwnCourse || user?.role === ROLES.ADMIN;

      if (!canViewDiscussions) {
        setDiscussions([]);
        setDiscussionError('');
        return;
      }

      setDiscussionLoading(true);
      setDiscussionError('');

      try {
        const data = await discussionService.getLessonDiscussions(courseId, currentLesson._id);
        if (ignore) return;
        setDiscussions(data.discussions || []);
      } catch (err) {
        if (!ignore) {
          setDiscussions([]);
          setDiscussionError(err.message || 'Could not load lesson discussions');
        }
      } finally {
        if (!ignore) {
          setDiscussionLoading(false);
        }
      }
    }

    loadDiscussions();

    return () => {
      ignore = true;
    };
  }, [course, currentLesson, enrollment, user, courseId]);

  useEffect(() => {
    if (!currentLesson) return;
    const saved = localStorage.getItem(notesKey(courseId, currentLesson._id)) || '';
    setNotes(saved);
    setNotesSaved(true);
    setSpeed(1);
  }, [currentLesson, courseId]);

  useEffect(() => {
    if (videoRef.current) videoRef.current.playbackRate = speed;
  }, [speed, currentLesson]);

  const selectLesson = (lessonId) => {
    setSearchParams({ lesson: lessonId });
    setSidebarOpen(false);
  };

  const currentIndex = lessons.findIndex((l) => l._id === currentLesson?._id);
  const isCompleted = currentLesson && completedIds.includes(currentLesson._id);
  const progress = enrollment?.progress ?? (course ? 100 : 0);
  const isOwnCourse = user?._id && course?.instructor?._id === user._id;
  const canAskQuestion = !!enrollment && user?.role === ROLES.STUDENT && !isOwnCourse;
  const canReplyTo = (discussion) =>
    user?._id && (discussion?.askedBy?._id === user._id || course?.instructor?._id === user._id);
  const quizzesAfter = (lessonId) => quizzes.filter((quiz) => quiz.placement === 'after_content' && quiz.afterLesson === lessonId);
  const endQuizzes = quizzes.filter((quiz) => quiz.placement !== 'after_content');

  const toggleComplete = async (completed) => {
    if (!enrollment) return; // instructor previewing own course
    try {
      const updated = await enrollmentService.updateProgress(courseId, currentLesson._id, completed);
      setEnrollment(updated);
      if (completed) toast.success('Lesson marked complete');
    } catch (err) {
      toast.error(err.message || 'Could not update progress');
    }
  };

  const goToLesson = (direction) => {
    const next = lessons[currentIndex + direction];
    if (next) selectLesson(next._id);
  };

  const handleVideoEnded = async () => {
    if (enrollment && !isCompleted) {
      await toggleComplete(true);
    }
    const next = lessons[currentIndex + 1];
    if (next) {
      setTimeout(() => selectLesson(next._id), 800);
    }
  };

  const claimCertificate = async () => {
    setClaimingCert(true);
    try {
      const cert = await certificateService.generate(courseId);
      toast.success('Certificate generated!');
      navigate(`/certificates/${cert._id}`);
    } catch (err) {
      // A 400 here usually means the certificate already exists — the backend
      // sends it back alongside the error, so just navigate to it.
      const existing = err.data?.data;
      if (existing?._id) {
        navigate(`/certificates/${existing._id}`);
        return;
      }
      toast.error(err.message || 'Could not generate your certificate');
    } finally {
      setClaimingCert(false);
    }
  };

  const saveNotes = (value) => {
    setNotes(value);
    setNotesSaved(false);
    clearTimeout(saveNotes._t);
    saveNotes._t = setTimeout(() => {
      localStorage.setItem(notesKey(courseId, currentLesson._id), value);
      setNotesSaved(true);
    }, 600);
  };

  const postQuestion = async () => {
    if (!questionText.trim() || !currentLesson) return;

    setPostingQuestion(true);
    try {
      const saved = await discussionService.createQuestion(courseId, currentLesson._id, questionText);
      setDiscussions((prev) => [saved, ...prev]);
      setQuestionText('');
      toast.success('Question posted');
    } catch (err) {
      toast.error(err.message || 'Could not post your question');
    } finally {
      setPostingQuestion(false);
    }
  };

  const postReply = async (discussionId) => {
    const reply = (replyDrafts[discussionId] || '').trim();
    if (!reply) return;

    setReplyDrafts((prev) => ({ ...prev, [discussionId]: '' }));
    try {
      const updated = await discussionService.replyToQuestion(discussionId, reply);
      setDiscussions((prev) => prev.map((item) => (item._id === updated._id ? updated : item)));
      toast.success('Reply posted');
    } catch (err) {
      setReplyDrafts((prev) => ({ ...prev, [discussionId]: reply }));
      toast.error(err.message || 'Could not post your reply');
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ink-950">
        <span className="h-8 w-8 animate-spin rounded-full border-2 border-white/30 border-t-white" />
      </div>
    );
  }

  if (!course || !currentLesson) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-ink-950 text-white">
        <p>This course doesn't have any lessons yet.</p>
        <Link to={`/courses/${courseId}`} className="text-cobalt-300 hover:underline">
          Back to course page
        </Link>
      </div>
    );
  }

  const Sidebar = (
    <div className="flex h-full w-full flex-col bg-white">
      <div className="flex items-center justify-between border-b border-ink-900/8 px-4 py-4">
        <div className="flex items-center gap-3">
          <ProgressRing value={progress} size={40} stroke={4} />
          <div className="min-w-0">
            <p className="line-clamp-1 text-sm font-semibold text-ink-900">{course.title}</p>
            <p className="text-xs font-medium text-ink-900/45">{completedIds.length} of {lessons.length} lessons complete</p>
          </div>
        </div>
        <button onClick={() => setSidebarOpen(false)} className="text-ink-900/50 lg:hidden">
          <FiX size={20} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-2 py-2">
        {lessons.map((lesson, idx) => (
          <div key={lesson._id}>
            <button
              onClick={() => selectLesson(lesson._id)}
              className={`mb-1 flex w-full items-start gap-3 rounded-xl px-3 py-3.5 text-left transition-colors ${
                lesson._id === currentLesson._id ? 'bg-cobalt-50 ring-1 ring-cobalt-100' : 'hover:bg-ink-900/[0.03]' 
              }`}
            >
            {completedIds.includes(lesson._id) ? (
              <FiCheckCircle className="mt-0.5 shrink-0 text-emerald-500" size={17} />
            ) : (
              <FiCircle className="mt-0.5 shrink-0 text-ink-900/25" size={17} />
            )}
            <span className="min-w-0 flex-1">
              <span
                className={`block text-sm leading-snug ${
                  lesson._id === currentLesson._id ? 'font-semibold text-cobalt-700' : 'text-ink-900/80'
                }`}
              >
                {idx + 1}. {lesson.title}
              </span>
              <span className="mt-1 block text-xs text-ink-900/40">{lesson.duration}</span>
            </span>
            </button>
            {quizzesAfter(lesson._id).map((quiz) => (
              <Link key={quiz._id} to={`/learn/${courseId}/quiz/${quiz._id}${enrollment?.courseVersion ? `?version=${enrollment.courseVersion._id || enrollment.courseVersion}` : ''}`} className="mx-1 mb-2 flex items-center gap-3 rounded-xl border border-cobalt-100 bg-cobalt-50/60 px-3 py-3 text-sm font-medium text-cobalt-700">
                <FiHelpCircle size={17} /> Quiz: {quiz.title}
              </Link>
            ))}
          </div>
        ))}
        {endQuizzes.map((quiz) => (
          <Link key={quiz._id} to={`/learn/${courseId}/quiz/${quiz._id}${enrollment?.courseVersion ? `?version=${enrollment.courseVersion._id || enrollment.courseVersion}` : ''}`} className="mx-3 mb-2 flex items-center gap-3 rounded-xl border border-cobalt-100 bg-cobalt-50/60 px-3 py-3 text-sm font-medium text-cobalt-700">
            <FiHelpCircle size={17} /> Quiz: {quiz.title}
          </Link>
        ))}
      </div>

      {enrollment && (
        <div className="border-t border-ink-900/8 p-4">
          {progress >= 100 ? (
            <div className="space-y-2">
              <Button variant="gold" className="w-full" size="sm" onClick={claimCertificate} loading={claimingCert}>
                <FiAward size={15} /> Get certificate
              </Button>
              {endQuizzes[0] && (
                <Link to={`/learn/${courseId}/quiz/${endQuizzes[0]._id}`}>
                  <Button variant="outline" className="w-full" size="sm">
                    <FiHelpCircle size={15} /> Take the quiz
                  </Button>
                </Link>
              )}
            </div>
          ) : (
            endQuizzes[0] && (
              <Link to={`/learn/${courseId}/quiz/${endQuizzes[0]._id}`}>
                <Button variant="outline" className="w-full" size="sm">
                  <FiHelpCircle size={15} /> Take the quiz
                </Button>
              </Link>
            )
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-ink-950 lg:h-screen lg:flex-row lg:overflow-hidden">
      {/* Video + lesson workspace */}
      <div className="learner-scrollbar flex min-w-0 flex-1 flex-col lg:h-screen lg:overflow-y-auto">
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3 text-white sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button onClick={() => setSidebarOpen(true)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 text-white/70 lg:hidden">
              <FiMenu size={18} />
            </button>
            <Link to={`/courses/${courseId}`} className="truncate text-sm text-white/55 hover:text-white">
              &larr; <span className="hidden sm:inline">Exit to course page</span>
            </Link>
          </div>
          <span className="hidden rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/55 sm:block">
            Lesson {currentIndex + 1} of {lessons.length}
          </span>
        </div>

        <div className="bg-black px-0 py-0 sm:px-4 sm:pt-4 lg:px-6 lg:pt-5">
          <div className="mx-auto aspect-video w-full max-w-5xl overflow-hidden bg-black shadow-glass sm:rounded-xl">
            <video
              ref={videoRef}
              key={currentLesson._id}
              src={currentLesson.videoUrl}
              controls
              autoPlay={false}
              onEnded={handleVideoEnded}
              className="h-full w-full object-contain"
            />
          </div>
        </div>

        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div>
            <h1 className="font-display text-lg font-semibold text-white">
              {currentIndex + 1}. {currentLesson.title}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs text-white outline-none"
            >
              {SPEEDS.map((s) => (
                <option key={s} value={s} className="text-ink-900">
                  {s}x
                </option>
              ))}
            </select>
            <button
              onClick={() => goToLesson(-1)}
              disabled={currentIndex <= 0}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 text-white/70 disabled:opacity-30"
            >
              <FiChevronLeft size={15} />
            </button>
            <button
              onClick={() => goToLesson(1)}
              disabled={currentIndex >= lessons.length - 1}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 text-white/70 disabled:opacity-30"
            >
              <FiChevronRight size={15} />
            </button>
            {enrollment && (
              <Button size="sm" variant={isCompleted ? 'outline' : 'primary'} onClick={() => toggleComplete(!isCompleted)}>
                <FiCheckCircle size={14} /> {isCompleted ? 'Completed' : 'Mark complete'}
              </Button>
            )}
          </div>
        </div>

        <div className="mx-auto grid w-full max-w-5xl grid-cols-1 gap-4 px-4 pb-5 sm:px-6 lg:grid-cols-[1fr_220px]">
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 sm:p-5">
            <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-white">
              <FiFileText size={14} /> About this lesson
            </h2>
            <p className="text-sm leading-relaxed text-white/60">
              {currentLesson.description || 'No description provided for this lesson.'}
            </p>
          </div>
          {enrollment && (
            <button
              onClick={() => toggleComplete(!isCompleted)}
              className={`flex min-h-20 items-center justify-between rounded-2xl border p-4 text-left transition ${isCompleted ? 'border-emerald-400/30 bg-emerald-400/10' : 'border-white/10 bg-white/[0.04] hover:border-cobalt-400/50'}`}
            >
              <span>
                <span className="block text-xs uppercase tracking-wide text-white/45">Lesson status</span>
                <span className="mt-1 block text-sm font-semibold text-white">{isCompleted ? 'Completed' : 'Mark complete'}</span>
              </span>
              <FiCheckCircle size={22} className={isCompleted ? 'text-emerald-400' : 'text-white/35'} />
            </button>
          )}
        </div>

        <div id="lesson-qa" className="mx-auto w-full max-w-5xl border-t border-white/10 px-4 py-5 text-white sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold">Lesson Q&A</h2>
              <p className="mt-1 text-sm text-white/55">
                Ask about this lesson. Only enrolled students can post questions, and only you and the instructor
                can reply to your thread.
              </p>
            </div>
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/60">
              {discussions.length} thread{discussions.length === 1 ? '' : 's'}
            </span>
          </div>

          {canAskQuestion && (
            <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-4">
              <label className="block text-sm font-medium text-white/80">Post a question</label>
              <textarea
                rows={3}
                value={questionText}
                onChange={(e) => setQuestionText(e.target.value)}
                maxLength={1000}
                placeholder="Ask something about this lecture..."
                className="mt-2 w-full rounded-xl border border-white/10 bg-white/5 p-3 text-sm text-white outline-none placeholder:text-white/30 focus:border-cobalt-400"
              />
              <div className="mt-3 flex items-center justify-between gap-3">
                <p className="text-xs text-white/35">Questions stay attached to this lesson only.</p>
                <Button size="sm" onClick={postQuestion} loading={postingQuestion} disabled={!questionText.trim()}>
                  Post question
                </Button>
              </div>
            </div>
          )}

          {!canAskQuestion && enrollment && user?.role === ROLES.INSTRUCTOR && (
            <p className="mt-4 rounded-2xl border border-dashed border-white/10 bg-white/5 p-4 text-sm text-white/55">
              Instructor preview mode. Open a student account to post questions in this lesson.
            </p>
          )}

          {discussionLoading ? (
            <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-white/50">
              Loading lesson discussions...
            </div>
          ) : discussionError ? (
            <div className="mt-4 rounded-2xl border border-red-400/30 bg-red-500/10 p-4 text-sm text-red-100">
              {discussionError}
            </div>
          ) : discussions.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-white/50">
              No questions yet for this lesson.
            </div>
          ) : (
            <div className="learner-scrollbar mt-4 max-h-[430px] space-y-4 overflow-y-auto pr-1">
              {discussions.map((discussion) => {
                const canReply = canReplyTo(discussion);
                return (
                  <div key={discussion._id} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-bold text-white">
                          {initials(discussion.askedBy?.name)}
                        </span>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold text-white">{discussion.askedBy?.name || 'Student'}</p>
                            <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] uppercase tracking-wide text-white/55">
                              Question
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-white/35">{formatDate(discussion.createdAt)}</p>
                        </div>
                      </div>
                    </div>

                    {canReply && (
                      <p className="mt-2 text-xs font-medium text-cobalt-200/90">
                        {user?.role === ROLES.INSTRUCTOR
                          ? 'You can reply as the instructor.'
                          : 'You can reply to your own question.'}
                      </p>
                    )}

                    <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-white/80">
                      {discussion.question}
                    </p>

                    <div className="mt-4 space-y-3 border-t border-white/10 pt-4">
                      <div className="learner-scrollbar max-h-40 space-y-3 overflow-y-auto pr-1">
                      {discussion.replies?.length > 0 ? (
                        discussion.replies.map((reply, index) => {
                          const isInstructorReply = reply.repliedBy?._id === course?.instructor?._id;
                          const isMyReply = reply.repliedBy?._id === user?._id;
                          return (
                            <div key={`${reply._id || index}`} className="flex items-start gap-3 rounded-xl bg-black/20 p-3">
                              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-[11px] font-bold text-white">
                                {initials(reply.repliedBy?.name)}
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <p className="text-sm font-semibold text-white">
                                    {isMyReply ? 'You' : reply.repliedBy?.name || 'Reply'}
                                  </p>
                                  <span className="text-[11px] uppercase tracking-wide text-white/45">
                                    {isInstructorReply ? 'Instructor' : 'Student'}
                                  </span>
                                </div>
                                <p className="mt-1 text-xs text-white/35">{formatDate(reply.createdAt)}</p>
                                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-white/75">
                                  {reply.body}
                                </p>
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        <p className="text-sm text-white/45">No replies yet.</p>
                      )}
                      </div>

                      {canReply && (
                        <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                          <textarea
                            rows={2}
                            value={replyDrafts[discussion._id] || ''}
                            onChange={(e) =>
                              setReplyDrafts((prev) => ({ ...prev, [discussion._id]: e.target.value }))
                            }
                            maxLength={1000}
                            placeholder={
                              user?.role === ROLES.INSTRUCTOR
                                ? 'Reply to the student from here...'
                                : 'Write your reply...'
                            }
                            className="w-full rounded-lg border border-white/10 bg-white/5 p-2.5 text-sm text-white outline-none placeholder:text-white/30 focus:border-cobalt-400"
                          />
                          <div className="mt-3 flex items-center justify-end gap-2">
                            <Button size="sm" onClick={() => postReply(discussion._id)}>
                              Send reply
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Desktop sidebar */}
      <div className="hidden w-[360px] shrink-0 border-l border-white/10 lg:block">{Sidebar}</div>

      {/* Mobile sidebar drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <div className="relative ml-auto h-full w-[360px] max-w-[85vw]">{Sidebar}</div>
        </div>
      )}
    </div>
  );
}
