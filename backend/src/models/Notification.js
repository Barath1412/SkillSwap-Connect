const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  
  // Notification content
  title: { type: String, required: true },
  message: { type: String, required: true },
  
  // Notification type
  type: { 
    type: String, 
    enum: [
      'deal_created', 'deal_accepted', 'deal_completed', 'deal_cancelled',
      'message_received', 'review_received', 'payment_received', 'payment_sent',
      'project_milestone', 'deadline_reminder', 'system_announcement'
    ], 
    required: true 
  },
  
  // Related entities
  deal: { type: mongoose.Schema.Types.ObjectId, ref: 'Deal' },
  listing: { type: mongoose.Schema.Types.ObjectId, ref: 'Listing' },
  message: { type: mongoose.Schema.Types.ObjectId, ref: 'Message' },
  transaction: { type: mongoose.Schema.Types.ObjectId, ref: 'Transaction' },
  
  // Read status
  isRead: { type: Boolean, default: false },
  readAt: { type: Date },
  
  // Priority
  priority: { 
    type: String, 
    enum: ['low', 'medium', 'high', 'urgent'], 
    default: 'medium' 
  },
  
  // Action data
  actionUrl: String,
  actionText: String,
  
  // Timestamps
  createdAt: { type: Date, default: Date.now }
});

// Index for efficient querying
notificationSchema.index({ user: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ type: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
