const Review = require('../models/Review');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');

// @desc    Add review to course
// @route   POST /api/reviews/:courseId
exports.addReview = async (req, res, next) => {
  try {
    const { rating, comment } = req.body;

    // Check if user is enrolled in the course
    const enrollment = await Enrollment.findOne({
      student: req.user.id,
      course: req.params.courseId,
    });

    if (!enrollment) {
      return res.status(403).json({
        success: false,
        message: 'You must be enrolled in the course to leave a review',
      });
    }

    // Check if already reviewed
    const existingReview = await Review.findOne({
      user: req.user.id,
      course: req.params.courseId,
    });

    if (existingReview) {
      return res.status(400).json({
        success: false,
        message: 'You have already reviewed this course',
      });
    }

    const review = await Review.create({
      user: req.user.id,
      course: req.params.courseId,
      rating,
      comment,
    });

    // Update course rating
    await updateCourseRating(req.params.courseId);

    const populatedReview = await Review.findById(review._id)
      .populate('user', 'name profileImage');

    res.status(201).json({
      success: true,
      message: 'Review added successfully',
      data: populatedReview,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update review
// @route   PUT /api/reviews/:reviewId
exports.updateReview = async (req, res, next) => {
  try {
    const { rating, comment } = req.body;

    let review = await Review.findById(req.params.reviewId);

    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found',
      });
    }

    if (review.user.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this review',
      });
    }

    review.rating = rating;
    review.comment = comment;
    await review.save();

    // Update course rating
    await updateCourseRating(review.course);

    const populatedReview = await Review.findById(review._id)
      .populate('user', 'name profileImage');

    res.status(200).json({
      success: true,
      message: 'Review updated successfully',
      data: populatedReview,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete review
// @route   DELETE /api/reviews/:reviewId
exports.deleteReview = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.reviewId);

    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found',
      });
    }

    if (review.user.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this review',
      });
    }

    const courseId = review.course;
    await review.deleteOne();

    // Update course rating
    await updateCourseRating(courseId);

    res.status(200).json({
      success: true,
      message: 'Review deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get reviews for a course
// @route   GET /api/reviews/course/:courseId
exports.getCourseReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ course: req.params.courseId })
      .populate('user', 'name profileImage')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      reviews,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user's review for a course
// @route   GET /api/reviews/my-review/:courseId
exports.getMyReview = async (req, res, next) => {
  try {
    const review = await Review.findOne({
      user: req.user.id,
      course: req.params.courseId,
    });

    res.status(200).json({
      success: true,
      review,
    });
  } catch (error) {
    next(error);
  }
};

// Helper function to update course rating
async function updateCourseRating(courseId) {
  const reviews = await Review.find({ course: courseId });

  if (reviews.length > 0) {
    const totalRating = reviews.reduce((sum, r) => sum + r.rating, 0);
    const averageRating = totalRating / reviews.length;

    await Course.findByIdAndUpdate(courseId, {
      averageRating: Math.round(averageRating * 10) / 10,
      totalRatings: reviews.length,
    });
  } else {
    await Course.findByIdAndUpdate(courseId, {
      averageRating: 0,
      totalRatings: 0,
    });
  }
}
