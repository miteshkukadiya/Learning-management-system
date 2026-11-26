const mongoose = require('mongoose');

const subscriptionPlanSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please enter a plan name'],
      trim: true,
    },
    price: {
      type: Number,
      required: [true, 'Please enter plan price'],
      min: [0, 'Price cannot be negative'],
    },
    duration: {
      type: Number,
      required: [true, 'Please enter plan duration'],
      min: [1, 'Duration must be at least 1 day'],
    },
    description: {
      type: String,
      default: '',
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
    features: {
      type: [String],
      default: [],
    },
    currency: {
      type: String,
      default: 'INR',
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
    },
  },
  {
    timestamps: true,
  }
);

subscriptionPlanSchema.index({ isActive: 1, createdAt: -1 });
subscriptionPlanSchema.index({ status: 1, sortOrder: 1, createdAt: -1 });

subscriptionPlanSchema.pre('save', function (next) {
  this.isActive = this.status === 'active';
  next();
});

module.exports = mongoose.model('SubscriptionPlan', subscriptionPlanSchema);