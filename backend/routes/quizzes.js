const express = require('express');
const router = express.Router();
const {
  createQuiz,
  getQuiz,
  getQuizzes,
  getQuizById,
  getVersionQuizzes,
  getVersionQuiz,
  submitQuiz,
  submitVersionQuiz,
  updateQuiz,
  deleteQuiz,
  getMyQuizzes,
} = require('../controllers/quizController');
const { protect, authorize } = require('../middleware/auth');

router.get('/instructor/my-quizzes', protect, authorize('instructor', 'admin'), getMyQuizzes);
router.get('/version/:versionId/all', getVersionQuizzes);
router.get('/version/:versionId/:quizId', getVersionQuiz);
router.post('/version/:versionId/:quizId/submit', protect, submitVersionQuiz);
router.get('/:courseId/all', getQuizzes);
router.get('/id/:quizId', getQuizById);
router.get('/:courseId', getQuiz);
router.post('/:courseId', protect, authorize('instructor', 'admin'), createQuiz);
router.post('/:quizId/submit', protect, submitQuiz);
router.put('/:quizId', protect, authorize('instructor', 'admin'), updateQuiz);
router.delete('/:quizId', protect, authorize('instructor', 'admin'), deleteQuiz);

module.exports = router;
