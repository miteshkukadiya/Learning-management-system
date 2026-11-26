const mongoose = require('mongoose');

const normalizeName = (value = '') => value.trim().replace(/\s+/g, ' ').toLowerCase();
const toSlug = (value = '') =>
  normalizeName(value)
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please enter category name'],
      trim: true,
      maxLength: [60, 'Category name cannot exceed 60 characters'],
    },
    normalizedName: {
      type: String,
      unique: true,
      index: true,
    },
    slug: {
      type: String,
      unique: true,
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

categorySchema.pre('validate', function (next) {
  if (this.name) {
    this.name = this.name.trim().replace(/\s+/g, ' ');
    this.normalizedName = normalizeName(this.name);
    this.slug = toSlug(this.name);
  }
  next();
});

module.exports = mongoose.model('Category', categorySchema);
