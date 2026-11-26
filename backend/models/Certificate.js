const mongoose = require('mongoose');

const certificateSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  course: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: true,
  },
  certificateId: {
    type: String,
    required: true,
    unique: true,
  },
  studentName: {
    type: String,
    required: true,
  },
  courseName: {
    type: String,
    required: true,
  },
  instructorName: {
    type: String,
    required: true,
  },
  completionDate: {
    type: Date,
    default: Date.now,
  },
  grade: {
    type: String,
    enum: ['A', 'B', 'C', 'D', 'Pass'],
    default: 'Pass',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Ensure unique certificate per student per course
certificateSchema.index({ student: 1, course: 1 }, { unique: true });

// Generate certificate ID
certificateSchema.pre('save', async function (next) {
  if (!this.certificateId) {
    const timestamp = Date.now().toString(36);
    const randomStr = Math.random().toString(36).substring(2, 8);
    this.certificateId = `LH-${timestamp}-${randomStr}`.toUpperCase();
  }
  next();
});

module.exports = mongoose.model('Certificate', certificateSchema);
