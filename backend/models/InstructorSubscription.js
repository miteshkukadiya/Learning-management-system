const mongoose = require('mongoose');

const instructorSubscriptionSchema = new mongoose.Schema(
  {
    instructor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    plan: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SubscriptionPlan',
      required: true,
    },
    status: {
      type: String,
      enum: ['inactive', 'active', 'expired'],
      default: 'inactive',
    },
    startDate: {
      type: Date,
    },
    expiryDate: {
      type: Date,
      index: true,
    },
    renewalDate: {
      type: Date,
    },
    transactionId: {
      type: String,
    },
    razorpayOrderId: {
      type: String,
      unique: true,
      sparse: true,
    },
    razorpayPaymentId: {
      type: String,
      unique: true,
      sparse: true,
    },
    razorpaySignature: {
      type: String,
    },
    amount: {
      type: Number,
      required: true,
      default: 0,
    },
    currency: {
      type: String,
      default: 'INR',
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

instructorSubscriptionSchema.index({ instructor: 1, status: 1, expiryDate: 1 });

module.exports = mongoose.model('InstructorSubscription', instructorSubscriptionSchema);