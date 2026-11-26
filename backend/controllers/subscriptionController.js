const SubscriptionPlan = require('../models/SubscriptionPlan');
const InstructorSubscription = require('../models/InstructorSubscription');
const SubscriptionPayment = require('../models/SubscriptionPayment');
const User = require('../models/User');
const {
  buildSubscriptionSummary,
  createSubscriptionOrder,
  ensureSubscriptionPlans,
  getCurrentInstructorSubscription,
  listPlans,
  verifySubscriptionPayment,
} = require('../services/subscriptionService');

const resolveSearchInstructorIds = async (search) => {
  if (!search) return null;

  const users = await User.find({
    role: 'instructor',
    $or: [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
    ],
  }).select('_id');

  return users.map((user) => user._id);
};

const parsePlanFeatures = ({ features, featuresText }) => {
  const rawFeatures = Array.isArray(features)
    ? features
    : typeof features === 'string'
      ? (() => {
          try {
            const parsed = JSON.parse(features);
            return Array.isArray(parsed) ? parsed : features.split('\n');
          } catch {
            return features.split('\n');
          }
        })()
      : typeof featuresText === 'string'
        ? featuresText.split('\n')
        : [];

  return rawFeatures
    .map((feature) => String(feature).trim())
    .filter(Boolean);
};

const parsePlanStatus = (status, isActive) => {
  if (status === 'active' || status === 'inactive') {
    return status;
  }

  if (typeof isActive === 'boolean') {
    return isActive ? 'active' : 'inactive';
  }

  return undefined;
};

exports.getPlans = async (req, res, next) => {
  try {
    await ensureSubscriptionPlans();
    const plans = await listPlans({ includeInactive: req.user?.role === 'admin' });

    res.status(200).json({
      success: true,
      plans,
    });
  } catch (error) {
    next(error);
  }
};

exports.createPlan = async (req, res, next) => {
  try {
    const {
      name,
      price,
      duration,
      description = '',
      currency = 'INR',
      sortOrder = 0,
      isActive = true,
      status,
      features,
      featuresText,
    } = req.body;

    const normalizedStatus = parsePlanStatus(status, isActive) || 'active';

    const plan = await SubscriptionPlan.create({
      name,
      features: parsePlanFeatures({ features, featuresText }),
      price,
      duration,
      description,
      currency,
      sortOrder,
      status: normalizedStatus,
      isActive: normalizedStatus === 'active',
      createdBy: req.user.id,
      updatedBy: req.user.id,
    });

    res.status(201).json({
      success: true,
      message: 'Subscription plan created successfully',
      data: plan,
    });
  } catch (error) {
    next(error);
  }
};

exports.updatePlan = async (req, res, next) => {
  try {
    const plan = await SubscriptionPlan.findById(req.params.id);

    if (!plan) {
      return res.status(404).json({ success: false, message: 'Plan not found' });
    }

    const {
      name,
      features,
      featuresText,
      price,
      duration,
      description,
      currency,
      sortOrder,
      isActive,
      status,
    } = req.body;

    if (name !== undefined) plan.name = name;
    if (features !== undefined || featuresText !== undefined) plan.features = parsePlanFeatures({ features, featuresText });
    if (price !== undefined) plan.price = Number(price);
    if (duration !== undefined) plan.duration = Number(duration);
    if (description !== undefined) plan.description = description;
    if (currency !== undefined) plan.currency = currency;
    if (sortOrder !== undefined) plan.sortOrder = Number(sortOrder);
    const normalizedStatus = parsePlanStatus(status, isActive);
    if (normalizedStatus !== undefined) plan.status = normalizedStatus;
    plan.updatedBy = req.user.id;

    if (isActive === false || normalizedStatus === 'inactive') {
      plan.status = 'inactive';
    }

    if (normalizedStatus !== undefined) {
      plan.isActive = normalizedStatus === 'active';
    }

    await plan.save();

    res.status(200).json({
      success: true,
      message: 'Subscription plan updated successfully',
      data: plan,
    });
  } catch (error) {
    next(error);
  }
};

exports.deletePlan = async (req, res, next) => {
  try {
    const plan = await SubscriptionPlan.findById(req.params.id);

    if (!plan) {
      return res.status(404).json({ success: false, message: 'Plan not found' });
    }

    await plan.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Subscription plan deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

exports.getCurrentSubscription = async (req, res, next) => {
  try {
    const subscription = await getCurrentInstructorSubscription(req.user.id);

    res.status(200).json({
      success: true,
      data: buildSubscriptionSummary(subscription),
    });
  } catch (error) {
    next(error);
  }
};

exports.createOrder = async (req, res, next) => {
  try {
    const { planId, type = 'purchase' } = req.body;

    if (!planId) {
      return res.status(400).json({ success: false, message: 'Plan is required' });
    }

    const data = await createSubscriptionOrder({
      instructorId: req.user.id,
      planId,
      createdBy: req.user.id,
      type,
    });

    res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
};

exports.renewSubscription = async (req, res, next) => {
  try {
    const currentSubscription = await getCurrentInstructorSubscription(req.user.id);
    const planId = req.body.planId || currentSubscription?.plan?._id;

    if (!planId) {
      return res.status(400).json({ success: false, message: 'Plan is required to renew' });
    }

    const data = await createSubscriptionOrder({
      instructorId: req.user.id,
      planId,
      createdBy: req.user.id,
      type: 'renewal',
    });

    res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
};

exports.verifyPayment = async (req, res, next) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, paymentId } = req.body;

    if (!paymentId || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        success: false,
        message: 'Missing payment verification data',
      });
    }

    const result = await verifySubscriptionPayment({
      paymentId,
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature,
      actorId: req.user.id,
    });

    res.status(200).json({
      success: true,
      message: result.alreadyVerified
        ? 'Payment already verified'
        : result.isRenewal
          ? 'Subscription renewed successfully'
          : 'Subscription activated successfully',
      data: {
        payment: result.payment,
        subscription: result.subscription,
        isRenewal: result.isRenewal,
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.getMyPayments = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
    const query = { instructor: req.user.id };
    const total = await SubscriptionPayment.countDocuments(query);
    const payments = await SubscriptionPayment.find(query)
      .populate('plan', 'name price duration description')
      .populate('subscription', 'status startDate expiryDate renewalDate')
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

exports.getAdminPayments = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
    const totalPayments = await SubscriptionPayment.countDocuments();
    const payments = await SubscriptionPayment.find()
      .populate('instructor', 'name email profileImage')
      .populate('plan', 'name price duration description')
      .populate('subscription', 'status startDate expiryDate renewalDate')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    const totalAmountPayments = await SubscriptionPayment.find({ status: 'success' }).select('amount');
    const totalAmount = totalAmountPayments
      .reduce((sum, payment) => sum + payment.amount, 0);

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

exports.getAdminSubscriptions = async (req, res, next) => {
  try {
    const { status, search, page = 1, limit = 10, expiringWithin } = req.query;

    const instructorIds = await resolveSearchInstructorIds(search);
    const query = {};

    if (status) query.status = status;
    if (instructorIds) query.instructor = { $in: instructorIds };

    const subscriptions = await InstructorSubscription.find(query)
      .populate('instructor', 'name email profileImage role instructorStatus')
      .populate('plan', 'name price duration description isActive')
      .populate('createdBy', 'name email role')
      .populate('updatedBy', 'name email role')
      .sort({ updatedAt: -1 });

    const now = new Date();
    let filtered = subscriptions;

    if (expiringWithin) {
      const days = Number(expiringWithin);
      const cutoff = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
      filtered = filtered.filter(
        (subscription) =>
          subscription.status === 'active' &&
          subscription.expiryDate &&
          subscription.expiryDate >= now &&
          subscription.expiryDate <= cutoff
      );
    }

    const skip = (Number(page) - 1) * Number(limit);
    const items = filtered.slice(skip, skip + Number(limit));

    res.status(200).json({
      success: true,
      subscriptions: items,
      total: filtered.length,
      page: Number(page),
      pages: Math.ceil(filtered.length / Number(limit)) || 1,
    });
  } catch (error) {
    next(error);
  }
};

exports.updateSubscriptionStatus = async (req, res, next) => {
  try {
    const { status } = req.body;

    if (!['active', 'inactive', 'expired'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }

    const subscription = await InstructorSubscription.findById(req.params.id);

    if (!subscription) {
      return res.status(404).json({ success: false, message: 'Subscription not found' });
    }

    subscription.status = status;
    subscription.updatedBy = req.user.id;

    if (status === 'active' && subscription.plan) {
      const plan = await SubscriptionPlan.findById(subscription.plan);
      const now = new Date();
      const baseDate = subscription.expiryDate && subscription.expiryDate > now ? subscription.expiryDate : now;

      subscription.startDate = subscription.startDate || now;
      subscription.expiryDate = new Date(baseDate.getTime() + Number(plan?.duration || 30) * 24 * 60 * 60 * 1000);
      subscription.renewalDate = subscription.expiryDate;
    }

    await subscription.save();

    res.status(200).json({
      success: true,
      message: 'Subscription status updated successfully',
      data: await subscription.populate([
        { path: 'plan', select: 'name price duration description isActive' },
        { path: 'instructor', select: 'name email profileImage role instructorStatus' },
      ]),
    });
  } catch (error) {
    next(error);
  }
};