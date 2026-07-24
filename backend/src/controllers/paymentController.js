let stripe = null;

if (process.env.STRIPE_SECRET_KEY) {
  try {
    stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
  } catch (err) {
    console.warn('⚠️ Stripe initialization failed:', err.message);
  }
} else {
  console.warn('⚠️ STRIPE_SECRET_KEY is missing from environment. Payments API will operate in fallback mode.');
}

const Payment = require('../models/Payment');
const Deal = require('../models/Deal');
const User = require('../models/User');

const checkPaymentsEnabled = (res) => {
  if (!stripe || !process.env.STRIPE_SECRET_KEY) {
    res.status(503).json({ error: "Payments are not configured", enabled: false });
    return false;
  }
  return true;
};

// Check payments status
const getPaymentStatus = (req, res) => {
  const isEnabled = !!stripe && !!process.env.STRIPE_SECRET_KEY;
  if (!isEnabled) {
    return res.status(503).json({ error: "Payments are not configured", enabled: false });
  }
  res.json({ enabled: true });
};

// Create payment intent for a deal
const createPaymentIntent = async (req, res) => {
  if (!checkPaymentsEnabled(res)) return;

  try {
    const { dealId, pricingTier } = req.body;
    const userId = req.user.id;

    const deal = await Deal.findById(dealId).populate('listing');
    if (!deal) {
      return res.status(404).json({ message: 'Deal not found' });
    }

    if (deal.buyer.toString() !== userId) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    let amount = 0;
    const listing = deal.listing;
    
    if (listing.pricing && listing.pricing[pricingTier]) {
      amount = listing.pricing[pricingTier].price * 100;
    } else {
      amount = (listing.price || 0) * 100;
    }

    const commissionRate = 0.05;
    const commissionAmount = Math.round(amount * commissionRate);

    const payment = new Payment({
      deal: dealId,
      payer: userId,
      payee: deal.seller,
      amount: amount,
      commissionAmount: commissionAmount,
      commissionRate: commissionRate,
      description: `Payment for ${listing.title}`,
      escrowStatus: 'pending'
    });

    await payment.save();

    const paymentIntent = await stripe.paymentIntents.create({
      amount: amount,
      currency: 'usd',
      metadata: {
        paymentId: payment._id.toString(),
        dealId: dealId,
        userId: userId
      },
      description: `Payment for ${listing.title}`,
      automatic_payment_methods: {
        enabled: true,
      },
    });

    payment.stripePaymentIntentId = paymentIntent.id;
    await payment.save();

    res.json({
      clientSecret: paymentIntent.client_secret,
      paymentId: payment._id
    });
  } catch (error) {
    console.error('Error creating payment intent:', error);
    res.status(500).json({ message: 'Failed to create payment intent', error: error.message });
  }
};

// Confirm payment and update deal status
const confirmPayment = async (req, res) => {
  if (!checkPaymentsEnabled(res)) return;

  try {
    const { paymentId } = req.body;
    const userId = req.user.id;

    const payment = await Payment.findById(paymentId);
    if (!payment) {
      return res.status(404).json({ message: 'Payment not found' });
    }

    if (payment.payer.toString() !== userId) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    const paymentIntent = await stripe.paymentIntents.retrieve(payment.stripePaymentIntentId);

    if (paymentIntent.status === 'succeeded') {
      payment.status = 'completed';
      payment.escrowStatus = 'held';
      payment.paidAt = new Date();
      await payment.save();

      const deal = await Deal.findById(payment.deal);
      if (deal) {
        deal.status = 'accepted';
        deal.startDate = new Date();
        await deal.save();
      }

      res.json({ message: 'Payment confirmed and held in escrow', payment });
    } else {
      res.status(400).json({ message: 'Payment incomplete', status: paymentIntent.status });
    }
  } catch (error) {
    console.error('Error confirming payment:', error);
    res.status(500).json({ message: 'Failed to confirm payment', error: error.message });
  }
};

// Release escrow funds to seller
const releaseEscrow = async (req, res) => {
  if (!checkPaymentsEnabled(res)) return;

  try {
    const { paymentId } = req.body;
    const userId = req.user.id;

    const payment = await Payment.findById(paymentId);
    if (!payment) {
      return res.status(404).json({ message: 'Payment not found' });
    }

    if (payment.payer.toString() !== userId) {
      return res.status(403).json({ message: 'Only buyer can release escrow funds' });
    }

    if (payment.escrowStatus !== 'held') {
      return res.status(400).json({ message: 'Escrow funds are not held' });
    }

    payment.escrowStatus = 'released';
    payment.releasedAt = new Date();
    await payment.save();

    await User.findByIdAndUpdate(payment.payee, {
      $inc: { earnings: payment.netAmount / 100 }
    });

    res.json({ message: 'Escrow released to seller', payment });
  } catch (error) {
    console.error('Error releasing escrow:', error);
    res.status(500).json({ message: 'Failed to release escrow', error: error.message });
  }
};

// Request refund
const requestRefund = async (req, res) => {
  if (!checkPaymentsEnabled(res)) return;

  try {
    const { paymentId, reason } = req.body;
    const userId = req.user.id;

    const payment = await Payment.findById(paymentId);
    if (!payment) {
      return res.status(404).json({ message: 'Payment not found' });
    }

    if (payment.payer.toString() !== userId) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    if (payment.escrowStatus !== 'held') {
      return res.status(400).json({ message: 'Cannot refund funds that are not in escrow' });
    }

    const refund = await stripe.refunds.create({
      payment_intent: payment.stripePaymentIntentId,
      reason: 'requested_by_customer'
    });

    payment.status = 'refunded';
    payment.escrowStatus = 'refunded';
    payment.refundedAt = new Date();
    payment.refundReason = reason;
    await payment.save();

    const deal = await Deal.findById(payment.deal);
    if (deal) {
      deal.status = 'cancelled';
      await deal.save();
    }

    res.json({ message: 'Refund issued successfully', payment, refund });
  } catch (error) {
    console.error('Error issuing refund:', error);
    res.status(500).json({ message: 'Failed to issue refund', error: error.message });
  }
};

// Webhook handler
const handleWebhook = async (req, res) => {
  if (!stripe || !process.env.STRIPE_SECRET_KEY) {
    return res.status(503).json({ error: "Payments are not configured", enabled: false });
  }
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  res.json({ received: true });
};

// Get payment history
const getPaymentHistory = async (req, res) => {
  if (!checkPaymentsEnabled(res)) return;

  try {
    const userId = req.user.id;
    const payments = await Payment.find({
      $or: [{ payer: userId }, { payee: userId }]
    })
      .populate('deal')
      .populate('payer', 'name email')
      .populate('payee', 'name email')
      .sort({ createdAt: -1 });

    res.json({ payments });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get single payment details
const getPaymentDetails = async (req, res) => {
  if (!checkPaymentsEnabled(res)) return;

  try {
    const payment = await Payment.findById(req.params.paymentId)
      .populate('deal')
      .populate('payer', 'name email avatar')
      .populate('payee', 'name email avatar');

    if (!payment) {
      return res.status(404).json({ message: 'Payment not found' });
    }

    res.json(payment);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = {
  getPaymentStatus,
  createPaymentIntent,
  confirmPayment,
  releaseEscrow,
  requestRefund,
  handleWebhook,
  getPaymentHistory,
  getPaymentDetails
};
