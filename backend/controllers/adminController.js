const User = require('../models/User');
const Course = require('../models/Course');
const Payment = require('../models/Payment');
const Enrollment = require('../models/Enrollment');
const SubscriptionPayment = require('../models/SubscriptionPayment');
const InstructorSubscription = require('../models/InstructorSubscription');
const SubscriptionPlan = require('../models/SubscriptionPlan');
const Category = require('../models/Category');

//    Get admin dashboard stats
//   GET /api/admin/stats
exports.getStats = async (req, res, next) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalStudents = await User.countDocuments({ role: 'student' });
    const totalInstructors = await User.countDocuments({ role: 'instructor' });
    const pendingInstructors = await User.countDocuments({
      role: 'instructor',
      instructorStatus: 'pending',
    });
    const totalCourses = await Course.countDocuments();
    const publishedCourses = await Course.countDocuments({ isPublished: true });
    const pendingCourses = await Course.countDocuments({ status: 'pending' });

    const payments = await Payment.find({ status: 'success' });
    const totalRevenue = payments.reduce((sum, p) => sum + p.amount, 0);
    const totalEnrollments = await Enrollment.countDocuments();
    const subscriptionPayments = await SubscriptionPayment.find({ status: 'success' });
    const subscriptionRevenue = subscriptionPayments.reduce((sum, payment) => sum + payment.amount, 0);
    const activeSubscriptions = await InstructorSubscription.countDocuments({ status: 'active' });
    const expiredSubscriptions = await InstructorSubscription.countDocuments({ status: 'expired' });
    const totalPlans = await SubscriptionPlan.countDocuments();

    res.status(200).json({
      success: true,
      data: {
        users: {
          total: totalUsers,
          students: totalStudents,
          instructors: totalInstructors,
          pendingInstructors,
        },
        courses: {
          total: totalCourses,
          published: publishedCourses,
          pending: pendingCourses,
        },
        revenue: {
          total: totalRevenue,
          transactions: payments.length,
          subscriptionTotal: subscriptionRevenue,
          combinedTotal: totalRevenue + subscriptionRevenue,
        },
        subscriptions: {
          plans: totalPlans,
          active: activeSubscriptions,
          expired: expiredSubscriptions,
          transactions: subscriptionPayments.length,
        },
        enrollments: {
          total: totalEnrollments,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

//    Get all users
//   GET /api/admin/users
exports.getUsers = async (req, res, next) => {
  try {
    const { role, search, page = 1, limit = 10 } = req.query;

    const query = {};
    if (role) query.role = role;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const users = await User.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await User.countDocuments(query);

    res.status(200).json({
      success: true,
      users,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
    });
  } catch (error) {
    next(error);
  }
};

//    Get single user
//   GET /api/admin/users/:id
exports.getUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id)
      .populate('enrolledCourses', 'title thumbnail');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

//    Update user
//   PUT /api/admin/users/:id
exports.updateUser = async (req, res, next) => {
  try {
    const { name, email, role, instructorStatus } = req.body;

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    user.name = name || user.name;
    user.email = email || user.email;
    user.role = role || user.role;
    user.instructorStatus = instructorStatus || user.instructorStatus;

    await user.save();

    res.status(200).json({
      success: true,
      message: 'User updated successfully',
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

//    Delete user
//   DELETE /api/admin/users/:id
exports.deleteUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    if (user.role === 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Cannot delete admin user',
      });
    }

    await user.deleteOne();

    res.status(200).json({
      success: true,
      message: 'User deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

//    Approve/reject instructor
//   PUT /api/admin/instructors/:id/status
exports.updateInstructorStatus = async (req, res, next) => {
  try {
    const { status } = req.body;

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status',
      });
    }

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    if (user.role !== 'instructor') {
      return res.status(400).json({
        success: false,
        message: 'User is not an instructor',
      });
    }

    user.instructorStatus = status;
    await user.save();

    res.status(200).json({
      success: true,
      message: `Instructor ${status} successfully`,
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

//     Get all courses (admin)
//   GET /api/admin/courses
exports.getAllCourses = async (req, res, next) => {
  try {
    const { status, search, page = 1, limit = 10 } = req.query;

    const query = {};
    if (status) query.status = status;
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const courses = await Course.find(query)
      .populate('instructor', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Course.countDocuments(query);

    res.status(200).json({
      success: true,
      courses,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
    });
  } catch (error) {
    next(error);
  }
};

//    Update course status
//   PUT /api/admin/courses/:id/status
exports.updateCourseStatus = async (req, res, next) => {
  try {
    const { status } = req.body;

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status',
      });
    }

    const course = await Course.findById(req.params.id);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found',
      });
    }

    course.status = status;
    course.isPublished = status === 'approved';
    await course.save();

    res.status(200).json({
      success: true,
      message: `Course ${status} successfully`,
      data: course,
    });
  } catch (error) {
    next(error);
  }
};

//     Get all categories (admin)
//   GET /api/admin/categories
exports.getCategories = async (req, res, next) => {
  try {
    const categories = await Category.find({ isActive: true })
      .sort({ name: 1 })
      .select('name slug createdAt updatedAt');

    res.status(200).json({
      success: true,
      data: categories,
    });
  } catch (error) {
    next(error);
  }
};

//     Create category (admin)
//    POST /api/admin/categories
exports.createCategory = async (req, res, next) => {
  try {
    const { name } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Category name is required',
      });
    }

    const category = await Category.create({
      name,
      createdBy: req.user.id,
      updatedBy: req.user.id,
    });

    res.status(201).json({
      success: true,
      message: 'Category created successfully',
      data: category,
    });
  } catch (error) {
    next(error);
  }
};

//    Get revenue data
//    GET /api/admin/revenue
exports.getRevenueData = async (req, res, next) => {
  try {
    const { period = '30days' } = req.query;

    let startDate = new Date();
    if (period === '7days') {
      startDate.setDate(startDate.getDate() - 7);
    } else if (period === '30days') {
      startDate.setDate(startDate.getDate() - 30);
    } else if (period === '90days') {
      startDate.setDate(startDate.getDate() - 90);
    } else {
      startDate = new Date(0);
    }

    const payments = await Payment.find({
      status: 'success',
      createdAt: { $gte: startDate },
    })
      .populate('course', 'title')
      .sort({ createdAt: -1 });

    const subscriptionPayments = await SubscriptionPayment.find({
      status: 'success',
      createdAt: { $gte: startDate },
    })
      .populate('plan', 'name')
      .populate('instructor', 'name')
      .sort({ createdAt: -1 });

    const totalRevenue = payments.reduce((sum, p) => sum + p.amount, 0);
    const subscriptionRevenue = subscriptionPayments.reduce((sum, payment) => sum + payment.amount, 0);
    const combinedRevenue = totalRevenue + subscriptionRevenue;

    // Group by date
    const revenueByDate = {};
    payments.forEach((p) => {
      const date = p.createdAt.toISOString().split('T')[0];
      revenueByDate[date] = (revenueByDate[date] || 0) + p.amount;
    });

    subscriptionPayments.forEach((p) => {
      const date = p.createdAt.toISOString().split('T')[0];
      revenueByDate[date] = (revenueByDate[date] || 0) + p.amount;
    });

    // Group by course
    const revenueByCourse = {};
    payments.forEach((p) => {
      const courseTitle = p.course.title;
      revenueByCourse[courseTitle] = (revenueByCourse[courseTitle] || 0) + p.amount;
    });

    res.status(200).json({
      success: true,
      data: {
        totalRevenue: combinedRevenue,
        transactionCount: payments.length + subscriptionPayments.length,
        courseRevenue: totalRevenue,
        subscriptionRevenue,
        revenueByDate,
        revenueByCourse,
        recentPayments: payments.slice(0, 10),
        recentSubscriptionPayments: subscriptionPayments.slice(0, 10),
      },
    });
  } catch (error) {
    next(error);
  }
};

//    Get recent activity
//   GET /api/admin/activity
exports.getRecentActivity = async (req, res, next) => {
  try {
    const recentUsers = await User.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .select('name email role createdAt');

    const recentEnrollments = await Enrollment.find()
      .populate('student', 'name')
      .populate('course', 'title')
      .sort({ enrolledAt: -1 })
      .limit(5);

    const recentPayments = await Payment.find({ status: 'success' })
      .populate('user', 'name')
      .populate('course', 'title')
      .sort({ createdAt: -1 })
      .limit(5);

    res.status(200).json({
      success: true,
      data: {
        recentUsers,
        recentEnrollments,
        recentPayments,
      },
    });
  } catch (error) {
    next(error);
  }
};
