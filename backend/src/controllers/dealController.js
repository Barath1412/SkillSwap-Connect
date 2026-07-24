const Deal = require('../models/Deal');
const Listing = require('../models/Listing');
const User = require('../models/User');
const Message = require('../models/Message');
const Notification = require('../models/Notification');

// Create a new deal/proposal
const createDeal = async (req, res) => {
  try {
    const { listingId, pricingTier = 'basic', barterOffer, message } = req.body;

    const listing = await Listing.findById(listingId);
    if (!listing) {
      return res.status(404).json({ message: 'Listing not found' });
    }

    if (listing.owner.toString() === req.user.id) {
      return res.status(400).json({ message: 'Cannot create deal for your own listing' });
    }

    // Check if deal already exists
    const existingDeal = await Deal.findOne({
      listing: listingId,
      buyer: req.user.id,
      status: { $in: ['pending', 'accepted', 'in_progress'] }
    });

    if (existingDeal) {
      return res.status(400).json({ message: 'Deal already exists for this listing' });
    }

    const dealData = {
      listing: listingId,
      buyer: req.user.id,
      seller: listing.owner,
      mode: listing.type,
      title: listing.title,
      description: message,
      pricingTier,
      amount: listing.pricing?.[pricingTier]?.price || listing.price || 0
    };

    // Handle barter offers
    if (listing.type === 'barter' && barterOffer) {
      dealData.barterOffer = barterOffer;
    }

    const deal = new Deal(dealData);
    await deal.save();

    // Create initial message if provided
    if (message) {
      const initialMessage = new Message({
        sender: req.user.id,
        recipient: listing.owner,
        content: message,
        deal: deal._id,
        type: 'text'
      });
      await initialMessage.save();
    }

    // Create notification for seller
    const notification = new Notification({
      user: listing.owner,
      title: 'New Deal Proposal',
      message: `${req.user.name} has proposed a deal for your listing: ${listing.title}`,
      type: 'deal_created',
      deal: deal._id,
      priority: 'high'
    });
    await notification.save();

    const populatedDeal = await Deal.findById(deal._id)
      .populate('buyer', 'name avatar rating')
      .populate('seller', 'name avatar rating')
      .populate('listing', 'title type pricing');

    res.status(201).json(populatedDeal);
  } catch (error) {
    res.status(400).json({ message: 'Error creating deal', error: error.message });
  }
};

// Get deals for user
const getUserDeals = async (req, res) => {
  try {
    const { status, role, page = 1, limit = 10 } = req.query;
    
    let query = {};
    
    if (role === 'buyer') {
      query.buyer = req.user.id;
    } else if (role === 'seller') {
      query.seller = req.user.id;
    } else {
      query.$or = [
        { buyer: req.user.id },
        { seller: req.user.id }
      ];
    }

    if (status) {
      query.status = status;
    }

    const skip = (page - 1) * limit;

    const deals = await Deal.find(query)
      .populate('buyer', 'name avatar rating')
      .populate('seller', 'name avatar rating')
      .populate('listing', 'title type pricing images')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));

    const total = await Deal.countDocuments(query);

    res.json({
      deals,
      pagination: {
        currentPage: Number(page),
        totalPages: Math.ceil(total / limit),
        totalItems: total,
        itemsPerPage: Number(limit)
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get single deal
const getDeal = async (req, res) => {
  try {
    const deal = await Deal.findById(req.params.id)
      .populate('buyer', 'name avatar bio rating skills')
      .populate('seller', 'name avatar bio rating skills')
      .populate('listing', 'title description pricing images category');

    if (!deal) {
      return res.status(404).json({ message: 'Deal not found' });
    }

    // Check if user is involved in this deal
    if (deal.buyer._id.toString() !== req.user.id && deal.seller._id.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to view this deal' });
    }

    // Get messages for this deal
    const messages = await Message.find({ deal: deal._id })
      .populate('sender', 'name avatar')
      .sort({ createdAt: 1 });

    res.json({
      deal,
      messages
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Update deal status (accept/reject/complete)
const updateDealStatus = async (req, res) => {
  try {
    const { status, reason } = req.body;
    const dealId = req.params.id;

    const deal = await Deal.findById(dealId);
    if (!deal) {
      return res.status(404).json({ message: 'Deal not found' });
    }

    // Check authorization
    const isSeller = deal.seller.toString() === req.user.id;
    const isBuyer = deal.buyer.toString() === req.user.id;

    if (!isSeller && !isBuyer) {
      return res.status(403).json({ message: 'Not authorized to update this deal' });
    }

    // Validate status transition
    const validTransitions = {
      pending: ['accepted', 'rejected'],
      accepted: ['in_progress', 'cancelled'],
      in_progress: ['completed', 'cancelled', 'disputed'],
      completed: ['disputed'],
      rejected: [],
      cancelled: [],
      disputed: ['completed', 'cancelled']
    };

    if (!validTransitions[deal.status]?.includes(status)) {
      return res.status(400).json({ 
        message: `Invalid status transition from ${deal.status} to ${status}` 
      });
    }

    // Update deal
    const oldStatus = deal.status;
    deal.status = status;

    if (status === 'accepted') {
      deal.startDate = new Date();
    } else if (status === 'completed') {
      deal.completedAt = new Date();
    }

    await deal.save();

    // Create notifications
    const targetUser = isSeller ? deal.buyer : deal.seller;
    const notificationMessages = {
      accepted: 'Your deal proposal has been accepted!',
      rejected: 'Your deal proposal has been rejected.',
      in_progress: 'Work has started on your deal.',
      completed: 'Your deal has been completed!',
      cancelled: 'Your deal has been cancelled.',
      disputed: 'A dispute has been opened for your deal.'
    };

    const notification = new Notification({
      user: targetUser,
      title: `Deal ${status.charAt(0).toUpperCase() + status.slice(1)}`,
      message: notificationMessages[status] || `Deal status changed to ${status}`,
      type: `deal_${status}`,
      deal: deal._id,
      priority: status === 'disputed' ? 'urgent' : 'high'
    });
    await notification.save();

    const populatedDeal = await Deal.findById(deal._id)
      .populate('buyer', 'name avatar rating')
      .populate('seller', 'name avatar rating')
      .populate('listing', 'title type pricing');

    res.json({
      message: `Deal ${status} successfully`,
      deal: populatedDeal
    });
  } catch (error) {
    res.status(400).json({ message: 'Error updating deal', error: error.message });
  }
};

// Add milestone to deal
const addMilestone = async (req, res) => {
  try {
    const { title, description, dueDate } = req.body;
    const dealId = req.params.id;

    const deal = await Deal.findById(dealId);
    if (!deal) {
      return res.status(404).json({ message: 'Deal not found' });
    }

    // Only seller can add milestones
    if (deal.seller.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Only seller can add milestones' });
    }

    const milestone = {
      title,
      description,
      dueDate: new Date(dueDate)
    };

    deal.milestones.push(milestone);
    await deal.save();

    res.json({ message: 'Milestone added successfully', deal });
  } catch (error) {
    res.status(400).json({ message: 'Error adding milestone', error: error.message });
  }
};

// Submit deliverable
const submitDeliverable = async (req, res) => {
  try {
    const { name, description, fileUrl } = req.body;
    const dealId = req.params.id;

    const deal = await Deal.findById(dealId);
    if (!deal) {
      return res.status(404).json({ message: 'Deal not found' });
    }

    // Only seller can submit deliverables
    if (deal.seller.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Only seller can submit deliverables' });
    }

    const deliverable = {
      name,
      description,
      fileUrl,
      submittedAt: new Date()
    };

    deal.deliverables.push(deliverable);
    await deal.save();

    // Notify buyer
    const notification = new Notification({
      user: deal.buyer,
      title: 'Deliverable Submitted',
      message: `New deliverable "${name}" has been submitted for your deal`,
      type: 'project_milestone',
      deal: deal._id,
      priority: 'medium'
    });
    await notification.save();

    res.json({ message: 'Deliverable submitted successfully', deal });
  } catch (error) {
    res.status(400).json({ message: 'Error submitting deliverable', error: error.message });
  }
};

module.exports = {
  createDeal,
  getUserDeals,
  getDeal,
  updateDealStatus,
  addMilestone,
  submitDeliverable
};