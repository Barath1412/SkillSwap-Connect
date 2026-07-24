const Listing = require('../models/Listing');
const User = require('../models/User');

// Get all listings with search, filter, sorting, and pagination
const getListings = async (req, res) => {
  try {
    const { 
      q, 
      category, 
      type, 
      location,
      status = 'active', 
      minPrice, 
      maxPrice, 
      skills,
      sort = 'newest',
      sortBy,
      page = 1,
      limit = 12
    } = req.query;

    let query = { status };

    // Text search on title, description, tags, and skillsOffered
    if (q && q.trim()) {
      const regex = new RegExp(q.trim(), 'i');
      query.$or = [
        { title: regex },
        { description: regex },
        { tags: { $in: [regex] } },
        { skillsOffered: { $in: [regex] } }
      ];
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
      const skillArray = skills.split(',').map(s => s.trim()).filter(Boolean);
      if (skillArray.length > 0) {
        query.skillsOffered = { $in: skillArray.map(s => new RegExp(s, 'i')) };
      }
    }

    // Sorting
    const sortOptions = {};
    const effectiveSort = sort || sortBy;
    if (effectiveSort === 'popular' || effectiveSort === 'views') {
      sortOptions.views = -1;
    } else {
      sortOptions.createdAt = -1;
    }

    // Pagination
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, parseInt(limit, 10) || 12);
    const skip = (pageNum - 1) * limitNum;

    const listings = await Listing.find(query)
      .populate('owner', 'name avatar rating reviewCount skills bio location')
      .sort(sortOptions)
      .skip(skip)
      .limit(limitNum);

    const total = await Listing.countDocuments(query);
    const pages = Math.ceil(total / limitNum) || 1;

    res.json({
      items: listings,
      listings,
      total,
      page: pageNum,
      pages,
      pagination: {
        currentPage: pageNum,
        totalPages: pages,
        totalItems: total,
        itemsPerPage: limitNum
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get single listing with populated owner
const getListing = async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id)
      .populate('owner', 'name avatar bio location rating reviewCount skills portfolio email');

    if (!listing) {
      return res.status(404).json({ message: 'Listing not found' });
    }

    // Increment view count
    listing.views += 1;
    await listing.save();

    // Get related listings in same category
    const relatedListings = await Listing.find({
      _id: { $ne: listing._id },
      category: listing.category,
      status: 'active'
    })
      .populate('owner', 'name avatar rating skills')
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

// Create new listing
const createListing = async (req, res) => {
  try {
    const listingData = {
      ...req.body,
      owner: req.user.id
    };

    if (listingData.pricing && listingData.pricing.basic) {
      listingData.price = listingData.pricing.basic.price;
    }

    const listing = new Listing(listingData);
    await listing.save();

    const populatedListing = await Listing.findById(listing._id)
      .populate('owner', 'name avatar rating skills');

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

    if (listing.owner.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to update this listing' });
    }

    Object.assign(listing, req.body);
    await listing.save();

    const updatedListing = await Listing.findById(listing._id)
      .populate('owner', 'name avatar rating skills');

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

    if (listing.owner.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to delete this listing' });
    }

    await Listing.findByIdAndDelete(req.params.id);
    res.json({ message: 'Listing deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get user's listings (GET /mine and GET /user/my-listings)
const getUserListings = async (req, res) => {
  try {
    const { status, page = 1, limit = 12 } = req.query;
    
    let query = { owner: req.user.id };
    if (status) query.status = status;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, parseInt(limit, 10) || 12);
    const skip = (pageNum - 1) * limitNum;

    const listings = await Listing.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    const total = await Listing.countDocuments(query);
    const pages = Math.ceil(total / limitNum) || 1;

    res.json({
      items: listings,
      listings,
      total,
      page: pageNum,
      pages
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Toggle listing status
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
