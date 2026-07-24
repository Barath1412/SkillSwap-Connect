const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  deal: { type: mongoose.Schema.Types.ObjectId, ref: 'Deal', required: true },
  payer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  payee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  
  // Payment details
  amount: { type: Number, required: true }, // Amount in cents
  currency: { type: String, default: 'usd' },
  paymentType: { 
    type: String, 
    enum: ['payment', 'refund', 'commission', 'withdrawal'], 
    default: 'payment' 
  },
  
  // Stripe details
  stripePaymentIntentId: { type: String },
  stripeChargeId: { type: String },
  stripeRefundId: { type: String },
  
  // Escrow details
  escrowStatus: { 
    type: String, 
    enum: ['pending', 'held', 'released', 'refunded', 'disputed'],
    default: 'pending'
  },
  escrowReleaseDate: { type: Date },
  escrowReleaseReason: { type: String },
  
  // Status and workflow
  status: { 
    type: String, 
    enum: ['pending', 'processing', 'completed', 'failed', 'cancelled', 'refunded'],
    default: 'pending'
  },
  
  // Commission
  commissionAmount: { type: Number, default: 0 },
  commissionRate: { type: Number, default: 0.05 }, // 5% default commission
  
  // Metadata
  description: { type: String },
  metadata: { type: mongoose.Schema.Types.Mixed },
  
  // Dispute information
  dispute: {
    reason: String,
    description: String,
    status: { type: String, enum: ['open', 'resolved', 'closed'] },
    resolution: String,
    resolvedAt: Date,
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  },
  
  // Timestamps
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
  completedAt: { type: Date }
});

// Update the updatedAt field on save
paymentSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  if (this.status === 'completed' && !this.completedAt) {
    this.completedAt = Date.now();
  }
  next();
});

// Index for efficient querying
paymentSchema.index({ deal: 1 });
paymentSchema.index({ payer: 1, status: 1, createdAt: -1 });
paymentSchema.index({ payee: 1, status: 1, createdAt: -1 });
paymentSchema.index({ stripePaymentIntentId: 1 });
paymentSchema.index({ escrowStatus: 1 });

module.exports = mongoose.model('Payment', paymentSchema);
