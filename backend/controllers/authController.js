const User = require('../models/User');
const Course = require('../models/Course');
const crypto = require('crypto');
const { sendEmail } = require('../config/email');

// @desc    Register user
// @route   POST /api/auth/register
exports.register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({
        success: false,
        message: 'User already exists with this email',
      });
    }

    const user = await User.create({
      name,
      email,
      password,
      role: role || 'student',
      instructorStatus: role === 'instructor' ? 'pending' : 'approved',
    });

    const token = user.generateAuthToken();

    // Send welcome email
    const emailHtml = `
      <h1>Welcome to LearnHub!</h1>
      <p>Hello ${name},</p>
      <p>Thank you for registering on LearnHub. Your account has been created successfully.</p>
      <p>Start exploring our courses and begin your learning journey today!</p>
      <br>
      <p>Best regards,</p>
      <p>The LearnHub Team</p>
    `;

    try {
      await sendEmail({
        to: email,
        subject: 'Welcome to LearnHub!',
        html: emailHtml,
      });
    } catch (emailError) {
      console.error('Email sending failed:', emailError);
    }

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          profileImage: user.profileImage,
        },
        token,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Login user
// @route   POST /api/auth/login
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password',
      });
    }

    const user = await User.findOne({ email }).select('+password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
      });
    }

    const isMatch = await user.comparePassword(password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
      });
    }

    const token = user.generateAuthToken();

    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          profileImage: user.profileImage,
          instructorStatus: user.instructorStatus,
        },
        token,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current logged in user
// @route   GET /api/auth/me
exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).populate('enrolledCourses');

    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user profile
// @route   PUT /api/auth/profile
exports.updateProfile = async (req, res, next) => {
  try {
    const { name, bio } = req.body;

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { name, bio },
      { new: true, runValidators: true }
    );

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user profile image
// @route   PUT /api/auth/profile-image
exports.updateProfileImage = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please upload an image',
      });
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { profileImage: req.file.path },
      { new: true }
    );

    res.status(200).json({
      success: true,
      message: 'Profile image updated successfully',
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update password
// @route   PUT /api/auth/password
exports.updatePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user.id).select('+password');

    const isMatch = await user.comparePassword(currentPassword);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect',
      });
    }

    user.password = newPassword;
    await user.save();

    const token = user.generateAuthToken();

    res.status(200).json({
      success: true,
      message: 'Password updated successfully',
      data: {
        token,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Request password reset
// @route   POST /api/auth/forgot-password
exports.forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email });

    // Always respond success even if user not found, so we don't reveal
    // which emails are registered.
    if (!user) {
      return res.status(200).json({
        success: true,
        message: 'If an account exists for that email, a reset link has been sent',
      });
    }

    const resetToken = user.getResetPasswordToken();
    await user.save({ validateBeforeSave: false });

    const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password/${resetToken}`;

    const emailHtml = `
      <h1>Password Reset Request</h1>
      <p>Hello ${user.name},</p>
      <p>You requested a password reset. Click the link below to set a new password. This link expires in 30 minutes.</p>
      <p><a href="${resetUrl}">${resetUrl}</a></p>
      <p>If you did not request this, please ignore this email.</p>
      <br>
      <p>The LearnHub Team</p>
    `;

    try {
      await sendEmail({
        to: user.email,
        subject: 'Password Reset - LearnHub',
        html: emailHtml,
      });

      res.status(200).json({
        success: true,
        message: 'If an account exists for that email, a reset link has been sent',
      });
    } catch (emailError) {
      user.resetPasswordToken = undefined;
      user.resetPasswordExpire = undefined;
      await user.save({ validateBeforeSave: false });

      return res.status(500).json({
        success: false,
        message: 'Email could not be sent',
      });
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Reset password using token
// @route   PUT /api/auth/reset-password/:resettoken
exports.resetPassword = async (req, res, next) => {
  try {
    const resetPasswordToken = crypto
      .createHash('sha256')
      .update(req.params.resettoken)
      .digest('hex');

    const user = await User.findOne({
      resetPasswordToken,
      resetPasswordExpire: { $gt: Date.now() },
    }).select('+password');

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired reset token',
      });
    }

    user.password = req.body.password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    const token = user.generateAuthToken();

    res.status(200).json({
      success: true,
      message: 'Password reset successful',
      data: { token },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Request instructor status
// @route   POST /api/auth/request-instructor
exports.requestInstructor = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);

    if (user.role === 'instructor' && user.instructorStatus === 'approved') {
      return res.status(400).json({
        success: false,
        message: 'You are already an approved instructor',
      });
    }

    if (user.role === 'admin') {
      return res.status(400).json({
        success: false,
        message: 'Admin cannot request instructor status',
      });
    }

    user.role = 'instructor';
    user.instructorStatus = 'pending';
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Instructor request submitted successfully',
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get logged-in user's wishlist
// @route   GET /api/auth/wishlist
exports.getWishlist = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).populate({
      path: 'wishlist',
      populate: { path: 'instructor', select: 'name' },
    });

    res.status(200).json({
      success: true,
      data: user.wishlist,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add a course to wishlist
// @route   POST /api/auth/wishlist/:courseId
exports.addToWishlist = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.courseId);
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found',
      });
    }

    const user = await User.findById(req.user.id);
    if (!user.wishlist.includes(req.params.courseId)) {
      user.wishlist.push(req.params.courseId);
      await user.save();
    }

    const populatedUser = await User.findById(req.user.id).populate({
      path: 'wishlist',
      populate: { path: 'instructor', select: 'name' },
    });

    res.status(200).json({
      success: true,
      message: 'Course added to wishlist',
      data: populatedUser.wishlist,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Remove a course from wishlist
// @route   DELETE /api/auth/wishlist/:courseId
exports.removeFromWishlist = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    user.wishlist = user.wishlist.filter(
      (id) => id.toString() !== req.params.courseId
    );
    await user.save();

    const populatedUser = await User.findById(req.user.id).populate({
      path: 'wishlist',
      populate: { path: 'instructor', select: 'name' },
    });

    res.status(200).json({
      success: true,
      message: 'Course removed from wishlist',
      data: populatedUser.wishlist,
    });
  } catch (error) {
    next(error);
  }
};