const Listing = require('../models/Listing');
const User = require('../models/User');
const { validationResult } = require('express-validator');

// Get all listings with advanced filtering and search
const getListings = async (req, res) => {
  try {
    const { 
      q, 
      category, 
      type, 
      status = 'active', 
      minPrice, 
      maxPrice, 
      skills,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      page = 1,
      limit = 12
    } = req.query;

    let query = { status };

    // Text search
    if (q) {
      query.$text = { $search: q };
    }

    // Category filter
    if (category && category !== 'all') {
      query.category = category;
    }

    // Type filter
    if (type && type !== 'all') {
      query.type = type;
    }

    // Price range filter
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }

    // Skills filter
    if (skills) {
      const skillArray = skills.split(',');
      query.skillsOffered = { $in: skillArray };
    }

    // Sorting
    const sortOptions = {};
    if (sortBy === 'price') {
      sortOptions.price = sortOrder === 'asc' ? 1 : -1;
    } else if (sortBy === 'views') {
      sortOptions.views = sortOrder === 'asc' ? 1 : -1;
    } else {
      sortOptions[sortBy] = sortOrder === 'asc' ? 1 : -1;
    }

    // Pagination
    const skip = (page - 1) * limit;

    const listings = await Listing.find(query)
      .populate('owner', 'name avatar rating reviewCount')
      .sort(sortOptions)
      .skip(skip)
      .limit(Number(limit));

    const total = await Listing.countDocuments(query);

    res.json({
      listings,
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

// Get single listing with detailed information
const getListing = async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id)
      .populate('owner', 'name avatar bio rating reviewCount skills portfolio');

    if (!listing) {
      return res.status(404).json({ message: 'Listing not found' });
    }

    // Increment view count
    listing.views += 1;
    await listing.save();

    // Get related listings
    const relatedListings = await Listing.find({
      _id: { $ne: listing._id },
      category: listing.category,
      status: 'active'
    })
      .populate('owner', 'name avatar rating')
      .limit(4)
      .sort({ views: -1 });

    res.json({
      listing,
      relatedListings
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Create new listing with validation
const createListing = async (req, res) => {
  try {
    const listingData = {
      ...req.body,
      owner: req.user.id
    };

    // Set legacy price field for backward compatibility
    if (listingData.pricing && listingData.pricing.basic) {
      listingData.price = listingData.pricing.basic.price;
    }

    const listing = new Listing(listingData);
    await listing.save();

    const populatedListing = await Listing.findById(listing._id)
      .populate('owner', 'name avatar rating');

    res.status(201).json(populatedListing);
  } catch (error) {
    res.status(400).json({ message: 'Error creating listing', error: error.message });
  }
};

// Update listing
const updateListing = async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id);
    
    if (!listing) {
      return res.status(404).json({ message: 'Listing not found' });
    }

    // Check ownership
    if (listing.owner.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to update this listing' });
    }

    Object.assign(listing, req.body);
    await listing.save();

    const updatedListing = await Listing.findById(listing._id)
      .populate('owner', 'name avatar rating');

    res.json(updatedListing);
  } catch (error) {
    res.status(400).json({ message: 'Error updating listing', error: error.message });
  }
};

// Delete listing
const deleteListing = async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id);
    
    if (!listing) {
      return res.status(404).json({ message: 'Listing not found' });
    }

    // Check ownership
    if (listing.owner.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to delete this listing' });
    }

    await Listing.findByIdAndDelete(req.params.id);
    res.json({ message: 'Listing deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get user's listings
const getUserListings = async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    
    let query = { owner: req.user.id };
    if (status) query.status = status;

    const skip = (page - 1) * limit;

    const listings = await Listing.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));

    const total = await Listing.countDocuments(query);

    res.json({
      listings,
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

// Toggle listing status (active/paused)
const toggleListingStatus = async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id);
    
    if (!listing) {
      return res.status(404).json({ message: 'Listing not found' });
    }

    if (listing.owner.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    listing.status = listing.status === 'active' ? 'paused' : 'active';
    await listing.save();

    res.json({ 
      message: `Listing ${listing.status === 'active' ? 'activated' : 'paused'} successfully`,
      status: listing.status 
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = {
  getListings,
  getListing,
  createListing,
  updateListing,
  deleteListing,
  getUserListings,
  toggleListingStatus
};
