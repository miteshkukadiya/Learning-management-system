const express = require('express');
const router = express.Router();
const {
  addReview,
  updateReview,
  deleteReview,
  getCourseReviews,
  getMyReview,
} = require('../controllers/reviewController');
const { protect } = require('../middleware/auth');

router.get('/course/:courseId', getCourseReviews);
router.get('/my-review/:courseId', protect, getMyReview);
router.post('/:courseId', protect, addReview);
router.put('/:reviewId', protect, updateReview);
router.delete('/:reviewId', protect, deleteReview);

module.exports = router;
