const SubscriptionPlan = require('../models/SubscriptionPlan');

const DEFAULT_PLANS = [
  {
    name: 'Basic',
    price: 199,
    duration: 30,
    currency: 'INR',
    status: 'active',
    isActive: true,
    sortOrder: 1,
    features: [
      'Publish unlimited draft courses',
      'Instructor dashboard access',
      'Basic analytics',
    ],
    description: 'A starter monthly plan for new instructors.',
  },
  {
    name: 'Pro',
    price: 499,
    duration: 90,
    currency: 'INR',
    status: 'active',
    isActive: true,
    sortOrder: 2,
    features: [
      'Publish unlimited courses',
      'Priority email support',
      'Advanced analytics',
    ],
    description: 'Quarterly plan for active instructors.',
  },
  {
    name: 'Premium',
    price: 999,
    duration: 365,
    currency: 'INR',
    status: 'active',
    isActive: true,
    sortOrder: 3,
    features: [
      'Yearly unlimited publishing',
      'Revenue and subscription insights',
      'Priority support and promotions',
    ],
    description: 'Best value yearly plan for power instructors.',
  },
];

const seedSubscriptionPlans = async () => {
  const existingCount = await SubscriptionPlan.countDocuments();

  if (existingCount > 0) {
    console.log(`[subscriptions] Skipped seeding: ${existingCount} plan(s) already exist`);
    return { seeded: false, count: existingCount };
  }

  await SubscriptionPlan.insertMany(DEFAULT_PLANS);
  console.log(`[subscriptions] Seeded ${DEFAULT_PLANS.length} default subscription plan(s)`);
  return { seeded: true, count: DEFAULT_PLANS.length };
};

module.exports = { seedSubscriptionPlans, DEFAULT_PLANS };