const User = require('../models/User');
const Listing = require('../models/Listing');
const Review = require('../models/Review');

// Get public user profile by ID
const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-passwordHash');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Get user's active listings
    const listings = await Listing.find({ owner: req.params.id, status: 'active' })
      .populate('owner', 'name avatar rating')
      .sort({ createdAt: -1 });

    // Get user's received reviews
    const reviews = await Review.find({ reviewee: req.params.id })
      .populate('reviewer', 'name avatar rating')
      .populate('deal', 'title')
      .sort({ createdAt: -1 });

    res.json({
      user,
      listings,
      reviews
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Update current user's profile
const updateMyProfile = async (req, res) => {
  try {
    const allowed = ['name', 'bio', 'location', 'website', 'skills', 'experience', 'contact', 'avatar', 'avatarUrl'];
    const updates = {};
    for (const key of Object.keys(req.body)) {
      if (allowed.includes(key)) {
        if (key === 'avatarUrl') {
          updates['avatar'] = req.body[key];
        } else {
          updates[key] = req.body[key];
        }
      }
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: updates },
      { new: true, runValidators: true }
    ).select('-passwordHash');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = {
  getUserProfile,
  updateMyProfile
};
