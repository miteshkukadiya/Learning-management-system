const LessonDiscussion = require('../models/LessonDiscussion');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const { createNotification } = require('../services/notificationService');

function getLessonFromCourse(course, lessonId) {
  return course.lessons.id(lessonId);
}

function getCourseInstructorId(course) {
  return course.instructor?._id ? course.instructor._id.toString() : course.instructor.toString();
}

async function assertDiscussionAccess(req, course) {
  if (req.user.role === 'admin') {
    return true;
  }

  if (getCourseInstructorId(course) === req.user.id) {
    return true;
  }

  const enrollment = await Enrollment.findOne({
    student: req.user.id,
    course: course._id,
  });

  return !!enrollment;
}

// @desc    Get lesson discussions
// @route   GET /api/discussions/course/:courseId/lesson/:lessonId
exports.getLessonDiscussions = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.courseId).populate('instructor', 'name profileImage');

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found',
      });
    }

    const lesson = getLessonFromCourse(course, req.params.lessonId);

    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: 'Lesson not found',
      });
    }

    const canAccess = await assertDiscussionAccess(req, course);

    if (!canAccess) {
      return res.status(403).json({
        success: false,
        message: 'You must be enrolled in this course to view lesson discussions',
      });
    }

    const discussions = await LessonDiscussion.find({
      course: course._id,
      lesson: lesson._id,
    })
      .populate('askedBy', 'name profileImage role')
      .populate('replies.repliedBy', 'name profileImage role')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: {
        course: {
          _id: course._id,
          title: course.title,
        },
        lesson: {
          _id: lesson._id,
          title: lesson.title,
        },
        discussions,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a lesson question
// @route   POST /api/discussions/course/:courseId/lesson/:lessonId/questions
exports.createLessonQuestion = async (req, res, next) => {
  try {
    const { question } = req.body;
    const normalizedQuestion = question && question.trim();

    if (req.user.role !== 'student') {
      return res.status(403).json({
        success: false,
        message: 'Only enrolled students can post questions',
      });
    }

    const course = await Course.findById(req.params.courseId);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found',
      });
    }

    const lesson = getLessonFromCourse(course, req.params.lessonId);

    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: 'Lesson not found',
      });
    }

    const enrollment = await Enrollment.findOne({
      student: req.user.id,
      course: course._id,
    });

    if (!enrollment) {
      return res.status(403).json({
        success: false,
        message: 'You must be enrolled in this course to post a question',
      });
    }

    const discussion = await LessonDiscussion.create({
      course: course._id,
      lesson: lesson._id,
      askedBy: req.user.id,
      question: normalizedQuestion,
    });

    const populatedDiscussion = await LessonDiscussion.findById(discussion._id)
      .populate('askedBy', 'name profileImage role')
      .populate('replies.repliedBy', 'name profileImage role');

    const instructorId = course.instructor.toString();
    if (instructorId !== req.user.id) {
      try {
        await createNotification({
          recipient: course.instructor,
          sender: req.user.id,
          type: 'question',
          message: `${req.user.name} asked a question in ${course.title}`,
          course: course._id,
          lesson: lesson._id,
          discussion: discussion._id,
          eventKey: `question:${discussion._id}:${course.instructor}`,
        });
      } catch (notificationError) {
        console.error('Question notification failed:', notificationError.message);
      }
    }

    res.status(201).json({
      success: true,
      message: 'Question posted successfully',
      data: populatedDiscussion,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reply to a lesson question
// @route   POST /api/discussions/:discussionId/replies
exports.replyToLessonQuestion = async (req, res, next) => {
  try {
    const { reply } = req.body;
    const normalizedReply = reply && reply.trim();

    if (!normalizedReply) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a reply',
      });
    }

    const discussion = await LessonDiscussion.findById(req.params.discussionId);

    if (!discussion) {
      return res.status(404).json({
        success: false,
        message: 'Discussion not found',
      });
    }

    const course = await Course.findById(discussion.course);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found',
      });
    }

    const canReply =
      discussion.askedBy.toString() === req.user.id || getCourseInstructorId(course) === req.user.id;

    if (!canReply) {
      return res.status(403).json({
        success: false,
        message: 'Only the course instructor and the question author can reply',
      });
    }

    discussion.replies.push({
      body: normalizedReply,
      repliedBy: req.user.id,
    });

    await discussion.save();

    const populatedDiscussion = await LessonDiscussion.findById(discussion._id)
      .populate('askedBy', 'name profileImage role')
      .populate('replies.repliedBy', 'name profileImage role');

    const recipientId = discussion.askedBy.toString();
    if (recipientId !== req.user.id) {
      const savedReply = discussion.replies[discussion.replies.length - 1];
      try {
        await createNotification({
          recipient: discussion.askedBy,
          sender: req.user.id,
          type: 'reply',
          message: `${req.user.name} replied to your question in ${course.title}`,
          course: course._id,
          lesson: discussion.lesson,
          discussion: discussion._id,
          eventKey: `reply:${discussion._id}:${savedReply._id}:${discussion.askedBy}`,
        });
      } catch (notificationError) {
        console.error('Reply notification failed:', notificationError.message);
      }
    }

    res.status(200).json({
      success: true,
      message: 'Reply added successfully',
      data: populatedDiscussion,
    });
  } catch (error) {
    next(error);
  }
};