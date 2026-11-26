import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { FiPlus, FiTrash2, FiHelpCircle } from 'react-icons/fi';
import Button from '../ui/Button';
import Input from '../ui/Input';
import EmptyState from '../ui/EmptyState';
import { Skeleton } from '../ui/Skeleton';
import { quizService } from '../../services/quizService';

function emptyQuestion() {
  return { question: '', options: ['', '', '', ''], correctAnswer: 0 };
}

export default function QuizTab({ course }) {
  const [quiz, setQuiz] = useState(null);
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [passingScore, setPassingScore] = useState(70);
  const [timeLimit, setTimeLimit] = useState(30);
  const [placement, setPlacement] = useState('end');
  const [afterLesson, setAfterLesson] = useState('');
  const [questions, setQuestions] = useState([emptyQuestion()]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    quizService
      .getMyQuizzes()
      .then((quizzes) => {
        const foundQuizzes = quizzes.filter((q) => q.course?._id === course._id);
        setQuizzes(foundQuizzes);
        const found = foundQuizzes[0];
        if (found) {
          setQuiz(found);
          setTitle(found.title);
          setDescription(found.description || '');
          setPassingScore(found.passingScore);
          setTimeLimit(found.timeLimit);
          setPlacement(found.placement || 'end');
          setAfterLesson(found.afterLesson || '');
          setQuestions(found.questions.map((q) => ({ ...q })));
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [course._id]);

  const startCreate = () => {
    setQuiz(null);
    setTitle('');
    setDescription('');
    setPassingScore(70);
    setTimeLimit(30);
    setPlacement('end');
    setAfterLesson('');
    setQuestions([emptyQuestion()]);
    setEditing(true);
  };

  const updateQuestion = (idx, patch) => {
    setQuestions((qs) => qs.map((q, i) => (i === idx ? { ...q, ...patch } : q)));
  };
  const updateOption = (qIdx, optIdx, value) => {
    setQuestions((qs) =>
      qs.map((q, i) => (i === qIdx ? { ...q, options: q.options.map((o, j) => (j === optIdx ? value : o)) } : q))
    );
  };
  const addQuestion = () => setQuestions((qs) => [...qs, emptyQuestion()]);
  const removeQuestion = (idx) => setQuestions((qs) => qs.filter((_, i) => i !== idx));

  const validate = () => {
    if (!title.trim()) return 'Give the quiz a title';
    if (questions.length === 0) return 'Add at least one question';
    if (placement === 'after_content' && !afterLesson) return 'Select the content after which the quiz should appear';
    for (const q of questions) {
      if (!q.question.trim()) return 'Every question needs text';
      if (q.options.some((o) => !o.trim())) return 'Every option needs text';
    }
    return null;
  };

  const save = async () => {
    const error = validate();
    if (error) return toast.error(error);
    setSaving(true);
    const payload = {
      title,
      description,
      passingScore: Number(passingScore),
      timeLimit: Number(timeLimit),
      questions,
      placement,
      afterLesson: placement === 'after_content' ? afterLesson : null,
    };
    try {
      const saved = quiz ? await quizService.updateQuiz(quiz._id, payload) : await quizService.createQuiz(course._id, payload);
      const savedWithCourse = { ...saved, course: { _id: course._id, title: course.title } };
      setQuiz(savedWithCourse);
      setQuizzes((items) => quiz
        ? items.map((item) => (item._id === saved._id ? savedWithCourse : item))
        : [...items, savedWithCourse]);
      setEditing(false);
      toast.success(quiz ? 'Quiz updated' : 'Quiz created');
    } catch (err) {
      toast.error(err.message || 'Could not save the quiz');
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!quiz) return;
    try {
      await quizService.deleteQuiz(quiz._id);
      setQuiz(null);
      setQuizzes((items) => items.filter((item) => item._id !== quiz._id));
      toast.success('Quiz deleted');
    } catch (err) {
      toast.error(err.message || 'Could not delete quiz');
    }
  };

  if (loading) return <Skeleton className="h-64 w-full" />;

  if (!editing) {
    if (quizzes.length === 0) {
      return (
        <EmptyState
          icon={FiHelpCircle}
          title="No quiz for this course yet"
          description="Add a quiz to test what students learned."
          action={<Button size="sm" onClick={startCreate}>Create a quiz</Button>}
        />
      );
    }
    return (
      <div>
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-ink-900">Course quizzes</h2>
          <Button size="sm" onClick={startCreate}><FiPlus size={14} /> Add quiz</Button>
        </div>
        {quizzes.length > 1 && (
          <div className="mb-5 grid gap-2 sm:grid-cols-2">
            {quizzes.map((item) => (
              <button
                key={item._id}
                onClick={() => {
                  setQuiz(item);
                  setTitle(item.title);
                  setDescription(item.description || '');
                  setPassingScore(item.passingScore);
                  setTimeLimit(item.timeLimit);
                  setPlacement(item.placement || 'end');
                  setAfterLesson(item.afterLesson || '');
                  setQuestions(item.questions.map((q) => ({ ...q })));
                }}
                className={`rounded-lg border p-3 text-left text-sm ${quiz?._id === item._id ? 'border-cobalt-400 bg-cobalt-50' : 'border-ink-900/10'}`}
              >
                <span className="block font-semibold text-ink-900">{item.title}</span>
                <span className="text-xs text-ink-900/50">{item.placement === 'after_content' ? 'After specific content' : 'End of course'}</span>
              </button>
            ))}
          </div>
        )}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-ink-900">{quiz.title}</h2>
            <p className="text-sm text-ink-900/50">{quiz.questions.length} questions · {quiz.timeLimit}m · pass at {quiz.passingScore}%</p>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => setEditing(true)}>Edit</Button>
            <Button size="sm" variant="danger" onClick={remove}><FiTrash2 size={14} /></Button>
          </div>
        </div>
        <div className="mt-5 space-y-3">
          {quiz.questions.map((q, idx) => (
            <div key={idx} className="rounded-xl border border-ink-900/8 bg-white p-4">
              <p className="text-sm font-semibold text-ink-900">{idx + 1}. {q.question}</p>
              <ul className="mt-2 space-y-1 text-sm text-ink-900/60">
                {q.options.map((opt, i) => (
                  <li key={i} className={i === q.correctAnswer ? 'font-semibold text-emerald-600' : ''}>
                    {String.fromCharCode(65 + i)}. {opt}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl">
      <h2 className="font-display text-lg font-bold text-ink-900">{quiz ? 'Edit quiz' : 'Create a quiz'}</h2>

      <div className="mt-4 space-y-4">
        <Input label="Quiz title" value={title} onChange={(e) => setTitle(e.target.value)} />
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-ink-900">Description (optional)</span>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-xl border border-ink-900/15 bg-white px-4 py-2.5 text-sm outline-none focus:border-cobalt-500"
          />
        </label>
        <div className="grid grid-cols-2 gap-4">
          <Input label="Passing score (%)" type="number" min={0} max={100} value={passingScore} onChange={(e) => setPassingScore(e.target.value)} />
          <Input label="Time limit (minutes)" type="number" min={1} value={timeLimit} onChange={(e) => setTimeLimit(e.target.value)} />
        </div>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-ink-900">Quiz placement</span>
          <select value={placement} onChange={(e) => setPlacement(e.target.value)} className="w-full rounded-xl border border-ink-900/15 bg-white px-4 py-2.5 text-sm outline-none focus:border-cobalt-500">
            <option value="end">End of Course</option>
            <option value="after_content">After Specific Content</option>
          </select>
        </label>
        {placement === 'after_content' && (
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-ink-900">Content</span>
            <select value={afterLesson} onChange={(e) => setAfterLesson(e.target.value)} className="w-full rounded-xl border border-ink-900/15 bg-white px-4 py-2.5 text-sm outline-none focus:border-cobalt-500">
              <option value="">Select content</option>
              {course.lessons.map((lesson, index) => <option key={lesson._id} value={lesson._id}>{index + 1}. {lesson.title}</option>)}
            </select>
          </label>
        )}
      </div>

      <div className="mt-6 space-y-4">
        {questions.map((q, qIdx) => (
          <div key={qIdx} className="rounded-xl border border-ink-900/8 bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-ink-900/45">Question {qIdx + 1}</span>
              {questions.length > 1 && (
                <button onClick={() => removeQuestion(qIdx)} className="text-red-400 hover:text-red-600">
                  <FiTrash2 size={14} />
                </button>
              )}
            </div>
            <input
              value={q.question}
              onChange={(e) => updateQuestion(qIdx, { question: e.target.value })}
              placeholder="Question text"
              className="mt-2 w-full rounded-lg border border-ink-900/15 px-3 py-2 text-sm outline-none focus:border-cobalt-500"
            />
            <div className="mt-3 space-y-2">
              {q.options.map((opt, optIdx) => (
                <label key={optIdx} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name={`correct-${qIdx}`}
                    checked={q.correctAnswer === optIdx}
                    onChange={() => updateQuestion(qIdx, { correctAnswer: optIdx })}
                    className="h-4 w-4 text-cobalt-500"
                  />
                  <input
                    value={opt}
                    onChange={(e) => updateOption(qIdx, optIdx, e.target.value)}
                    placeholder={`Option ${optIdx + 1}`}
                    className="flex-1 rounded-lg border border-ink-900/15 px-3 py-1.5 text-sm outline-none focus:border-cobalt-500"
                  />
                </label>
              ))}
            </div>
            <p className="mt-1.5 text-xs text-ink-900/40">Select the radio next to the correct option.</p>
          </div>
        ))}
      </div>

      <Button variant="outline" size="sm" className="mt-3" onClick={addQuestion}>
        <FiPlus size={14} /> Add question
      </Button>

      <div className="mt-6 flex gap-2">
        <Button variant="outline" onClick={() => setEditing(false)}>Cancel</Button>
        <Button onClick={save} loading={saving}>Save quiz</Button>
      </div>
    </div>
  );
}
