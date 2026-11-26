const Payment = require('../models/Payment');
const Enrollment = require('../models/Enrollment');
const Course = require('../models/Course');
const User = require('../models/User');
const { sendEmail } = require('../config/email');
const { getPublishedCourseVersion } = require('../services/courseVersionService');

const Razorpay = require('razorpay');

const getRazorpayInstance = () => {
  const key_id = process.env.RAZORPAY_KEY_ID;
  const key_secret = process.env.RAZORPAY_KEY_SECRET;

  if (!key_id || !key_secret) {
    const missing = [
      !key_id ? 'RAZORPAY_KEY_ID' : null,
      !key_secret ? 'RAZORPAY_KEY_SECRET' : null,
    ].filter(Boolean);

    const err = new Error(`Razorpay credentials missing: ${missing.join(', ')}`);
    err.statusCode = 500;
    throw err;
  }

  return new Razorpay({
    key_id,
    key_secret,
  });
};


// @desc    Create Razorpay order
// @route   POST /api/payments/create-order/:courseId
exports.createOrder = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.courseId);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found',
      });
    }

    // Check if already enrolled
    const existingEnrollment = await Enrollment.findOne({
      student: req.user.id,
      course: req.params.courseId,
    });

    if (existingEnrollment) {
      return res.status(400).json({
        success: false,
        message: 'You are already enrolled in this course',
      });
    }

    const amount = course.price * 100; // Razorpay expects amount in paisa

    console.log("Course Price:", course.price);
console.log("Amount:", amount);
console.log("KEY_ID:", process.env.RAZORPAY_KEY_ID);
console.log("KEY_SECRET:", process.env.RAZORPAY_KEY_SECRET ? "Loaded" : "Missing");

    const razorpay = getRazorpayInstance();

    const options = {
      amount,
      currency: 'INR',
      receipt: `rcpt_${Date.now()}`,
      notes: {
        userId: req.user.id,
        courseId: course._id.toString(),
      },
    };

    console.log("Creating Razorpay order...");
    console.log(options);

    const order = await razorpay.orders.create(options);


    // Create payment record
    const payment = await Payment.create({
      user: req.user.id,
      course: course._id,
      razorpayOrderId: order.id,
      amount: course.price,
      status: 'pending',
    });

    res.status(200).json({
      success: true,
      data: {
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        paymentId: payment._id,
      },
    });
  } catch (error) {
    // next(error);
    console.error("FULL ERROR:");
  console.dir(error, { depth: null });

  return res.status(500).json({
    success: false,
    error: error,
    message: error?.message || "Unknown Razorpay Error",
  });
  }
};

// @desc    Verify payment
// @route   POST /api/payments/verify
exports.verifyPayment = async (req, res, next) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, paymentId } = req.body;

    const crypto = require('crypto');
    const generated_signature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (generated_signature !== razorpay_signature) {
      // Update payment status to failed
      await Payment.findByIdAndUpdate(paymentId, {
        razorpayPaymentId: razorpay_payment_id,
        razorpaySignature: razorpay_signature,
        status: 'failed',
      });

      return res.status(400).json({
        success: false,
        message: 'Payment verification failed',
      });
    }

    // Get payment details
    const payment = await Payment.findById(paymentId);

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment record not found',
      });
    }

    // Idempotency: if already verified success, return existing enrollment if present
    if (payment.status === 'success') {
      const existingEnrollment = await Enrollment.findOne({
        student: req.user.id,
        course: payment.course,
      });

      return res.status(200).json({
        success: true,
        message: 'Payment already verified',
        data: {
          enrollment: existingEnrollment,
          course: await Course.findById(payment.course),
        },
      });
    }

    // Update payment status
    payment.razorpayPaymentId = razorpay_payment_id;
    payment.razorpaySignature = razorpay_signature;
    payment.status = 'success';
    await payment.save();

    const course = await Course.findById(payment.course);
    const courseVersion = course.isPublished ? await getPublishedCourseVersion(course) : null;

    // Atomically find or create the enrollment.
    // This prevents race conditions and ensures idempotency.
    const { value: enrollment, lastErrorObject: { updatedExisting } } = await Enrollment.findOneAndUpdate(
      {
        student: req.user.id,
        course: payment.course,
      },
      {
        $setOnInsert: {
          student: req.user.id,
          course: payment.course,
          courseVersion: courseVersion?._id,
          paymentStatus: 'paid',
        }
      },
      {
        new: true, // Return the modified document
        upsert: true, // Create it if it doesn't exist
        includeResultMetadata: true, // Get metadata about the operation
        paymentStatus: 'paid',
      }
    );

    // Add to user's enrolled courses (avoid duplicates)
    await User.findByIdAndUpdate(
      req.user.id,
      { $addToSet: { enrolledCourses: payment.course } },
      { new: true }
    );

    // Only increment enrollment count if a new enrollment document was created.
    // `updatedExisting` will be false if a new document was upserted.
    if (!updatedExisting) {
      course.enrollmentCount = (course.enrollmentCount || 0) + 1;
      await course.save();
    }


    // Send confirmation email
    const user = await User.findById(req.user.id);
    const emailHtml = `
      <h1>Course Purchase Confirmation</h1>
      <p>Hello ${user.name},</p>
      <p>Thank you for your purchase! You have successfully enrolled in <strong>${course.title}</strong>.</p>
      <p><strong>Payment Details:</strong></p>
      <ul>
        <li>Course: ${course.title}</li>
        <li>Amount: ₹${payment.amount}</li>
        <li>Order ID: ${razorpay_order_id}</li>
        <li>Payment ID: ${razorpay_payment_id}</li>
      </ul>
      <p>You can now start learning by accessing your enrolled courses.</p>
      <br>
      <p>Happy Learning!</p>
      <p>The LearnHub Team</p>
    `;

    try {
      await sendEmail({
        to: user.email,
        subject: 'Course Purchase Confirmation - LearnHub',
        html: emailHtml,
      });
    } catch (emailError) {
      console.error('Email sending failed:', emailError);
    }

    res.status(200).json({
      success: true,
      message: 'Payment verified and enrollment successful',
      data: {
        enrollment,
        course,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user's payment history
// @route   GET /api/payments/my-payments
exports.getMyPayments = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
    const query = { user: req.user.id, status: 'success' };
    const total = await Payment.countDocuments(query);
    const payments = await Payment.find(query)
      .populate('course', 'title thumbnail')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.status(200).json({
      success: true,
      payments,
      items: payments,
      total,
      page,
      pages: Math.ceil(total / limit),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all payments (admin)
// @route   GET /api/payments
exports.getAllPayments = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
    const totalPayments = await Payment.countDocuments();
    const totalAmountPayments = await Payment.find({ status: 'success' }).select('amount');
    const totalAmount = totalAmountPayments.reduce((sum, payment) => sum + payment.amount, 0);

    const payments = await Payment.find()
      .populate('user', 'name email')
      .populate('course', 'title')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.status(200).json({
      success: true,
      payments,
      items: payments,
      total: totalPayments,
      page,
      pages: Math.ceil(totalPayments / limit),
      totalAmount,
      totalPayments,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get payment by ID
// @route   GET /api/payments/:id
exports.getPayment = async (req, res, next) => {
  try {
    const payment = await Payment.findById(req.params.id)
      .populate('user', 'name email')
      .populate('course', 'title thumbnail');

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found',
      });
    }

    res.status(200).json({
      success: true,
      payment,
    });
  } catch (error) {
    next(error);
  }
};
