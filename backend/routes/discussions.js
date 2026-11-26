const express = require('express');
const router = express.Router();
const {
  getLessonDiscussions,
  createLessonQuestion,
  replyToLessonQuestion,
} = require('../controllers/discussionController');
const { protect } = require('../middleware/auth');

router.get('/course/:courseId/lesson/:lessonId', protect, getLessonDiscussions);
router.post('/course/:courseId/lesson/:lessonId/questions', protect, createLessonQuestion);
router.post('/:discussionId/replies', protect, replyToLessonQuestion);

module.exports = router;