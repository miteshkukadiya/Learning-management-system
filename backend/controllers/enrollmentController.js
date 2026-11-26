const Enrollment = require('../models/Enrollment');
const Course = require('../models/Course');
const User = require('../models/User');
const CourseVersion = require('../models/CourseVersion');
const { getPublishedCourseVersion } = require('../services/courseVersionService');

// @desc    Enroll in a course
// @route   POST /api/enrollments/:courseId
exports.enrollCourse = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.courseId);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found',
      });
    }

    // Check if already enrolled
    const existingEnrollment = await Enrollment.findOne({
      student: req.user.id,
      course: req.params.courseId,
    });

    if (existingEnrollment) {
      return res.status(400).json({
        success: false,
        message: 'You are already enrolled in this course',
      });
    }

    // Paid courses must go through the payment flow (/payments/create-order,
    // /payments/verify) so enrollment is only created after a verified payment.
    if (course.price > 0) {
      return res.status(402).json({
        success: false,
        message: 'This is a paid course. Please complete payment to enroll.',
      });
    }

    const courseVersion = course.isPublished ? await getPublishedCourseVersion(course) : null;
    const enrollment = await Enrollment.create({
      student: req.user.id,
      course: req.params.courseId,
      courseVersion: courseVersion?._id,
      paymentStatus: 'paid',
    });

    // Add to user's enrolled courses
    await User.findByIdAndUpdate(req.user.id, {
      $push: { enrolledCourses: course._id },
    });

    // Update course enrollment count
    course.enrollmentCount += 1;
    await course.save();

    res.status(201).json({
      success: true,
      message: 'Successfully enrolled in the course',
      data: enrollment,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user's enrollments
// @route   GET /api/enrollments/my-courses
exports.getMyEnrollments = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
    const query = { student: req.user.id };
    if (req.query.status === 'completed') query.progress = 100;
    if (req.query.status === 'in-progress') query.progress = { $lt: 100 };
    const total = await Enrollment.countDocuments(query);
    const enrollments = await Enrollment.find(query)
      .populate(
          'course',
          'title thumbnail instructor lessons totalDuration price category level averageRating totalRatings'
        )
      .populate('course.instructor', 'name')
      .sort({ enrolledAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.status(200).json({
      success: true,
      enrollments,
      items: enrollments,
      total,
      page,
      pages: Math.ceil(total / limit),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get enrollment by course
// @route   GET /api/enrollments/course/:courseId
exports.getEnrollmentByCourse = async (req, res, next) => {
  try {
    const enrollment = await Enrollment.findOne({
      student: req.user.id,
      course: req.params.courseId,
    }).populate('course');

    if (!enrollment) {
      return res.status(404).json({
        success: false,
        message: 'Enrollment not found',
      });
    }

    const data = enrollment.toObject();
    if (!enrollment.courseVersion && enrollment.course?.isPublished) {
      enrollment.courseVersion = await getPublishedCourseVersion(enrollment.course);
      await enrollment.save();
    }
    if (enrollment.courseVersion) {
      await enrollment.populate('courseVersion');
      data.courseVersion = enrollment.courseVersion._id;
      data.course = { ...enrollment.courseVersion.toObject(), _id: enrollment.course._id };
    }

    res.status(200).json({
      success: true,
      enrollment: data,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update lesson progress
// @route   PUT /api/enrollments/:courseId/progress
exports.updateProgress = async (req, res, next) => {
  try {
    const { lessonId, completed } = req.body;

    const enrollment = await Enrollment.findOne({
      student: req.user.id,
      course: req.params.courseId,
    });

    if (!enrollment) {
      return res.status(404).json({
        success: false,
        message: 'Enrollment not found',
      });
    }

    if (completed) {
      if (!enrollment.completedLessons.includes(lessonId)) {
        enrollment.completedLessons.push(lessonId);
      }
    } else {
      enrollment.completedLessons = enrollment.completedLessons.filter(
        (id) => id.toString() !== lessonId
      );
    }

    // Calculate progress percentage
    const course = await Course.findById(req.params.courseId);
    const version = enrollment.courseVersion
      ? await CourseVersion.findById(enrollment.courseVersion)
      : null;
    const totalLessons = version?.lessons?.length || course.lessons.length;
    enrollment.progress = Math.round(
      (enrollment.completedLessons.length / totalLessons) * 100
    );

    enrollment.lastAccessedAt = Date.now();
    await enrollment.save();

    res.status(200).json({
      success: true,
      message: 'Progress updated',
      data: enrollment,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all enrollments for a course (instructor)
// @route   GET /api/enrollments/course/:courseId/students
exports.getCourseEnrollments = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.courseId);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found',
      });
    }

    if (course.instructor.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized',
      });
    }

    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
    const query = { course: req.params.courseId };
    const total = await Enrollment.countDocuments(query);
    const enrollments = await Enrollment.find(query)
      .populate('student', 'name email profileImage')
      .sort({ enrolledAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.status(200).json({
      success: true,
      enrollments,
      items: enrollments,
      total,
      page,
      pages: Math.ceil(total / limit),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Check if user is enrolled
// @route   GET /api/enrollments/check/:courseId
exports.checkEnrollment = async (req, res, next) => {
  try {
    const enrollment = await Enrollment.findOne({
      student: req.user.id,
      course: req.params.courseId,
    });

    res.status(200).json({
      success: true,
      isEnrolled: !!enrollment,
      enrollment: enrollment || null,
    });
  } catch (error) {
    next(error);
  }
};
