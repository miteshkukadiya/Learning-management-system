const Course = require('../models/Course');
const { getCurrentInstructorSubscription } = require('../services/subscriptionService');

const checkInstructorSubscription = async (req, res, next) => {
  try {
    if (req.user.role === 'admin') {
      return next();
    }

    if (req.user.role !== 'instructor') {
      return res.status(403).json({
        success: false,
        message: 'Only instructors can publish courses',
      });
    }

    const course = await Course.findById(req.params.id);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found',
      });
    }

    if (course.instructor.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized',
      });
    }

    req.course = course;

    if (course.isPublished) {
      return next();
    }

    const subscription = await getCurrentInstructorSubscription(req.user.id);

    if (!subscription || subscription.status !== 'active') {
      return res.status(403).json({
        success: false,
        message: 'Subscription required to publish courses.',
      });
    }

    req.subscription = subscription;
    next();
  } catch (error) {
    next(error);
  }
};

module.exports = { checkInstructorSubscription };