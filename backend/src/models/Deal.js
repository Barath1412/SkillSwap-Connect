const mongoose = require('mongoose');

const dealSchema = new mongoose.Schema({
  listing: { type: mongoose.Schema.Types.ObjectId, ref: 'Listing', required: true },
  offeredListing: { type: mongoose.Schema.Types.ObjectId, ref: 'Listing', default: null },
  buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, // Requester
  seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, // Owner
  mode: { type: String, enum: ['paid','barter','credit'], default: 'barter' },
  
  // Deal details & messaging
  title: { type: String, required: true },
  description: { type: String },
  offerMessage: { type: String },
  cashDifference: { type: Number, default: 0 },
  
  // Pricing
  pricingTier: { 
    type: String, 
    enum: ['basic', 'standard', 'premium'], 
    default: 'basic' 
  },
  amount: { type: Number, default: 0 },
  
  // Barter details
  barterOffer: {
    skillsOffered: [{ type: String }],
    skillsWanted: [{ type: String }],
    description: String
  },
  
  // Timeline & Confirmation
  deliveryTime: { type: String },
  startDate: { type: Date },
  dueDate: { type: Date },
  completedAt: { type: Date },
  
  // Dual-confirmation for completion
  requesterConfirmed: { type: Boolean, default: false },
  ownerConfirmed: { type: Boolean, default: false },
  
  // Conversation link
  conversation: { type: mongoose.Schema.Types.ObjectId, ref: 'Conversation' },
  
  // Status and workflow
  status: { 
    type: String, 
    enum: [
      'pending', 'accepted', 'rejected', 'in_progress', 
      'completed', 'cancelled', 'disputed'
    ], 
    default: 'pending' 
  },
  
  // Milestones
  milestones: [{
    title: String,
    description: String,
    dueDate: Date,
    isCompleted: { type: Boolean, default: false },
    completedAt: Date
  }],
  
  // Deliverables
  deliverables: [{
    name: String,
    description: String,
    fileUrl: String,
    submittedAt: Date,
    isApproved: { type: Boolean, default: false },
    feedback: String
  }],
  
  // Communication
  messages: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Message' }],
  
  // Reviews
  buyerReview: { type: mongoose.Schema.Types.ObjectId, ref: 'Review' },
  sellerReview: { type: mongoose.Schema.Types.ObjectId, ref: 'Review' },
  
  // Dispute
  dispute: {
    reason: String,
    description: String,
    status: { type: String, enum: ['open', 'resolved', 'closed'] },
    resolution: String,
    resolvedAt: Date
  },
  
  // Timestamps
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Update the updatedAt field on save
dealSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Index for efficient querying
dealSchema.index({ buyer: 1, status: 1, createdAt: -1 });
dealSchema.index({ seller: 1, status: 1, createdAt: -1 });
dealSchema.index({ listing: 1 });

module.exports = mongoose.model('Deal', dealSchema);
