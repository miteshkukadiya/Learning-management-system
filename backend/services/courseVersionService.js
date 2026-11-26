const CourseVersion = require('../models/CourseVersion');
const Quiz = require('../models/Quiz');

async function createCourseVersion(course) {
  const latest = await CourseVersion.findOne({ course: course._id }).sort({ versionNumber: -1 });
  const quizzes = await Quiz.find({ course: course._id, isActive: true }).sort({ createdAt: 1 });

  const snapshot = await CourseVersion.create({
    course: course._id,
    versionNumber: (latest?.versionNumber || 0) + 1,
    title: course.title,
    description: course.description,
    thumbnail: course.thumbnail,
    price: course.price,
    instructor: course.instructor,
    category: course.category,
    level: course.level,
    lessons: course.lessons.map((lesson) => lesson.toObject()),
    quizzes: quizzes.map((quiz) => ({
      title: quiz.title,
      description: quiz.description,
      placement: quiz.placement || 'end',
      afterLesson: quiz.afterLesson || null,
      questions: quiz.questions.map((question) => ({
        question: question.question,
        options: question.options,
        correctAnswer: question.correctAnswer,
      })),
      passingScore: quiz.passingScore,
      timeLimit: quiz.timeLimit,
    })),
    totalDuration: course.totalDuration,
  });

  return snapshot;
}

async function getPublishedCourseVersion(course) {
  if (course.publishedVersion) {
    const existing = await CourseVersion.findById(course.publishedVersion);
    if (existing) return existing;
  }

  const snapshot = await createCourseVersion(course);
  course.publishedVersion = snapshot._id;
  await course.save();
  return snapshot;
}

module.exports = { createCourseVersion, getPublishedCourseVersion };