const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const Payment = require('../models/Payment');
const Deal = require('../models/Deal');
const User = require('../models/User');

// Create payment intent for a deal
const createPaymentIntent = async (req, res) => {
  try {
    const { dealId, pricingTier } = req.body;
    const userId = req.user.id;

    // Get the deal
    const deal = await Deal.findById(dealId).populate('listing');
    if (!deal) {
      return res.status(404).json({ message: 'Deal not found' });
    }

    // Check if user is the buyer
    if (deal.buyer.toString() !== userId) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    // Calculate amount based on pricing tier
    let amount = 0;
    const listing = deal.listing;
    
    if (listing.pricing && listing.pricing[pricingTier]) {
      amount = listing.pricing[pricingTier].price * 100; // Convert to cents
    } else {
      amount = listing.price * 100; // Convert to cents
    }

    // Calculate commission
    const commissionRate = 0.05; // 5% commission
    const commissionAmount = Math.round(amount * commissionRate);
    const netAmount = amount - commissionAmount;

    // Create payment record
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

    // Create Stripe payment intent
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

    // Update payment with Stripe payment intent ID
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
  try {
    const { paymentId } = req.body;
    const userId = req.user.id;

    const payment = await Payment.findById(paymentId);
    if (!payment) {
      return res.status(404).json({ message: 'Payment not found' });
    }

    // Check if user is authorized
    if (payment.payer.toString() !== userId) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    // Retrieve payment intent from Stripe
    const paymentIntent = await stripe.paymentIntents.retrieve(payment.stripePaymentIntentId);

    if (paymentIntent.status === 'succeeded') {
      // Update payment status
      payment.status = 'completed';
      payment.escrowStatus = 'held';
      payment.completedAt = new Date();
      await payment.save();

      // Update deal status
      const deal = await Deal.findById(payment.deal);
      deal.status = 'accepted';
      deal.startDate = new Date();
      await deal.save();

      res.json({ 
        message: 'Payment confirmed successfully',
        payment: payment,
        deal: deal
      });
    } else {
      res.status(400).json({ message: 'Payment not completed' });
    }
  } catch (error) {
    console.error('Error confirming payment:', error);
    res.status(500).json({ message: 'Failed to confirm payment', error: error.message });
  }
};

// Release escrow funds
const releaseEscrow = async (req, res) => {
  try {
    const { paymentId, reason } = req.body;
    const userId = req.user.id;

    const payment = await Payment.findById(paymentId).populate('deal');
    if (!payment) {
      return res.status(404).json({ message: 'Payment not found' });
    }

    // Check if user is authorized (buyer or seller)
    const deal = payment.deal;
    if (deal.buyer.toString() !== userId && deal.seller.toString() !== userId) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    if (payment.escrowStatus !== 'held') {
      return res.status(400).json({ message: 'Payment not in escrow' });
    }

    // Create transfer to seller
    const transferAmount = payment.amount - payment.commissionAmount;
    
    // In a real implementation, you would transfer to seller's Stripe account
    // For now, we'll just update the status
    payment.escrowStatus = 'released';
    payment.escrowReleaseDate = new Date();
    payment.escrowReleaseReason = reason;
    await payment.save();

    // Update deal status
    deal.status = 'completed';
    deal.completedAt = new Date();
    await deal.save();

    // Update seller's earnings
    const seller = await User.findById(payment.payee);
    seller.earnings += (transferAmount / 100); // Convert back to dollars
    await seller.save();

    res.json({ 
      message: 'Escrow released successfully',
      payment: payment,
      deal: deal
    });
  } catch (error) {
    console.error('Error releasing escrow:', error);
    res.status(500).json({ message: 'Failed to release escrow', error: error.message });
  }
};

// Request refund
const requestRefund = async (req, res) => {
  try {
    const { paymentId, reason, description } = req.body;
    const userId = req.user.id;

    const payment = await Payment.findById(paymentId);
    if (!payment) {
      return res.status(404).json({ message: 'Payment not found' });
    }

    // Check if user is authorized (buyer)
    if (payment.payer.toString() !== userId) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    if (payment.status !== 'completed') {
      return res.status(400).json({ message: 'Payment not completed' });
    }

    // Create refund in Stripe
    const refund = await stripe.refunds.create({
      payment_intent: payment.stripePaymentIntentId,
      amount: payment.amount,
      reason: 'requested_by_customer',
      metadata: {
        reason: reason,
        description: description
      }
    });

    // Update payment status
    payment.status = 'refunded';
    payment.escrowStatus = 'refunded';
    payment.stripeRefundId = refund.id;
    await payment.save();

    // Update deal status
    const deal = await Deal.findById(payment.deal);
    deal.status = 'cancelled';
    await deal.save();

    res.json({ 
      message: 'Refund processed successfully',
      payment: payment,
      refund: refund
    });
  } catch (error) {
    console.error('Error processing refund:', error);
    res.status(500).json({ message: 'Failed to process refund', error: error.message });
  }
};

// Get user's payment history
const getPaymentHistory = async (req, res) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 10, status } = req.query;

    const query = {
      $or: [
        { payer: userId },
        { payee: userId }
      ]
    };

    if (status) {
      query.status = status;
    }

    const payments = await Payment.find(query)
      .populate('deal')
      .populate('payer', 'name email')
      .populate('payee', 'name email')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Payment.countDocuments(query);

    res.json({
      payments,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error('Error fetching payment history:', error);
    res.status(500).json({ message: 'Failed to fetch payment history', error: error.message });
  }
};

// Get payment details
const getPaymentDetails = async (req, res) => {
  try {
    const { paymentId } = req.params;
    const userId = req.user.id;

    const payment = await Payment.findById(paymentId)
      .populate('deal')
      .populate('payer', 'name email')
      .populate('payee', 'name email');

    if (!payment) {
      return res.status(404).json({ message: 'Payment not found' });
    }

    // Check if user is authorized
    const deal = payment.deal;
    if (deal.buyer.toString() !== userId && deal.seller.toString() !== userId) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    res.json({ payment });
  } catch (error) {
    console.error('Error fetching payment details:', error);
    res.status(500).json({ message: 'Failed to fetch payment details', error: error.message });
  }
};

// Webhook handler for Stripe events
const handleWebhook = async (req, res) => {
  const sig = req.headers['stripe-signature'];
  const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
  } catch (err) {
    console.error('Webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  try {
    switch (event.type) {
      case 'payment_intent.succeeded':
        const paymentIntent = event.data.object;
        await handlePaymentIntentSucceeded(paymentIntent);
        break;
      
      case 'payment_intent.payment_failed':
        const failedPayment = event.data.object;
        await handlePaymentIntentFailed(failedPayment);
        break;
      
      default:
        console.log(`Unhandled event type ${event.type}`);
    }

    res.json({ received: true });
  } catch (error) {
    console.error('Error handling webhook:', error);
    res.status(500).json({ error: error.message });
  }
};

// Helper function to handle successful payment
const handlePaymentIntentSucceeded = async (paymentIntent) => {
  const payment = await Payment.findOne({ stripePaymentIntentId: paymentIntent.id });
  if (payment) {
    payment.status = 'completed';
    payment.escrowStatus = 'held';
    payment.completedAt = new Date();
    await payment.save();

    // Update deal status
    const deal = await Deal.findById(payment.deal);
    deal.status = 'accepted';
    deal.startDate = new Date();
    await deal.save();
  }
};

// Helper function to handle failed payment
const handlePaymentIntentFailed = async (paymentIntent) => {
  const payment = await Payment.findOne({ stripePaymentIntentId: paymentIntent.id });
  if (payment) {
    payment.status = 'failed';
    await payment.save();
  }
};

module.exports = {
  createPaymentIntent,
  confirmPayment,
  releaseEscrow,
  requestRefund,
  getPaymentHistory,
  getPaymentDetails,
  handleWebhook
};
