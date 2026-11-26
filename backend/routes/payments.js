const express = require('express');
const router = express.Router();
const {
  createOrder,
  verifyPayment,
  getMyPayments,
  getAllPayments,
  getPayment,
} = require('../controllers/paymentController');
const { protect, authorize } = require('../middleware/auth');

router.get('/my-payments', protect, getMyPayments);
router.get('/', protect, authorize('admin'), getAllPayments);
router.get('/:id', protect, getPayment);
router.post('/create-order/:courseId', protect, createOrder);
router.post('/verify', protect, verifyPayment);

module.exports = router;
