const express = require('express');
const router = express.Router();
const {
  getPlans,
  createPlan,
  updatePlan,
  deletePlan,
  getCurrentSubscription,
  createOrder,
  renewSubscription,
  verifyPayment,
  getMyPayments,
  getAdminPayments,
  getAdminSubscriptions,
  updateSubscriptionStatus,
} = require('../controllers/subscriptionController');
const { protect, authorize } = require('../middleware/auth');

router.get('/plans', getPlans);
router.get('/current', protect, authorize('instructor', 'admin'), getCurrentSubscription);
router.get('/my/payments', protect, authorize('instructor', 'admin'), getMyPayments);
router.post('/orders', protect, authorize('instructor', 'admin'), createOrder);
router.post('/renew', protect, authorize('instructor', 'admin'), renewSubscription);
router.post('/verify', protect, authorize('instructor', 'admin'), verifyPayment);

router.get('/admin/plans', protect, authorize('admin'), getPlans);
router.post('/admin/plans', protect, authorize('admin'), createPlan);
router.put('/admin/plans/:id', protect, authorize('admin'), updatePlan);
router.delete('/admin/plans/:id', protect, authorize('admin'), deletePlan);
router.get('/admin/subscriptions', protect, authorize('admin'), getAdminSubscriptions);
router.put('/admin/subscriptions/:id/status', protect, authorize('admin'), updateSubscriptionStatus);
router.get('/admin/payments', protect, authorize('admin'), getAdminPayments);

module.exports = router;