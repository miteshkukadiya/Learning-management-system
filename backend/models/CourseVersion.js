const mongoose = require('mongoose');

const lessonSnapshotSchema = new mongoose.Schema({
  title: String,
  videoUrl: String,
  description: String,
  duration: String,
  publicId: String,
  order: Number,
});

const questionSnapshotSchema = new mongoose.Schema({
  question: String,
  options: [String],
  correctAnswer: Number,
});

const quizSnapshotSchema = new mongoose.Schema({
  title: String,
  description: String,
  placement: String,
  afterLesson: mongoose.Schema.Types.ObjectId,
  questions: [questionSnapshotSchema],
  passingScore: Number,
  timeLimit: Number,
});

const courseVersionSchema = new mongoose.Schema({
  course: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: true,
    index: true,
  },
  versionNumber: {
    type: Number,
    required: true,
  },
  title: String,
  description: String,
  thumbnail: String,
  price: Number,
  instructor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  category: String,
  level: String,
  lessons: [lessonSnapshotSchema],
  quizzes: [quizSnapshotSchema],
  totalDuration: String,
  publishedAt: {
    type: Date,
    default: Date.now,
  },
});

courseVersionSchema.index({ course: 1, versionNumber: 1 }, { unique: true });

module.exports = mongoose.model('CourseVersion', courseVersionSchema);