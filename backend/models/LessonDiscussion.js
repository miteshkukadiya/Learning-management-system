const mongoose = require('mongoose');

const replySchema = new mongoose.Schema({
  body: {
    type: String,
    required: [true, 'Please enter a reply'],
    trim: true,
    maxLength: [1000, 'Reply cannot exceed 1000 characters'],
  },
  repliedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const lessonDiscussionSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
      index: true,
    },
    lesson: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    askedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    question: {
      type: String,
      required: [true, 'Please enter a question'],
      trim: true,
      maxLength: [1000, 'Question cannot exceed 1000 characters'],
    },
    replies: [replySchema],
  },
  {
    timestamps: true,
  }
);

lessonDiscussionSchema.index({ course: 1, lesson: 1, createdAt: -1 });

module.exports = mongoose.model('LessonDiscussion', lessonDiscussionSchema);