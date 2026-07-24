const mongoose = require('mongoose');

const listingSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  type: { type: String, enum: ['paid','barter','credit'], default: 'paid' },
  
  // Pricing tiers
  pricing: {
    basic: {
      price: { type: Number, default: 0 },
      deliveryTime: { type: String, default: '3 days' },
      description: String,
      features: [String]
    },
    standard: {
      price: { type: Number, default: 0 },
      deliveryTime: { type: String, default: '5 days' },
      description: String,
      features: [String]
    },
    premium: {
      price: { type: Number, default: 0 },
      deliveryTime: { type: String, default: '7 days' },
      description: String,
      features: [String]
    }
  },
  
  // Legacy price field for backward compatibility
  price: { type: Number, default: 0 },
  
  // Category and tags
  category: { 
    type: String, 
    enum: ['design', 'development', 'marketing', 'writing', 'business', 'other'],
    default: 'other'
  },
  tags: [{ type: String }],
  
  // Owner and skills
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  skillsOffered: [{ type: String }],
  skillsWanted: [{ type: String }],
  
  // Media
  images: [{ type: String }], // URLs to images
  attachments: [{
    name: String,
    url: String,
    size: Number,
    type: String
  }],
  
  // Status and visibility
  status: { 
    type: String, 
    enum: ['active', 'paused', 'completed', 'draft'], 
    default: 'active' 
  },
  isFeatured: { type: Boolean, default: false },
  
  // Metrics
  views: { type: Number, default: 0 },
  likes: { type: Number, default: 0 },
  orders: { type: Number, default: 0 },
  
  // Timestamps
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Update the updatedAt field on save
listingSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Index for search
listingSchema.index({ title: 'text', description: 'text', tags: 'text' });
listingSchema.index({ category: 1, type: 1, status: 1 });

module.exports = mongoose.model('Listing', listingSchema);
