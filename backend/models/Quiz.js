const mongoose = require('mongoose');

const quizSchema = new mongoose.Schema({
  course: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: true,
  },
  placement: {
    type: String,
    enum: ['end', 'after_content'],
    default: 'end',
  },
  afterLesson: {
    type: mongoose.Schema.Types.ObjectId,
    default: null,
  },
  title: {
    type: String,
    required: [true, 'Please enter quiz title'],
    trim: true,
  },
  description: {
    type: String,
  },
  questions: [
    {
      question: {
        type: String,
        required: true,
      },
      options: [
        {
          type: String,
          required: true,
        },
      ],
      correctAnswer: {
        type: Number,
        required: true,
        min: 0,
        max: 3,
      },
    },
  ],
  passingScore: {
    type: Number,
    default: 70,
    min: 0,
    max: 100,
  },
  timeLimit: {
    type: Number,
    default: 30,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Quiz', quizSchema);
