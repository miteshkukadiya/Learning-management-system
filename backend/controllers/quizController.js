const Quiz = require('../models/Quiz');
const Course = require('../models/Course');
const CourseVersion = require('../models/CourseVersion');

const quizResponse = (quiz) => ({
  _id: quiz._id,
  course: quiz.course,
  placement: quiz.placement || 'end',
  afterLesson: quiz.afterLesson || null,
  title: quiz.title,
  description: quiz.description,
  questions: quiz.questions.map((q) => ({
    _id: q._id,
    question: q.question,
    options: q.options,
  })),
  passingScore: quiz.passingScore,
  timeLimit: quiz.timeLimit,
});

const versionQuizResponse = (quiz, versionId) => ({
  _id: quiz._id,
  course: quiz.course || versionId,
  versionId,
  placement: quiz.placement || 'end',
  afterLesson: quiz.afterLesson || null,
  title: quiz.title,
  description: quiz.description,
  questions: quiz.questions.map((q) => ({ _id: q._id, question: q.question, options: q.options })),
  passingScore: quiz.passingScore,
  timeLimit: quiz.timeLimit,
});

const validatePlacement = (course, placement, afterLesson) => {
  if (placement === 'after_content') {
    if (!afterLesson || !course.lessons.some((lesson) => lesson._id.toString() === afterLesson.toString())) {
      return 'Select valid content for this quiz placement';
    }
  }
  return null;
};

// @desc    Create quiz for course
// @route   POST /api/quizzes/:courseId
exports.createQuiz = async (req, res, next) => {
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

    const placement = req.body.placement || 'end';
    const afterLesson = placement === 'after_content' ? req.body.afterLesson : null;
    const placementError = validatePlacement(course, placement, afterLesson);
    if (placementError) {
      return res.status(400).json({ success: false, message: placementError });
    }

    const quiz = await Quiz.create({
      ...req.body,
      course: req.params.courseId,
      placement,
      afterLesson,
    });

    res.status(201).json({
      success: true,
      message: 'Quiz created successfully',
      data: quiz,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get quiz for course
// @route   GET /api/quizzes/:courseId
exports.getQuiz = async (req, res, next) => {
  try {
    const quiz = await Quiz.findOne({ course: req.params.courseId, isActive: true, placement: 'end' })
      || await Quiz.findOne({ course: req.params.courseId, isActive: true });

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found',
      });
    }

    // Don't send correct answers to frontend
    res.status(200).json({
      success: true,
      quiz: quizResponse(quiz),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all active quizzes for a course
// @route   GET /api/quizzes/:courseId/all
exports.getQuizzes = async (req, res, next) => {
  try {
    const quizzes = await Quiz.find({ course: req.params.courseId, isActive: true }).sort({ createdAt: 1 });

    res.status(200).json({
      success: true,
      quizzes: quizzes.map(quizResponse),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get a quiz by id
// @route   GET /api/quizzes/id/:quizId
exports.getQuizById = async (req, res, next) => {
  try {
    const quiz = await Quiz.findOne({ _id: req.params.quizId, isActive: true });
    if (!quiz) {
      return res.status(404).json({ success: false, message: 'Quiz not found' });
    }

    res.status(200).json({ success: true, quiz: quizResponse(quiz) });
  } catch (error) {
    next(error);
  }
};

exports.getVersionQuizzes = async (req, res, next) => {
  try {
    const version = await CourseVersion.findById(req.params.versionId);
    if (!version) return res.status(404).json({ success: false, message: 'Course version not found' });
    res.status(200).json({ success: true, quizzes: version.quizzes.map((quiz) => versionQuizResponse(quiz, version._id)) });
  } catch (error) {
    next(error);
  }
};

exports.getVersionQuiz = async (req, res, next) => {
  try {
    const version = await CourseVersion.findById(req.params.versionId);
    const quiz = version?.quizzes.id(req.params.quizId);
    if (!quiz) return res.status(404).json({ success: false, message: 'Quiz not found' });
    res.status(200).json({ success: true, quiz: versionQuizResponse(quiz, version._id) });
  } catch (error) {
    next(error);
  }
};

// @desc    Submit quiz
// @route   POST /api/quizzes/:quizId/submit
exports.submitQuiz = async (req, res, next) => {
  try {
    const { answers } = req.body; // Array of { questionId, selectedAnswer }

    const quiz = await Quiz.findById(req.params.quizId);

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found',
      });
    }

    let correctCount = 0;
    const results = quiz.questions.map((question, index) => {
      const userAnswer = answers.find((a) => a.questionId === question._id.toString());
      const isCorrect = userAnswer && userAnswer.selectedAnswer === question.correctAnswer;

      if (isCorrect) {
        correctCount++;
      }

      return {
        question: question.question,
        options: question.options,
        correctAnswer: question.correctAnswer,
        userAnswer: userAnswer ? userAnswer.selectedAnswer : null,
        isCorrect,
      };
    });

    const score = Math.round((correctCount / quiz.questions.length) * 100);
    const passed = score >= quiz.passingScore;

    res.status(200).json({
      success: true,
      data: {
        score,
        correctCount,
        totalQuestions: quiz.questions.length,
        passed,
        passingScore: quiz.passingScore,
        results,
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.submitVersionQuiz = async (req, res, next) => {
  try {
    const version = await CourseVersion.findById(req.params.versionId);
    const quiz = version?.quizzes.id(req.params.quizId);
    if (!quiz) return res.status(404).json({ success: false, message: 'Quiz not found' });

    const answers = req.body.answers || [];
    let correctCount = 0;
    const results = quiz.questions.map((question) => {
      const userAnswer = answers.find((answer) => answer.questionId === question._id.toString());
      const isCorrect = userAnswer && userAnswer.selectedAnswer === question.correctAnswer;
      if (isCorrect) correctCount += 1;
      return {
        question: question.question,
        options: question.options,
        correctAnswer: question.correctAnswer,
        userAnswer: userAnswer ? userAnswer.selectedAnswer : null,
        isCorrect,
      };
    });
    const score = Math.round((correctCount / quiz.questions.length) * 100);
    res.status(200).json({
      success: true,
      data: {
        score,
        correctCount,
        totalQuestions: quiz.questions.length,
        passed: score >= quiz.passingScore,
        passingScore: quiz.passingScore,
        results,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update quiz
// @route   PUT /api/quizzes/:quizId
exports.updateQuiz = async (req, res, next) => {
  try {
    const quiz = await Quiz.findById(req.params.quizId);

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found',
      });
    }

    const course = await Course.findById(quiz.course);

    if (course.instructor.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized',
      });
    }

    const placement = req.body.placement || quiz.placement || 'end';
    const afterLesson = placement === 'after_content' ? req.body.afterLesson : null;
    const placementError = validatePlacement(course, placement, afterLesson);
    if (placementError) {
      return res.status(400).json({ success: false, message: placementError });
    }

    const updatedQuiz = await Quiz.findByIdAndUpdate(
      req.params.quizId,
      { ...req.body, placement, afterLesson },
      { new: true, runValidators: true }
    );

    res.status(200).json({
      success: true,
      message: 'Quiz updated successfully',
      data: updatedQuiz,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete quiz
// @route   DELETE /api/quizzes/:quizId
exports.deleteQuiz = async (req, res, next) => {
  try {
    const quiz = await Quiz.findById(req.params.quizId);

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found',
      });
    }

    const course = await Course.findById(quiz.course);

    if (course.instructor.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized',
      });
    }

    await quiz.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Quiz deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get instructor's quizzes
// @route   GET /api/quizzes/instructor/my-quizzes
exports.getMyQuizzes = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
    const courses = await Course.find(req.user.role === 'admin' ? {} : { instructor: req.user.id });
    const courseIds = courses.map((c) => c._id);
    const query = { course: { $in: courseIds } };
    const total = await Quiz.countDocuments(query);

    const quizzes = await Quiz.find(query)
      .populate('course', 'title')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.status(200).json({
      success: true,
      quizzes,
      items: quizzes,
      total,
      page,
      pages: Math.ceil(total / limit),
    });
  } catch (error) {
    next(error);
  }
};
