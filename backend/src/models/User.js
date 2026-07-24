const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['seeker','provider','both','admin'], default: 'both' },
  skills: [{ type: String }],
  
  // Profile fields
  bio: { type: String, maxlength: 500 },
  avatar: { type: String }, // URL to profile image
  location: { type: String },
  website: { type: String },
  experience: { type: String },
  contact: { type: String },
  
  // Portfolio
  portfolio: [{
    title: String,
    description: String,
    imageUrl: String,
    projectUrl: String,
    skills: [String]
  }],
  
  // Rating and reviews
  rating: { type: Number, default: 5.0, min: 0, max: 5 },
  reviewCount: { type: Number, default: 0 },
  
  // Account status
  isVerified: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
  
  // Financial
  earnings: { type: Number, default: 0 },
  skillCredits: { type: Number, default: 0 },
  
  // Timestamps
  lastLogin: { type: Date },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Update the updatedAt field on save
userSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('User', userSchema);
