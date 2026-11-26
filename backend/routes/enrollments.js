const express = require('express');
const router = express.Router();
const {
  enrollCourse,
  getMyEnrollments,
  getEnrollmentByCourse,
  updateProgress,
  getCourseEnrollments,
  checkEnrollment,
} = require('../controllers/enrollmentController');
const { protect, authorize } = require('../middleware/auth');

router.get('/my-courses', protect, getMyEnrollments);
router.get('/check/:courseId', protect, checkEnrollment);
router.get('/course/:courseId', protect, getEnrollmentByCourse);
router.post('/:courseId', protect, enrollCourse);
router.put('/:courseId/progress', protect, updateProgress);
router.get('/course/:courseId/students', protect, authorize('instructor', 'admin'), getCourseEnrollments);

module.exports = router;
