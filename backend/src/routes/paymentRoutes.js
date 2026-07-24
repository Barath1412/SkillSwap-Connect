const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const {
  getPaymentStatus,
  createPaymentIntent,
  confirmPayment,
  releaseEscrow,
  requestRefund,
  getPaymentHistory,
  getPaymentDetails,
  handleWebhook
} = require('../controllers/paymentController');

// Status & Webhook endpoints (no auth required)
router.get('/status', getPaymentStatus);
router.post('/webhook', express.raw({ type: 'application/json' }), handleWebhook);

// Protected routes
router.use(auth);

// Payment intent creation
router.post('/create-intent', createPaymentIntent);

// Confirm payment
router.post('/confirm', confirmPayment);

// Release escrow
router.post('/release-escrow', releaseEscrow);

// Request refund
router.post('/refund', requestRefund);

// Get payment history
router.get('/history', getPaymentHistory);

// Get payment details
router.get('/:paymentId', getPaymentDetails);

module.exports = router;
