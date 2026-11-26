const crypto = require('crypto');
const Razorpay = require('razorpay');
const SubscriptionPlan = require('../models/SubscriptionPlan');
const InstructorSubscription = require('../models/InstructorSubscription');
const SubscriptionPayment = require('../models/SubscriptionPayment');
const User = require('../models/User');
const { sendEmail } = require('../config/email');
const { seedSubscriptionPlans } = require('../scripts/seedSubscriptionPlans');

const getRazorpayInstance = () => {
  const key_id = process.env.RAZORPAY_KEY_ID;
  const key_secret = process.env.RAZORPAY_KEY_SECRET;

  if (!key_id || !key_secret) {
    const missing = [!key_id ? 'RAZORPAY_KEY_ID' : null, !key_secret ? 'RAZORPAY_KEY_SECRET' : null].filter(Boolean);
    const err = new Error(`Razorpay credentials missing: ${missing.join(', ')}`);
    err.statusCode = 500;
    throw err;
  }

  return new Razorpay({ key_id, key_secret });
};

  const ensureSubscriptionPlans = async () => {
    await seedSubscriptionPlans();
  };

const addDays = (date, days) => new Date(date.getTime() + Number(days) * 24 * 60 * 60 * 1000);

const getDaysRemaining = (expiryDate) => {
  if (!expiryDate) return 0;
  const diff = new Date(expiryDate).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / (24 * 60 * 60 * 1000)));
};

const populateSubscription = (subscription) => {
  if (!subscription) return null;
  return subscription.populate([
    { path: 'plan', select: 'name price duration description isActive' },
    { path: 'instructor', select: 'name email profileImage role instructorStatus' },
    { path: 'createdBy', select: 'name email role' },
    { path: 'updatedBy', select: 'name email role' },
  ]);
};

const buildSubscriptionSummary = (subscription) => {
  if (!subscription) {
    return {
      status: 'inactive',
      daysRemaining: 0,
      plan: null,
      startDate: null,
      expiryDate: null,
      renewalDate: null,
      amount: 0,
      currency: 'INR',
    };
  }

  return {
    _id: subscription._id,
    status: subscription.status,
    daysRemaining: getDaysRemaining(subscription.expiryDate),
    plan: subscription.plan,
    instructor: subscription.instructor,
    startDate: subscription.startDate,
    expiryDate: subscription.expiryDate,
    renewalDate: subscription.renewalDate,
    amount: subscription.amount,
    currency: subscription.currency,
    transactionId: subscription.transactionId,
    razorpayOrderId: subscription.razorpayOrderId,
    razorpayPaymentId: subscription.razorpayPaymentId,
  };
};

const sendStatusEmail = async ({ user, plan, subscription, subject }) => {
  if (!user?.email) return;

  const html = `
    <h1>${subject}</h1>
    <p>Hello ${user.name},</p>
    <p>Your instructor subscription for <strong>${plan.name}</strong> is now <strong>${subscription.status}</strong>.</p>
    <ul>
      <li>Plan: ${plan.name}</li>
      <li>Amount: ₹${subscription.amount}</li>
      <li>Start date: ${subscription.startDate ? subscription.startDate.toDateString() : 'N/A'}</li>
      <li>Expiry date: ${subscription.expiryDate ? subscription.expiryDate.toDateString() : 'N/A'}</li>
    </ul>
    <p>You can manage the subscription from your instructor dashboard.</p>
    <p>The LearnHub Team</p>
  `;

  await sendEmail({
    to: user.email,
    subject,
    html,
  });
};

const expireSubscription = async (subscription) => {
  if (!subscription || subscription.status !== 'active') return subscription;
  if (!subscription.expiryDate || subscription.expiryDate > new Date()) return subscription;

  subscription.status = 'expired';
  await subscription.save();

  const user = await User.findById(subscription.instructor).select('name email');
  const plan = await SubscriptionPlan.findById(subscription.plan).select('name');

  try {
    await sendStatusEmail({
      user,
      plan: plan || { name: 'Subscription' },
      subscription,
      subject: 'Your LearnHub subscription has expired',
    });
  } catch (error) {
    console.error('Subscription expiry email failed:', error.message);
  }

  return populateSubscription(subscription);
};

const expireDueSubscriptions = async () => {
  const overdue = await InstructorSubscription.find({
    status: 'active',
    expiryDate: { $lte: new Date() },
  });

  for (const subscription of overdue) {
    await expireSubscription(subscription);
  }

  return overdue.length;
};

const getCurrentInstructorSubscription = async (instructorId) => {
  const subscription = await InstructorSubscription.findOne({ instructor: instructorId });

  if (!subscription) return null;

  if (subscription.status === 'active' && subscription.expiryDate && subscription.expiryDate <= new Date()) {
    return expireSubscription(subscription);
  }

  return populateSubscription(subscription);
};

const createSubscriptionOrder = async ({ instructorId, planId, createdBy, type = 'purchase' }) => {
  const plan = await SubscriptionPlan.findById(planId);

  if (!plan) {
    const error = new Error('Subscription plan not found');
    error.statusCode = 404;
    throw error;
  }

  if (!plan.isActive) {
    const error = new Error('Selected plan is inactive');
    error.statusCode = 400;
    throw error;
  }

  const razorpay = getRazorpayInstance();
  const amount = Math.round(Number(plan.price) * 100);

  console.info('[subscriptions] Creating Razorpay order', {
    instructorId: instructorId.toString(),
    planId: plan._id.toString(),
    type,
    amount,
  });

  const order = await razorpay.orders.create({
    amount,
    currency: 'INR',
    receipt: `sub_${Date.now()}`,
    notes: {
      instructorId: instructorId.toString(),
      planId: plan._id.toString(),
      type,
    },
  });

  const payment = await SubscriptionPayment.create({
    instructor: instructorId,
    plan: plan._id,
    type,
    razorpayOrderId: order.id,
    amount: plan.price,
    currency: order.currency || 'INR',
    status: 'pending',
    createdBy: createdBy || instructorId,
    updatedBy: createdBy || instructorId,
  });

  console.info('[subscriptions] Subscription payment record created', {
    paymentId: payment._id.toString(),
    razorpayOrderId: order.id,
  });

  return {
    orderId: order.id,
    amount: order.amount,
    currency: order.currency,
    paymentId: payment._id,
    plan: {
      _id: plan._id,
      name: plan.name,
      price: plan.price,
      duration: plan.duration,
      description: plan.description,
    },
  };
};

const activateOrRenewSubscription = async ({ payment, paymentId, actorId }) => {
  const plan = await SubscriptionPlan.findById(payment.plan);
  if (!plan) {
    const error = new Error('Subscription plan not found');
    error.statusCode = 404;
    throw error;
  }

  const existingSubscription = await InstructorSubscription.findOne({ instructor: payment.instructor });
  const now = new Date();
  const isRenewal = Boolean(
    existingSubscription &&
      existingSubscription.status === 'active' &&
      existingSubscription.expiryDate &&
      existingSubscription.expiryDate > now
  );

  const startDate = isRenewal && existingSubscription.startDate ? existingSubscription.startDate : now;
  const baseExpiry = isRenewal && existingSubscription.expiryDate ? existingSubscription.expiryDate : now;
  const expiryDate = addDays(baseExpiry, plan.duration);

  const subscription = existingSubscription || new InstructorSubscription({ instructor: payment.instructor });

  subscription.plan = plan._id;
  subscription.status = 'active';
  subscription.startDate = startDate;
  subscription.expiryDate = expiryDate;
  subscription.renewalDate = expiryDate;
  subscription.transactionId = payment.razorpayPaymentId || paymentId;
  subscription.razorpayOrderId = payment.razorpayOrderId;
  subscription.razorpayPaymentId = payment.razorpayPaymentId;
  subscription.razorpaySignature = payment.razorpaySignature;
  subscription.amount = payment.amount;
  subscription.currency = payment.currency || 'INR';
  subscription.createdBy = subscription.createdBy || payment.createdBy || payment.instructor;
  subscription.updatedBy = actorId || payment.updatedBy || payment.instructor;

  await subscription.save();

  const populated = await populateSubscription(subscription);
  const user = await User.findById(payment.instructor).select('name email');

  try {
    await sendStatusEmail({
      user,
      plan,
      subscription: populated,
      subject: isRenewal ? 'Your LearnHub subscription has been renewed' : 'Your LearnHub subscription is active',
    });
  } catch (error) {
    console.error('Subscription email failed:', error.message);
  }

  return {
    subscription: populated,
    isRenewal,
  };
};

const verifySubscriptionPayment = async ({ paymentId, razorpayOrderId, razorpayPaymentId, razorpaySignature, actorId }) => {
  console.info('[subscriptions] Verifying payment', {
    paymentId: paymentId?.toString?.() || paymentId,
    razorpayOrderId,
    razorpayPaymentId,
  });

  const payment = await SubscriptionPayment.findById(paymentId);

  if (!payment) {
    const error = new Error('Subscription payment record not found');
    error.statusCode = 404;
    throw error;
  }

  if (payment.razorpayOrderId !== razorpayOrderId) {
    const error = new Error('Payment order mismatch');
    error.statusCode = 400;
    throw error;
  }

  if (payment.status === 'success') {
    const subscription = await getCurrentInstructorSubscription(payment.instructor);
    return { payment, subscription, alreadyVerified: true };
  }

  const generatedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');

  if (generatedSignature !== razorpaySignature) {
    payment.status = 'failed';
    payment.razorpayPaymentId = razorpayPaymentId;
    payment.razorpaySignature = razorpaySignature;
    payment.updatedBy = actorId || payment.instructor;
    await payment.save();

    const error = new Error('Payment verification failed');
    error.statusCode = 400;
    throw error;
  }

  payment.status = 'success';
  payment.razorpayPaymentId = razorpayPaymentId;
  payment.razorpaySignature = razorpaySignature;
  payment.transactionId = razorpayPaymentId;
  payment.updatedBy = actorId || payment.instructor;
  await payment.save();

  const result = await activateOrRenewSubscription({ payment, paymentId, actorId });
  payment.subscription = result.subscription._id;
  await payment.save();

  return {
    payment,
    subscription: result.subscription,
    isRenewal: result.isRenewal,
    alreadyVerified: false,
  };
};

const listPlans = async ({ includeInactive = false } = {}) => {
  const query = includeInactive ? {} : { isActive: true };
  await ensureSubscriptionPlans();
  console.info('[subscriptions] Fetching plans', query);
  return SubscriptionPlan.find(query).sort({ sortOrder: 1, createdAt: -1 });
};

module.exports = {
  addDays,
  buildSubscriptionSummary,
  createSubscriptionOrder,
  expireDueSubscriptions,
  ensureSubscriptionPlans,
  getCurrentInstructorSubscription,
  getDaysRemaining,
  listPlans,
  populateSubscription,
  verifySubscriptionPayment,
};