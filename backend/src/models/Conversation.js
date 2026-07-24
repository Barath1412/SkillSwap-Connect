const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema({
  participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }],
  
  // Conversation details
  title: { type: String },
  type: { 
    type: String, 
    enum: ['direct', 'deal', 'support'], 
    default: 'direct' 
  },
  
  // Related entities
  deal: { type: mongoose.Schema.Types.ObjectId, ref: 'Deal' },
  listing: { type: mongoose.Schema.Types.ObjectId, ref: 'Listing' },
  
  // Conversation status
  status: { 
    type: String, 
    enum: ['active', 'archived', 'blocked'], 
    default: 'active' 
  },
  
  // Last message info
  lastMessage: { type: mongoose.Schema.Types.ObjectId, ref: 'Message' },
  lastMessageAt: { type: Date },
  lastMessageBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  
  // Unread counts for each participant
  unreadCounts: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    count: { type: Number, default: 0 }
  }],
  
  // Conversation settings
  settings: {
    notifications: { type: Boolean, default: true },
    autoArchive: { type: Boolean, default: false }
  },
  
  // Timestamps
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Update the updatedAt field on save
conversationSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Index for efficient querying
conversationSchema.index({ participants: 1 });
conversationSchema.index({ lastMessageAt: -1 });
conversationSchema.index({ deal: 1 });
conversationSchema.index({ status: 1 });

module.exports = mongoose.model('Conversation', conversationSchema);
