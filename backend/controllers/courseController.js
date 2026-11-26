const Course = require('../models/Course');
const Category = require('../models/Category');
const { cloudinary } = require('../config/cloudinary');
const { getCurrentInstructorSubscription } = require('../services/subscriptionService');
const { DEFAULT_CATEGORIES } = require('../scripts/seedCategories');
const { createCourseVersion } = require('../services/courseVersionService');

// @desc    Get all courses
// @route   GET /api/courses
exports.getCourses = async (req, res, next) => {
  try {
    const { category, categories, level, search, sort, page = 1, limit = 10 } = req.query;

    const query = { isPublished: true, status: 'approved' };

    const categoryValues = [categories || category]
      .flatMap((value) => {
        if (!value) return [];
        if (Array.isArray(value)) return value;
        return String(value)
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean);
      });

    if (categoryValues.length === 1) {
      query.category = categoryValues[0];
    } else if (categoryValues.length > 1) {
      query.category = { $in: categoryValues };
    }

    if (level) {
      query.level = level;
    }

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    let sortOption = { createdAt: -1 };
    if (sort === 'price_low') sortOption = { price: 1 };
    if (sort === 'price_high') sortOption = { price: -1 };
    if (sort === 'rating') sortOption = { averageRating: -1 };

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const courses = await Course.find(query)
      .populate('instructor', 'name profileImage')
      .sort(sortOption)
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Course.countDocuments(query);

    res.status(200).json({
      success: true,
      courses,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single course
// @route   GET /api/courses/:id
exports.getCourse = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id)
      .populate('instructor', 'name profileImage bio');

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found',
      });
    }

    res.status(200).json({
      success: true,
      course,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create course
// @route   POST /api/courses
exports.createCourse = async (req, res, next) => {
  try {
    const course = await Course.create({
      ...req.body,
      instructor: req.user.id,
    });

    res.status(201).json({
      success: true,
      message: 'Course created successfully',
      data: course,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update course
// @route   PUT /api/courses/:id
exports.updateCourse = async (req, res, next) => {
  try {
    let course = await Course.findById(req.params.id);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found',
      });
    }

    if (course.instructor.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this course',
      });
    }

    course = await Course.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({
      success: true,
      message: 'Course updated successfully',
      data: course,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete course
// @route   DELETE /api/courses/:id
exports.deleteCourse = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found',
      });
    }

    if (course.instructor.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this course',
      });
    }

    // Delete thumbnail from cloudinary
    if (course.publicId) {
      await cloudinary.uploader.destroy(course.publicId);
    }

    await course.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Course deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Upload course thumbnail
// @route   POST /api/courses/:id/thumbnail
exports.uploadThumbnail = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please upload a thumbnail',
      });
    }

    const course = await Course.findById(req.params.id);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found',
      });
    }

    // CloudinaryStorage returns Cloudinary fields (secure_url/public_id)
    // const { secure_url, public_id } = req.file;

    // if (!secure_url || !public_id) {
    //   return res.status(500).json({
    //     success: false,
    //     message: 'Invalid Cloudinary upload response for thumbnail',
    //   });
    // }

    // Delete old thumbnail (public_id)
    if (course.publicId) {
      await cloudinary.uploader.destroy(course.publicId);
    }

    // course.thumbnail = secure_url;
    // course.publicId = public_id;
    course.thumbnail = req.file.path;
    course.publicId = req.file.filename;
    await course.save();


    res.status(200).json({
      success: true,
      message: 'Thumbnail uploaded successfully',
      data: course,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add lesson to course
// @route   POST /api/courses/:id/lessons
exports.addLesson = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found',
      });
    }

    if (course.instructor.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to add lessons to this course',
      });
    }

    course.lessons.push(req.body);
    course.calculateTotalDuration();
    await course.save();

    res.status(201).json({
      success: true,
      message: 'Lesson added successfully',
      data: course,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update lesson
// @route   PUT /api/courses/:id/lessons/:lessonId
exports.updateLesson = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found',
      });
    }

    if (course.instructor.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update lessons in this course',
      });
    }

    const lesson = course.lessons.id(req.params.lessonId);

    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: 'Lesson not found',
      });
    }

    Object.assign(lesson, req.body);
    course.calculateTotalDuration();
    await course.save();

    res.status(200).json({
      success: true,
      message: 'Lesson updated successfully',
      data: course,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete lesson
// @route   DELETE /api/courses/:id/lessons/:lessonId
exports.deleteLesson = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found',
      });
    }

    if (course.instructor.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete lessons from this course',
      });
    }

    const lesson = course.lessons.id(req.params.lessonId);

    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: 'Lesson not found',
      });
    }

    // Delete video from cloudinary
    if (lesson.publicId) {
      await cloudinary.uploader.destroy(lesson.publicId, {
        resource_type: 'video',
      });
    }

    lesson.deleteOne();
    course.calculateTotalDuration();
    await course.save();

    res.status(200).json({
      success: true,
      message: 'Lesson deleted successfully',
      data: course,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get instructor courses
// @route   GET /api/courses/instructor/my-courses
exports.getInstructorCourses = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
    const query = { instructor: req.user.id };
    const total = await Course.countDocuments(query);
    const courses = await Course.find(query)
      .populate('publishedVersion', 'versionNumber publishedAt')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.status(200).json({
      success: true,
      courses,
      items: courses,
      total,
      page,
      pages: Math.ceil(total / limit),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Upload lesson video
// @route   POST /api/courses/:id/lessons/:lessonId/video
exports.uploadLessonVideo = async (req, res, next) => {
  try {
      console.log("========== REQ.FILE ==========");
console.dir(req.file, { depth: null });
console.log("==============================");
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please upload a video',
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

    const lesson = course.lessons.id(req.params.lessonId);

    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: 'Lesson not found',
      });
    }

    // Delete old video
    if (lesson.publicId) {
      await cloudinary.uploader.destroy(lesson.publicId, {
        resource_type: 'video',
      });
    }

    // CloudinaryStorage returns Cloudinary fields for video (secure_url/public_id)
    // const { secure_url, public_id } = req.file;

    // if (!secure_url || !public_id) {
    //   return res.status(500).json({
    //     success: false,
    //     message: 'Invalid Cloudinary upload response for video',
    //   });
    // }

    // Delete old video already handled above (lesson.publicId)
    // lesson.videoUrl = secure_url;
    // lesson.publicId = public_id;

    lesson.videoUrl = req.file.path;
    lesson.publicId = req.file.filename;
    await course.save();


    res.status(200).json({
      success: true,
      message: 'Video uploaded successfully',
      data: course,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get course analytics (instructor)
// @route   GET /api/courses/:id/analytics
exports.getCourseAnalytics = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id)
      .populate('instructor', 'name email');

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found',
      });
    }

    if (course.instructor._id.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view analytics for this course',
      });
    }

    const Enrollment = require('../models/Enrollment');
    const Review = require('../models/Review');

    const enrollments = await Enrollment.find({ course: req.params.id });
    const reviews = await Review.find({ course: req.params.id });

    const analytics = {
      totalEnrollments: enrollments.length,
      enrollmentCount: course.enrollmentCount,
      averageRating: course.averageRating,
      totalRatings: course.totalRatings,
      totalLessons: course.lessons.length,
      totalDuration: course.totalDuration,
      reviews: reviews,
    };

    res.status(200).json({
      success: true,
      data: analytics,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Publish course
// @route   PUT /api/courses/:id/publish
exports.publishCourse = async (req, res, next) => {
  try {
    const course = req.course || (await Course.findById(req.params.id));

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found',
      });
    }

    if (req.user.role !== 'admin' && course.instructor.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized',
      });
    }

    const isPublishing = !course.isPublished;

    if (isPublishing && req.user.role === 'instructor') {
      const subscription = req.subscription || (await getCurrentInstructorSubscription(req.user.id));

      if (!subscription || subscription.status !== 'active') {
        return res.status(403).json({
          success: false,
          message: 'Subscription required to publish courses.',
        });
      }
    }

    if (course.isPublished) {
      course.isPublished = false;
      course.status = 'pending';
    } else {
      const version = await createCourseVersion(course);
      course.publishedVersion = version._id;
      course.isPublished = true;
      course.status = 'approved';
    }
    await course.save();

    res.status(200).json({
      success: true,
      message: course.isPublished ? 'Course published' : 'Course unpublished',
      data: course,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get categories
// @route   GET /api/courses/categories
exports.getCategories = async (req, res, next) => {
  try {
    const categoryDocs = await Category.find({ isActive: true }).sort({ name: 1 }).select('name -_id');
    const dbCategories = categoryDocs.map((doc) => doc.name);

    // Keep old course data discoverable even if categories were created before this model existed.
    const courseCategories = await Course.distinct('category', {
      category: { $exists: true, $ne: '' },
    });

    const categories = Array.from(new Set([...dbCategories, ...courseCategories, ...DEFAULT_CATEGORIES]))
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b));

    res.status(200).json({
      success: true,
      data: categories,
    });
  } catch (error) {
    next(error);
  }
};
