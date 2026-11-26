const mongoose = require('mongoose');

const lessonSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Please enter lesson title'],
    trim: true,
  },
  videoUrl: {
    type: String,
    required: [true, 'Please upload a video'],
  },
  description: {
    type: String,
  },
  duration: {
    type: String,
    default: '0:00',
  },
  publicId: {
    type: String,
  },
  order: {
    type: Number,
    default: 0,
  },
});

const courseSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Please enter course title'],
    trim: true,
    maxLength: [200, 'Title cannot exceed 200 characters'],
  },
  description: {
    type: String,
    required: [true, 'Please enter course description'],
  },
  thumbnail: {
    type: String,
    required: [true, 'Please upload a thumbnail'],
  },
  publicId: {
    type: String,
  },
  price: {
    type: Number,
    required: [true, 'Please enter course price'],
    min: [0, 'Price cannot be negative'],
  },
  instructor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  category: {
    type: String,
    required: [true, 'Please select a category'],
  },
  level: {
    type: String,
    enum: ['beginner', 'intermediate', 'advanced'],
    default: 'beginner',
  },
  lessons: [lessonSchema],
  totalDuration: {
    type: String,
    default: '0:00',
  },
  enrollmentCount: {
    type: Number,
    default: 0,
  },
  averageRating: {
    type: Number,
    default: 0,
  },
  totalRatings: {
    type: Number,
    default: 0,
  },
  isPublished: {
    type: Boolean,
    default: false,
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending',
  },
  publishedVersion: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'CourseVersion',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

// Update timestamp on save
courseSchema.pre('save', function (next) {
  this.updatedAt = Date.now();
  next();
});

// Calculate total duration
courseSchema.methods.calculateTotalDuration = function () {
  let totalSeconds = 0;
  this.lessons.forEach((lesson) => {
    const parts = lesson.duration.split(':');
    totalSeconds += parseInt(parts[0]) * 60 + parseInt(parts[1]);
  });
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  this.totalDuration = `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
};

module.exports = mongoose.model('Course', courseSchema);
