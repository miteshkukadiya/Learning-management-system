import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiClock, FiCheckCircle, FiXCircle, FiAward } from 'react-icons/fi';
import Button from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Skeleton';
import { quizService } from '../../services/quizService';

function formatTime(seconds) {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0');
  const s = Math.floor(seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

export default function QuizPage() {
  const { courseId, quizId } = useParams();
  const [searchParams] = useSearchParams();
  const versionId = searchParams.get('version');
  const navigate = useNavigate();
  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [started, setStarted] = useState(false);
  const [answers, setAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const timerRef = useRef(null);

  useEffect(() => {
    (quizId
      ? (versionId ? quizService.getQuizByVersion(versionId, quizId) : quizService.getQuizById(quizId))
      : quizService.getQuizByCourse(courseId))
      .then((q) => {
        setQuiz(q);
        setTimeLeft(q.timeLimit * 60);
      })
      .catch(() => toast.error('No quiz is available for this course yet.'))
      .finally(() => setLoading(false));
  }, [courseId, quizId, versionId]);

  useEffect(() => {
    if (!started || result) return;
    timerRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(timerRef.current);
          submit(true);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, result]);

  const selectAnswer = (questionId, optionIndex) => {
    setAnswers((a) => ({ ...a, [questionId]: optionIndex }));
  };

  const submit = async (auto = false) => {
    if (submitting || result) return;
    setSubmitting(true);
    clearInterval(timerRef.current);
    try {
      const payload = Object.entries(answers).map(([questionId, selectedAnswer]) => ({
        questionId,
        selectedAnswer,
      }));
      const data = versionId
        ? await quizService.submitVersionQuiz(versionId, quiz._id, payload)
        : await quizService.submitQuiz(quiz._id, payload);
      setResult(data);
      if (auto) toast('Time\u2019s up — your quiz was submitted automatically.', { icon: '\u23f1\ufe0f' });
    } catch (err) {
      toast.error(err.message || 'Could not submit the quiz');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="container-page max-w-2xl py-16">
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  if (!quiz) {
    return (
      <div className="container-page flex min-h-[60vh] flex-col items-center justify-center text-center">
        <h1 className="font-display text-xl font-bold text-ink-900">No quiz available</h1>
        <p className="mt-2 text-sm text-ink-900/55">This course doesn't have a quiz yet.</p>
        <Link to={`/learn/${courseId}`} className="mt-5 text-sm font-semibold text-cobalt-600 hover:underline">
          Back to lessons
        </Link>
      </div>
    );
  }

  // Results screen
  if (result) {
    return (
      <div className="container-page max-w-2xl py-12">
        <div className={`rounded-2xl border p-8 text-center ${result.passed ? 'border-emerald-200 bg-emerald-50' : 'border-red-200 bg-red-50'}`}>
          <span className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${result.passed ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'}`}>
            {result.passed ? <FiAward size={28} /> : <FiXCircle size={28} />}
          </span>
          <h1 className="mt-4 font-display text-2xl font-bold text-ink-900">
            {result.passed ? 'You passed!' : 'Not quite there'}
          </h1>
          <p className="mt-1.5 text-sm text-ink-900/60">
            {result.correctCount} of {result.totalQuestions} correct — score {result.score}% (passing: {result.passingScore}%)
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to={`/learn/${courseId}`}>
              <Button variant="outline">Back to lessons</Button>
            </Link>
            {!result.passed && (
              <Button
                onClick={() => {
                  setResult(null);
                  setAnswers({});
                  setTimeLeft(quiz.timeLimit * 60);
                  setStarted(false);
                }}
              >
                Retake quiz
              </Button>
            )}
          </div>
        </div>

        <h2 className="mt-10 font-display text-lg font-bold text-ink-900">Review your answers</h2>
        <div className="mt-4 space-y-4">
          {result.results.map((r, idx) => (
            <div key={idx} className="rounded-2xl border border-ink-900/8 bg-white p-5">
              <p className="text-sm font-semibold text-ink-900">
                {idx + 1}. {r.question}
              </p>
              <div className="mt-3 space-y-2">
                {r.options.map((opt, i) => {
                  const isCorrectOpt = i === r.correctAnswer;
                  const isUserOpt = i === r.userAnswer;
                  return (
                    <div
                      key={i}
                      className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${
                        isCorrectOpt
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                          : isUserOpt
                          ? 'border-red-300 bg-red-50 text-red-700'
                          : 'border-ink-900/8 text-ink-900/60'
                      }`}
                    >
                      {isCorrectOpt ? (
                        <FiCheckCircle size={14} className="shrink-0" />
                      ) : isUserOpt ? (
                        <FiXCircle size={14} className="shrink-0" />
                      ) : (
                        <span className="h-3.5 w-3.5 shrink-0" />
                      )}
                      {opt}
                    </div>
                  );
                })}
              </div>
              {r.userAnswer === null && (
                <p className="mt-2 text-xs font-medium text-gold-600">You didn't answer this question.</p>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Intro screen
  if (!started) {
    return (
      <div className="container-page flex max-w-lg flex-col items-center py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-ink-900">{quiz.title}</h1>
        {quiz.description && <p className="mt-2 text-sm text-ink-900/55">{quiz.description}</p>}
        <div className="mt-6 grid w-full grid-cols-3 gap-3 text-sm">
          <div className="rounded-xl border border-ink-900/8 bg-white p-4">
            <p className="font-display text-lg font-bold text-ink-900">{quiz.questions.length}</p>
            <p className="text-xs text-ink-900/50">Questions</p>
          </div>
          <div className="rounded-xl border border-ink-900/8 bg-white p-4">
            <p className="font-display text-lg font-bold text-ink-900">{quiz.timeLimit}m</p>
            <p className="text-xs text-ink-900/50">Time limit</p>
          </div>
          <div className="rounded-xl border border-ink-900/8 bg-white p-4">
            <p className="font-display text-lg font-bold text-ink-900">{quiz.passingScore}%</p>
            <p className="text-xs text-ink-900/50">To pass</p>
          </div>
        </div>
        <Button className="mt-8" onClick={() => setStarted(true)}>
          Start quiz
        </Button>
        <Link to={`/learn/${courseId}`} className="mt-4 text-xs font-semibold text-ink-900/40 hover:text-ink-900/60">
          Not now
        </Link>
      </div>
    );
  }

  // In-progress screen
  const answeredCount = Object.keys(answers).length;

  return (
    <div className="container-page max-w-2xl py-10">
      <div className="sticky top-4 z-10 mb-6 flex items-center justify-between rounded-xl border border-ink-900/8 bg-white/90 px-4 py-3 shadow-card backdrop-blur">
        <span className="text-sm font-medium text-ink-900/60">{answeredCount}/{quiz.questions.length} answered</span>
        <span className={`flex items-center gap-1.5 text-sm font-bold ${timeLeft < 30 ? 'text-red-500' : 'text-ink-900'}`}>
          <FiClock size={15} /> {formatTime(timeLeft)}
        </span>
      </div>
      <p className="mb-4 text-xs text-ink-900/40">
        Leaving this page won't save your progress — your timer keeps running until you submit.
      </p>

      <div className="space-y-5">
        {quiz.questions.map((q, idx) => (
          <div key={q._id} className="rounded-2xl border border-ink-900/8 bg-white p-5">
            <p className="text-sm font-semibold text-ink-900">
              {idx + 1}. {q.question}
            </p>
            <div className="mt-3 space-y-2">
              {q.options.map((opt, i) => (
                <label
                  key={i}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm transition-colors ${
                    answers[q._id] === i ? 'border-cobalt-400 bg-cobalt-50 text-cobalt-700' : 'border-ink-900/10 hover:bg-ink-900/[0.02]'
                  }`}
                >
                  <input
                    type="radio"
                    name={q._id}
                    checked={answers[q._id] === i}
                    onChange={() => selectAnswer(q._id, i)}
                    className="h-4 w-4 text-cobalt-500 focus:ring-cobalt-500"
                  />
                  {opt}
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>

      <Button className="mt-6 w-full" onClick={() => submit(false)} loading={submitting}>
        Submit quiz
      </Button>
    </div>
  );
}
