import { useState } from 'react';
import toast from 'react-hot-toast';
import { FiPlus, FiEdit2, FiTrash2, FiUploadCloud, FiPlayCircle, FiX } from 'react-icons/fi';
import Button from '../ui/Button';
import Input from '../ui/Input';
import { courseService } from '../../services/courseService';

const PLACEHOLDER_VIDEO_MARKER = 'pending-upload';

function LessonModal({ courseId, lesson, onClose, onSaved }) {
  const isEdit = !!lesson;
  const [title, setTitle] = useState(lesson?.title || '');
  const [description, setDescription] = useState(lesson?.description || '');
  const [duration, setDuration] = useState(lesson?.duration || '');
  const [videoFile, setVideoFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState(0);

  const submit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return toast.error('Give this lecture a title');
    if (!isEdit && !videoFile) return toast.error('Upload a video for this lecture');

    setSaving(true);
    try {
      let updatedCourse;
      if (!isEdit) {
        updatedCourse = await courseService.addLesson(courseId, {
          title,
          description,
          duration: duration || '0:00',
          videoUrl: PLACEHOLDER_VIDEO_MARKER,
        });
        const newLesson = updatedCourse.lessons[updatedCourse.lessons.length - 1];
        updatedCourse = await courseService.uploadLessonVideo(courseId, newLesson._id, videoFile, (evt) => {
          setProgress(Math.round((evt.loaded / evt.total) * 100));
        });
      } else {
        updatedCourse = await courseService.updateLesson(courseId, lesson._id, { title, description, duration: duration || lesson.duration });
        if (videoFile) {
          updatedCourse = await courseService.uploadLessonVideo(courseId, lesson._id, videoFile, (evt) => {
            setProgress(Math.round((evt.loaded / evt.total) * 100));
          });
        }
      }
      toast.success(isEdit ? 'Lecture updated' : 'Lecture added');
      onSaved(updatedCourse);
    } catch (err) {
      toast.error(err.message || 'Could not save this lecture');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-lg font-bold text-ink-900">{isEdit ? 'Edit lecture' : 'Add lecture'}</h3>
          <button onClick={onClose}><FiX size={20} className="text-ink-900/50" /></button>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <Input label="Lecture title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Introduction to hooks" />
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-ink-900">Description (optional)</span>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-ink-900/15 bg-white px-4 py-2.5 text-sm outline-none focus:border-cobalt-500"
            />
          </label>
          <Input label="Duration (e.g. 12:34)" value={duration} onChange={(e) => setDuration(e.target.value)} placeholder="0:00" />

          <div>
            <span className="mb-1.5 block text-sm font-medium text-ink-900">
              {isEdit ? 'Replace video (optional)' : 'Lecture video'}
            </span>
            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-ink-900/20 p-4 hover:border-cobalt-400">
              <FiUploadCloud size={20} className="text-cobalt-500" />
              <span className="text-sm text-ink-900/70">{videoFile ? videoFile.name : 'Choose a video file'}</span>
              <input type="file" accept="video/*" className="hidden" onChange={(e) => setVideoFile(e.target.files?.[0] || null)} />
            </label>
            {saving && videoFile && (
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-ink-900/10">
                <div className="h-full bg-cobalt-500 transition-all" style={{ width: `${progress}%` }} />
              </div>
            )}
          </div>

          <div className="flex gap-2 pt-2">
            <Button type="button" variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
            <Button type="submit" className="flex-1" loading={saving}>{isEdit ? 'Save' : 'Add lecture'}</Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function CurriculumTab({ course, onUpdated }) {
  const [modal, setModal] = useState(null); // null | 'new' | lesson object
  const [confirmDelete, setConfirmDelete] = useState(null);

  const doDelete = async (lesson) => {
    try {
      const updated = await courseService.deleteLesson(course._id, lesson._id);
      onUpdated(updated);
      toast.success('Lecture deleted');
    } catch (err) {
      toast.error(err.message || 'Could not delete lecture');
    } finally {
      setConfirmDelete(null);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-lg font-bold text-ink-900">Curriculum</h2>
          <p className="text-sm text-ink-900/50">{course.lessons.length} lectures · {course.totalDuration} total</p>
        </div>
        <Button size="sm" onClick={() => setModal('new')}><FiPlus size={14} /> Add lecture</Button>
      </div>

      <div className="mt-5 divide-y divide-ink-900/8 overflow-hidden rounded-2xl border border-ink-900/8 bg-white">
        {course.lessons.length === 0 ? (
          <p className="p-8 text-center text-sm text-ink-900/50">No lectures yet. Add your first one.</p>
        ) : (
          course.lessons.map((lesson, idx) => (
            <div key={lesson._id} className="flex items-center gap-3 px-5 py-3.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ink-900/5 text-xs font-bold text-ink-900/50">
                {idx + 1}
              </span>
              <FiPlayCircle className="shrink-0 text-cobalt-500" size={17} />
              <div className="min-w-0 flex-1">
                <p className="line-clamp-1 text-sm font-semibold text-ink-900">{lesson.title}</p>
                <p className="text-xs text-ink-900/45">{lesson.duration}</p>
              </div>
              <button onClick={() => setModal(lesson)} aria-label="Edit lecture" className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-900/50 hover:bg-ink-900/5 hover:text-ink-900">
                <FiEdit2 size={15} />
              </button>
              <button onClick={() => setConfirmDelete(lesson)} aria-label="Delete lecture" className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-900/50 hover:bg-red-50 hover:text-red-500">
                <FiTrash2 size={15} />
              </button>
            </div>
          ))
        )}
      </div>

      {modal && (
        <LessonModal
          courseId={course._id}
          lesson={modal === 'new' ? null : modal}
          onClose={() => setModal(null)}
          onSaved={(updated) => {
            onUpdated(updated);
            setModal(null);
          }}
        />
      )}

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6">
            <h3 className="font-display text-lg font-bold text-ink-900">Delete this lecture?</h3>
            <p className="mt-2 text-sm text-ink-900/55">"{confirmDelete.title}" will be permanently removed.</p>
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
