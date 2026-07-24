const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  // Parties involved
  buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  deal: { type: mongoose.Schema.Types.ObjectId, ref: 'Deal', required: true },
  
  // Transaction details
  amount: { type: Number, required: true },
  currency: { type: String, default: 'USD' },
  type: { 
    type: String, 
    enum: ['payment', 'refund', 'commission', 'withdrawal', 'credit_transfer'], 
    required: true 
  },
  
  // Payment method
  paymentMethod: {
    type: { type: String, enum: ['stripe', 'paypal', 'credit', 'skill_credit'], required: true },
    externalId: String, // External payment processor ID
    last4: String, // Last 4 digits of card
    brand: String // Card brand
  },
  
  // Commission
  commissionRate: { type: Number, default: 0.1 }, // 10% default
  commissionAmount: { type: Number, default: 0 },
  
  // Status
  status: { 
    type: String, 
    enum: ['pending', 'processing', 'completed', 'failed', 'cancelled', 'disputed'], 
    default: 'pending' 
  },
  
  // Escrow
  isEscrow: { type: Boolean, default: true },
  escrowReleasedAt: { type: Date },
  
  // Metadata
  description: String,
  metadata: { type: mongoose.Schema.Types.Mixed },
  
  // Timestamps
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
  completedAt: { type: Date }
});

// Update the updatedAt field on save
transactionSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  if (this.status === 'completed' && !this.completedAt) {
    this.completedAt = Date.now();
  }
  next();
});

// Index for efficient querying
transactionSchema.index({ buyer: 1, createdAt: -1 });
transactionSchema.index({ seller: 1, createdAt: -1 });
transactionSchema.index({ deal: 1 });
transactionSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('Transaction', transactionSchema);
