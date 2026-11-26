const Certificate = require('../models/Certificate');
const Enrollment = require('../models/Enrollment');
const Course = require('../models/Course');
const User = require('../models/User');
const { sendEmail } = require('../config/email');

// @desc    Generate certificate
// @route   POST /api/certificates/generate/:courseId
exports.generateCertificate = async (req, res, next) => {
  try {
    // Check if user is enrolled
    const enrollment = await Enrollment.findOne({
      student: req.user.id,
      course: req.params.courseId,
    }).populate('course');

    if (!enrollment) {
      return res.status(403).json({
        success: false,
        message: 'You must be enrolled in the course to get a certificate',
      });
    }

    // Check if course is completed
    if (enrollment.progress < 100) {
      return res.status(400).json({
        success: false,
        message: `Complete the course first. Current progress: ${enrollment.progress}%`,
      });
    }

    // Check if certificate already exists
    let certificate = await Certificate.findOne({
      student: req.user.id,
      course: req.params.courseId,
    });

    if (certificate) {
      return res.status(400).json({
        success: false,
        message: 'Certificate already generated',
        data: certificate,
      });
    }

    // Get user and course details
    const user = await User.findById(req.user.id);
    const course = await Course.findById(req.params.courseId).populate('instructor', 'name');

    // Generate unique certificate ID
    const timestamp = Date.now().toString(36);
    const randomStr = Math.random().toString(36).substring(2, 8);
    const certificateId = `LH-${timestamp}-${randomStr}`.toUpperCase();

    // Generate certificate
    certificate = await Certificate.create({
      certificateId,
      student: req.user.id,
      course: course._id,
      studentName: user.name,
      courseName: course.title,
      instructorName: course.instructor.name,
      grade: calculateGrade(enrollment.progress),
    });

    // Update enrollment
    enrollment.certificateIssued = true;
    await enrollment.save();

    // Send email
    const emailHtml = `
      <h1>Congratulations! Your Certificate is Ready!</h1>
      <p>Hello ${user.name},</p>
      <p>Congratulations on completing <strong>${course.title}</strong>!</p>
      <p>Your certificate has been generated.</p>
      <p><strong>Certificate Details:</strong></p>
      <ul>
        <li>Certificate ID: ${certificate.certificateId}</li>
        <li>Course: ${course.title}</li>
        <li>Instructor: ${course.instructor.name}</li>
        <li>Completion Date: ${new Date(certificate.completionDate).toLocaleDateString()}</li>
        <li>Grade: ${certificate.grade}</li>
      </ul>
      <p>You can download your certificate from your dashboard.</p>
      <br>
      <p>Keep learning and growing!</p>
      <p>The LearnHub Team</p>
    `;

    try {
      await sendEmail({
        to: user.email,
        subject: 'Your Certificate is Ready! - LearnHub',
        html: emailHtml,
      });
    } catch (emailError) {
      console.error('Email sending failed:', emailError);
    }

    res.status(201).json({
      success: true,
      message: 'Certificate generated successfully',
      data: certificate,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user's certificates
// @route   GET /api/certificates/my-certificates
exports.getMyCertificates = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
    const query = { student: req.user.id };
    const total = await Certificate.countDocuments(query);
    const certificates = await Certificate.find(query)
      .populate('course', 'title thumbnail')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.status(200).json({
      success: true,
      certificates,
      items: certificates,
      total,
      page,
      pages: Math.ceil(total / limit),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get certificate by ID
// @route   GET /api/certificates/:certificateId
exports.getCertificate = async (req, res, next) => {
  try {
    const certificate = await Certificate.findById(req.params.certificateId)
      .populate('course', 'title thumbnail')
      .populate('student', 'name email');

    if (!certificate) {
      return res.status(404).json({
        success: false,
        message: 'Certificate not found',
      });
    }

    res.status(200).json({
      success: true,
      data: certificate,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Verify certificate
// @route   GET /api/certificates/verify/:certificateId
exports.verifyCertificate = async (req, res, next) => {
  try {
    const certificate = await Certificate.findOne({
      certificateId: req.params.certificateId,
    })
      .populate('course', 'title')
      .populate('student', 'name');

    if (!certificate) {
      return res.status(404).json({
        success: false,
        message: 'Certificate not found',
        isValid: false,
      });
    }

    res.status(200).json({
      success: true,
      isValid: true,
      data: {
        certificateId: certificate.certificateId,
        studentName: certificate.studentName,
        courseName: certificate.courseName,
        instructorName: certificate.instructorName,
        completionDate: certificate.completionDate,
        grade: certificate.grade,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Helper function to calculate grade
function calculateGrade(progress) {
  if (progress === 100) return 'A';
  if (progress >= 90) return 'B';
  if (progress >= 80) return 'C';
  if (progress >= 70) return 'D';
  return 'Pass';
}
