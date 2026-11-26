const Category = require('../models/Category');

const DEFAULT_CATEGORIES = [
  'Programming',
  'Web Development',
  'Mobile Development',
  'Data Science',
  'Machine Learning',
  'DevOps',
  'Cloud Computing',
  'Database',
  'UI/UX Design',
  'Business',
  'Marketing',
  'Finance',
  'Other',
];

const seedCategories = async () => {
  const existingCount = await Category.countDocuments();

  if (existingCount > 0) {
    console.log(`[categories] Skipped seeding: ${existingCount} category(ies) already exist`);
    return { seeded: false, count: existingCount };
  }

  await Category.insertMany(DEFAULT_CATEGORIES.map((name) => ({ name })), { ordered: false });
  console.log(`[categories] Seeded ${DEFAULT_CATEGORIES.length} default category(ies)`);
  return { seeded: true, count: DEFAULT_CATEGORIES.length };
};

module.exports = { seedCategories, DEFAULT_CATEGORIES };
