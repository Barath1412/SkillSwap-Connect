const Review = require('../models/Review');
const Deal = require('../models/Deal');
const User = require('../models/User');

// Create a review for a completed deal
const createReview = async (req, res) => {
  try {
    const { dealId, rating, comment } = req.body;
    const reviewerId = req.user.id;

    if (!dealId || !rating || !comment) {
      return res.status(400).json({ message: 'dealId, rating, and comment are required' });
    }

    const ratingNum = Number(rating);
    if (ratingNum < 1 || ratingNum > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5' });
    }

    const deal = await Deal.findById(dealId);
    if (!deal) {
      return res.status(404).json({ message: 'Deal not found' });
    }

    // Only allowed if the deal is completed
    if (deal.status !== 'completed') {
      return res.status(400).json({ message: 'Can only leave a review for completed deals' });
    }

    // Only allowed if reviewer was a participant
    const isBuyer = deal.buyer.toString() === reviewerId;
    const isSeller = deal.seller.toString() === reviewerId;

    if (!isBuyer && !isSeller) {
      return res.status(403).json({ message: 'Only deal participants can leave a review' });
    }

    // Reviewee is the other participant
    const revieweeId = isBuyer ? deal.seller : deal.buyer;

    // Check if reviewer has already reviewed this deal
    const existingReview = await Review.findOne({ deal: dealId, reviewer: reviewerId });
    if (existingReview) {
      return res.status(400).json({ message: 'You have already reviewed this deal' });
    }

    // Create and save the review
    const review = new Review({
      deal: dealId,
      reviewer: reviewerId,
      reviewee: revieweeId,
      rating: ratingNum,
      comment: comment.trim()
    });
    await review.save();

    // Link review in Deal schema
    if (isBuyer) {
      deal.buyerReview = review._id;
    } else {
      deal.sellerReview = review._id;
    }
    await deal.save();

    // Recompute and store reviewee's average rating and review count
    const stats = await Review.aggregate([
      { $match: { reviewee: revieweeId } },
      {
        $group: {
          _id: '$reviewee',
          avgRating: { $avg: '$rating' },
          count: { $sum: 1 }
        }
      }
    ]);

    let newAvg = ratingNum;
    let newCount = 1;

    if (stats.length > 0) {
      newAvg = Math.round(stats[0].avgRating * 10) / 10;
      newCount = stats[0].count;
    }

    await User.findByIdAndUpdate(revieweeId, {
      rating: newAvg,
      reviewCount: newCount
    });

    const populatedReview = await Review.findById(review._id)
      .populate('reviewer', 'name avatar')
      .populate('reviewee', 'name avatar')
      .populate('deal', 'title');

    res.status(201).json({
      message: 'Review created successfully',
      review: populatedReview,
      updatedUserRating: { rating: newAvg, reviewCount: newCount }
    });
  } catch (error) {
    console.error('Error creating review:', error);
    res.status(400).json({ message: 'Error creating review', error: error.message });
  }
};

// Get reviews received by a user
const getUserReviews = async (req, res) => {
  try {
    const { userId } = req.params;
    const reviews = await Review.find({ reviewee: userId })
      .populate('reviewer', 'name avatar rating')
      .populate('deal', 'title')
      .sort({ createdAt: -1 });

    res.json(reviews);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = {
  createReview,
  getUserReviews
};
