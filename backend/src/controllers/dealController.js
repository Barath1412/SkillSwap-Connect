const Deal = require('../models/Deal');
const Listing = require('../models/Listing');
const User = require('../models/User');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const Notification = require('../models/Notification');

// Create a new deal/proposal
const createDeal = async (req, res) => {
  try {
    const { listingId, offeredListingId, offerMessage, cashDifference, message } = req.body;
    const requesterId = req.user.id;

    if (!listingId) {
      return res.status(400).json({ message: 'listingId is required' });
    }

    const listing = await Listing.findById(listingId);
    if (!listing) {
      return res.status(404).json({ message: 'Listing not found' });
    }

    // Reject if requester is the owner
    if (listing.owner.toString() === requesterId) {
      return res.status(403).json({ message: 'Cannot propose a swap for your own listing' });
    }

    // Reject if a pending deal already exists for this listing between the pair
    const existingPending = await Deal.findOne({
      listing: listingId,
      buyer: requesterId,
      status: 'pending'
    });

    if (existingPending) {
      return res.status(400).json({ message: 'A pending proposal already exists for this listing' });
    }

    const messageText = offerMessage || message || 'Deal Proposal';

    const dealData = {
      listing: listingId,
      offeredListing: offeredListingId || null,
      buyer: requesterId, // Requester
      seller: listing.owner, // Owner
      mode: listing.type || 'barter',
      title: `Swap: ${listing.title}`,
      description: messageText,
      offerMessage: messageText,
      cashDifference: Number(cashDifference) || 0,
      amount: Number(cashDifference) || listing.price || 0,
      status: 'pending'
    };

    const deal = new Deal(dealData);
    await deal.save();

    // Create notification for listing owner
    try {
      const requester = await User.findById(requesterId);
      const requesterName = requester ? requester.name : 'A user';
      const notification = new Notification({
        user: listing.owner,
        title: 'New Swap Proposal',
        message: `${requesterName} proposed a deal for your listing: ${listing.title}`,
        type: 'deal_created',
        deal: deal._id,
        priority: 'high'
      });
      await notification.save();
    } catch (notifErr) {
      console.error('Notification creation non-fatal error:', notifErr);
    }

    const populatedDeal = await Deal.findById(deal._id)
      .populate('buyer', 'name avatar rating reviewCount email')
      .populate('seller', 'name avatar rating reviewCount email')
      .populate('listing', 'title type pricing price images category description')
      .populate('offeredListing', 'title type pricing price images category description');

    res.status(201).json(populatedDeal);
  } catch (error) {
    console.error('Error creating deal:', error);
    res.status(400).json({ message: 'Error creating deal', error: error.message });
  }
};

// Get user's deals (incoming / outgoing / status filtered)
const getUserDeals = async (req, res) => {
  try {
    const { role, status, page = 1, limit = 20 } = req.query;
    const userId = req.user.id;

    let query = {};

    if (role === 'incoming') {
      query.seller = userId;
    } else if (role === 'outgoing') {
      query.buyer = userId;
    } else {
      query.$or = [{ buyer: userId }, { seller: userId }];
    }

    if (status && status !== 'all') {
      query.status = status;
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, parseInt(limit, 10) || 20);
    const skip = (pageNum - 1) * limitNum;

    const deals = await Deal.find(query)
      .populate('buyer', 'name avatar rating reviewCount email')
      .populate('seller', 'name avatar rating reviewCount email')
      .populate('listing', 'title type pricing price images category description')
      .populate('offeredListing', 'title type pricing price images category description')
      .populate('conversation')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    const total = await Deal.countDocuments(query);

    res.json({
      deals,
      items: deals,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum) || 1
    });
  } catch (error) {
    console.error('Error getting deals:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get pending count for incoming proposals
const getPendingCount = async (req, res) => {
  try {
    const userId = req.user.id;
    const count = await Deal.countDocuments({
      seller: userId,
      status: 'pending'
    });
    res.json({ count });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get single deal
const getDeal = async (req, res) => {
  try {
    const deal = await Deal.findById(req.params.id)
      .populate('buyer', 'name avatar bio rating skills email')
      .populate('seller', 'name avatar bio rating skills email')
      .populate('listing', 'title description pricing images category type price')
      .populate('offeredListing', 'title description pricing images category type price')
      .populate('conversation');

    if (!deal) {
      return res.status(404).json({ message: 'Deal not found' });
    }

    // Check authorization
    const userId = req.user.id;
    if (deal.buyer._id.toString() !== userId && deal.seller._id.toString() !== userId) {
      return res.status(403).json({ message: 'Not authorized to view this deal' });
    }

    res.json(deal);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Update deal status with strict state machine & dual confirmation
const updateDealStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const dealId = req.params.id;
    const userId = req.user.id;

    if (!status) {
      return res.status(400).json({ message: 'Target status is required' });
    }

    const deal = await Deal.findById(dealId);
    if (!deal) {
      return res.status(404).json({ message: 'Deal not found' });
    }

    const isOwner = deal.seller.toString() === userId;
    const isRequester = deal.buyer.toString() === userId;

    if (!isOwner && !isRequester) {
      return res.status(403).json({ message: 'Not authorized to update this deal' });
    }

    const currentStatus = deal.status;

    // State Machine & Authorization Enforcement
    if (currentStatus === 'pending') {
      if (status === 'accepted' || status === 'rejected') {
        if (!isOwner) {
          return res.status(403).json({ message: 'Only the listing owner can accept or reject a proposal' });
        }
      } else if (status === 'cancelled') {
        // Either party can cancel a pending proposal
      } else {
        return res.status(403).json({ message: `Cannot transition deal from ${currentStatus} to ${status}` });
      }
    } else if (currentStatus === 'accepted') {
      if (status === 'in_progress' || status === 'cancelled') {
        // Either party can start or cancel an accepted deal
      } else {
        return res.status(403).json({ message: `Cannot transition deal from ${currentStatus} to ${status}` });
      }
    } else if (currentStatus === 'in_progress') {
      if (status === 'completed') {
        // Dual confirmation requirement
        if (isRequester) deal.requesterConfirmed = true;
        if (isOwner) deal.ownerConfirmed = true;

        if (deal.requesterConfirmed && deal.ownerConfirmed) {
          deal.status = 'completed';
          deal.completedAt = new Date();
        } else {
          // Stay in_progress until second party confirms
          await deal.save();
          const pDeal = await Deal.findById(deal._id)
            .populate('buyer', 'name avatar rating reviewCount email')
            .populate('seller', 'name avatar rating reviewCount email')
            .populate('listing', 'title type pricing price images category description')
            .populate('offeredListing', 'title type pricing price images category description')
            .populate('conversation');

          return res.json({
            message: 'Confirmation received. Waiting for counterparty confirmation.',
            deal: pDeal
          });
        }
      } else if (status === 'cancelled' || status === 'disputed') {
        // Either party can cancel or dispute
      } else {
        return res.status(403).json({ message: `Cannot transition deal from ${currentStatus} to ${status}` });
      }
    } else {
      return res.status(403).json({ message: `Deal in terminal state (${currentStatus}) cannot be updated` });
    }

    // Set new status for standard transitions
    if (status !== 'completed' || (deal.requesterConfirmed && deal.ownerConfirmed)) {
      deal.status = status;
    }

    if (status === 'accepted') {
      deal.startDate = new Date();

      // Auto-create or reuse conversation between the two users
      try {
        let conversation = await Conversation.findOne({
          participants: { $all: [deal.buyer, deal.seller] },
          deal: deal._id
        });

        if (!conversation) {
          const listing = await Listing.findById(deal.listing);
          conversation = new Conversation({
            participants: [deal.buyer, deal.seller],
            type: 'deal',
            deal: deal._id,
            title: `Project: ${listing ? listing.title : deal.title}`,
            unreadCounts: [
              { user: deal.buyer, count: 0 },
              { user: deal.seller, count: 0 }
            ]
          });
          await conversation.save();
        }
        deal.conversation = conversation._id;
      } catch (convErr) {
        console.error('Error creating deal conversation:', convErr);
      }
    }

    await deal.save();

    const populatedDeal = await Deal.findById(deal._id)
      .populate('buyer', 'name avatar rating reviewCount email')
      .populate('seller', 'name avatar rating reviewCount email')
      .populate('listing', 'title type pricing price images category description')
      .populate('offeredListing', 'title type pricing price images category description')
      .populate('conversation');

    res.json({
      message: `Deal status updated to ${deal.status}`,
      deal: populatedDeal,
      conversationId: deal.conversation
    });
  } catch (error) {
    console.error('Error updating deal status:', error);
    res.status(400).json({ message: 'Error updating deal status', error: error.message });
  }
};

// Add milestone to deal
const addMilestone = async (req, res) => {
  try {
    const { title, description, dueDate } = req.body;
    const deal = await Deal.findById(req.params.id);
    if (!deal) return res.status(404).json({ message: 'Deal not found' });
    if (deal.seller.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Only seller can add milestones' });
    }
    deal.milestones.push({ title, description, dueDate: new Date(dueDate) });
    await deal.save();
    res.json({ message: 'Milestone added', deal });
  } catch (error) {
    res.status(400).json({ message: 'Error adding milestone', error: error.message });
  }
};

// Submit deliverable
const submitDeliverable = async (req, res) => {
  try {
    const { name, description, fileUrl } = req.body;
    const deal = await Deal.findById(req.params.id);
    if (!deal) return res.status(404).json({ message: 'Deal not found' });
    if (deal.seller.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Only seller can submit deliverables' });
    }
    deal.deliverables.push({ name, description, fileUrl, submittedAt: new Date() });
    await deal.save();
    res.json({ message: 'Deliverable submitted', deal });
  } catch (error) {
    res.status(400).json({ message: 'Error submitting deliverable', error: error.message });
  }
};

module.exports = {
  createDeal,
  getUserDeals,
  getPendingCount,
  getDeal,
  updateDealStatus,
  addMilestone,
  submitDeliverable
};