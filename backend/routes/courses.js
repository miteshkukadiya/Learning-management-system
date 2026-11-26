const express = require('express');
const router = express.Router();
const {
  getCourses,
  getCourse,
  createCourse,
  updateCourse,
  deleteCourse,
  uploadThumbnail,
  addLesson,
  updateLesson,
  deleteLesson,
  getInstructorCourses,
  uploadLessonVideo,
  getCourseAnalytics,
  publishCourse,
  getCategories,
} = require('../controllers/courseController');
const { protect, authorize } = require('../middleware/auth');
const { checkInstructorSubscription } = require('../middleware/checkInstructorSubscription');
const { upload } = require('../config/cloudinary');

router.get('/categories', getCategories);
router.get('/instructor/my-courses', protect, authorize('instructor', 'admin'), getInstructorCourses);
router.get('/:id', getCourse);
router.post('/', protect, authorize('instructor', 'admin'), createCourse);
router.put('/:id', protect, authorize('instructor', 'admin'), updateCourse);
router.delete('/:id', protect, authorize('instructor', 'admin'), deleteCourse);
router.put('/:id/thumbnail', protect, authorize('instructor', 'admin'), upload.single('thumbnail'), uploadThumbnail);
router.post('/:id/lessons', protect, authorize('instructor', 'admin'), addLesson);
router.put('/:id/lessons/:lessonId', protect, authorize('instructor', 'admin'), updateLesson);
router.delete('/:id/lessons/:lessonId', protect, authorize('instructor', 'admin'), deleteLesson);
router.post('/:id/lessons/:lessonId/video', protect, authorize('instructor', 'admin'), upload.single('video'), uploadLessonVideo);
router.get('/:id/analytics', protect, authorize('instructor', 'admin'), getCourseAnalytics);
router.put('/:id/publish', protect, authorize('instructor', 'admin'), checkInstructorSubscription, publishCourse);
router.get('/', getCourses);

module.exports = router;
