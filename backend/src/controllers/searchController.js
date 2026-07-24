const Listing = require('../models/Listing');
const User = require('../models/User');
const Deal = require('../models/Deal');

// Advanced search with filters and recommendations
const searchListings = async (req, res) => {
  try {
    const {
      query = '',
      category = '',
      type = '',
      minPrice = 0,
      maxPrice = Infinity,
      minRating = 0,
      maxDeliveryTime = Infinity,
      sortBy = 'relevance',
      sortOrder = 'desc',
      limit = 20,
      page = 1,
      skills = '',
      tags = '',
      featured = false,
      verified = false
    } = req.query;

    const userId = req.user?.id;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Build search query
    const searchQuery = {
      status: 'active'
    };

    // Text search
    if (query) {
      searchQuery.$or = [
        { title: { $regex: query, $options: 'i' } },
        { description: { $regex: query, $options: 'i' } },
        { 'skillsOffered': { $in: [new RegExp(query, 'i')] } },
        { 'tags': { $in: [new RegExp(query, 'i')] } }
      ];
    }

    // Category filter
    if (category && category !== 'all') {
      searchQuery.category = category;
    }

    // Type filter
    if (type && type !== 'all') {
      searchQuery.type = type;
    }

    // Price range filter
    if (type === 'paid') {
      searchQuery.$or = [
        { price: { $gte: parseInt(minPrice), $lte: parseInt(maxPrice) } },
        { 'pricing.basic.price': { $gte: parseInt(minPrice), $lte: parseInt(maxPrice) } },
        { 'pricing.standard.price': { $gte: parseInt(minPrice), $lte: parseInt(maxPrice) } },
        { 'pricing.premium.price': { $gte: parseInt(minPrice), $lte: parseInt(maxPrice) } }
      ];
    }

    // Skills filter
    if (skills) {
      const skillArray = skills.split(',').map(s => s.trim());
      searchQuery.$or = [
        { 'skillsOffered': { $in: skillArray.map(s => new RegExp(s, 'i')) } },
        { 'skillsWanted': { $in: skillArray.map(s => new RegExp(s, 'i')) } }
      ];
    }

    // Tags filter
    if (tags) {
      const tagArray = tags.split(',').map(t => t.trim());
      searchQuery.tags = { $in: tagArray.map(t => new RegExp(t, 'i')) };
    }

    // Featured filter
    if (featured === 'true') {
      searchQuery.featured = true;
    }

    // Verified users filter
    let userQuery = {};
    if (verified === 'true') {
      userQuery.isVerified = true;
    }

    // Build sort object
    let sort = {};
    switch (sortBy) {
      case 'price':
        sort = { price: sortOrder === 'desc' ? -1 : 1 };
        break;
      case 'rating':
        sort = { 'owner.rating': sortOrder === 'desc' ? -1 : 1 };
        break;
      case 'newest':
        sort = { createdAt: sortOrder === 'desc' ? -1 : 1 };
        break;
      case 'popular':
        sort = { views: sortOrder === 'desc' ? -1 : 1 };
        break;
      case 'relevance':
      default:
        // Relevance scoring will be handled separately
        sort = { featured: -1, views: -1, createdAt: -1 };
        break;
    }

    // Execute search with aggregation for better performance
    const pipeline = [
      { $match: searchQuery },
      {
        $lookup: {
          from: 'users',
          localField: 'owner',
          foreignField: '_id',
          as: 'owner'
        }
      },
      { $unwind: '$owner' },
      { $match: userQuery },
      { $sort: sort },
      { $skip: skip },
      { $limit: parseInt(limit) }
    ];

    const listings = await Listing.aggregate(pipeline);
    const totalCount = await Listing.countDocuments(searchQuery);

    // Calculate relevance scores for text search
    if (query && sortBy === 'relevance') {
      listings.forEach(listing => {
        listing.relevanceScore = calculateRelevanceScore(query, listing);
      });
      listings.sort((a, b) => b.relevanceScore - a.relevanceScore);
    }

    // Add recommendations if user is authenticated
    let recommendations = [];
    if (userId) {
      recommendations = await getRecommendations(userId, limit);
    }

    res.json({
      listings,
      totalCount,
      page: parseInt(page),
      totalPages: Math.ceil(totalCount / parseInt(limit)),
      hasNextPage: skip + listings.length < totalCount,
      hasPrevPage: page > 1,
      recommendations,
      filters: {
        query,
        category,
        type,
        minPrice: parseInt(minPrice),
        maxPrice: parseInt(maxPrice),
        minRating: parseInt(minRating),
        skills: skills ? skills.split(',').map(s => s.trim()) : [],
        tags: tags ? tags.split(',').map(t => t.trim()) : [],
        featured: featured === 'true',
        verified: verified === 'true'
      }
    });
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ message: 'Search failed', error: error.message });
  }
};

// Calculate relevance score for search results
const calculateRelevanceScore = (query, listing) => {
  const queryLower = query.toLowerCase();
  let score = 0;

  // Title match (highest weight)
  if (listing.title.toLowerCase().includes(queryLower)) {
    score += 100;
  }

  // Description match
  if (listing.description.toLowerCase().includes(queryLower)) {
    score += 50;
  }

  // Skills match
  const skillsOffered = listing.skillsOffered || [];
  const skillsWanted = listing.skillsWanted || [];
  [...skillsOffered, ...skillsWanted].forEach(skill => {
    if (skill.toLowerCase().includes(queryLower)) {
      score += 30;
    }
  });

  // Tags match
  const tags = listing.tags || [];
  tags.forEach(tag => {
    if (tag.toLowerCase().includes(queryLower)) {
      score += 20;
    }
  });

  // Bonus for exact matches
  if (listing.title.toLowerCase() === queryLower) {
    score += 200;
  }

  return score;
};

// Get personalized recommendations
const getRecommendations = async (userId, limit = 5) => {
  try {
    // Get user's past deals and preferences
    const userDeals = await Deal.find({
      $or: [{ buyer: userId }, { seller: userId }],
      status: 'completed'
    }).populate('listing');

    // Extract user's interests
    const interests = new Set();
    userDeals.forEach(deal => {
      if (deal.listing) {
        deal.listing.skillsOffered?.forEach(skill => interests.add(skill));
        deal.listing.category && interests.add(deal.listing.category);
      }
    });

    // Find similar listings
    const recommendations = await Listing.aggregate([
      {
        $match: {
          status: 'active',
          owner: { $ne: userId },
          $or: [
            { category: { $in: Array.from(interests) } },
            { skillsOffered: { $in: Array.from(interests) } },
            { tags: { $in: Array.from(interests) } }
          ]
        }
      },
      {
        $lookup: {
          from: 'users',
          localField: 'owner',
          foreignField: '_id',
          as: 'owner'
        }
      },
      { $unwind: '$owner' },
      { $sort: { featured: -1, views: -1, createdAt: -1 } },
      { $limit: parseInt(limit) }
    ]);

    return recommendations;
  } catch (error) {
    console.error('Recommendation error:', error);
    return [];
  }
};

// Get search suggestions
const getSearchSuggestions = async (req, res) => {
  try {
    const { query = '', limit = 10 } = req.query;

    if (!query || query.length < 2) {
      return res.json({ suggestions: [] });
    }

    const suggestions = [];

    // Get matching listings
    const listingSuggestions = await Listing.aggregate([
      {
        $match: {
          status: 'active',
          $or: [
            { title: { $regex: query, $options: 'i' } },
            { 'skillsOffered': { $in: [new RegExp(query, 'i')] } },
            { tags: { $in: [new RegExp(query, 'i')] } }
          ]
        }
      },
      {
        $group: {
          _id: '$title',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 5 }
    ]);

    listingSuggestions.forEach(item => {
      suggestions.push({
        type: 'listing',
        text: item._id,
        count: item.count
      });
    });

    // Get matching skills
    const skillSuggestions = await Listing.aggregate([
      {
        $match: {
          status: 'active',
          'skillsOffered': { $in: [new RegExp(query, 'i')] }
        }
      },
      { $unwind: '$skillsOffered' },
      {
        $match: {
          'skillsOffered': { $regex: query, $options: 'i' }
        }
      },
      {
        $group: {
          _id: '$skillsOffered',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 5 }
    ]);

    skillSuggestions.forEach(item => {
      suggestions.push({
        type: 'skill',
        text: item._id,
        count: item.count
      });
    });

    // Get matching tags
    const tagSuggestions = await Listing.aggregate([
      {
        $match: {
          status: 'active',
          tags: { $in: [new RegExp(query, 'i')] }
        }
      },
      { $unwind: '$tags' },
      {
        $match: {
          tags: { $regex: query, $options: 'i' }
        }
      },
      {
        $group: {
          _id: '$tags',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 5 }
    ]);

    tagSuggestions.forEach(item => {
      suggestions.push({
        type: 'tag',
        text: item._id,
        count: item.count
      });
    });

    // Sort by relevance and remove duplicates
    const uniqueSuggestions = suggestions
      .filter((suggestion, index, self) => 
        index === self.findIndex(s => s.text === suggestion.text)
      )
      .sort((a, b) => b.count - a.count)
      .slice(0, parseInt(limit));

    res.json({ suggestions: uniqueSuggestions });
  } catch (error) {
    console.error('Suggestions error:', error);
    res.status(500).json({ message: 'Failed to get suggestions', error: error.message });
  }
};

// Get trending searches
const getTrendingSearches = async (req, res) => {
  try {
    const { limit = 10 } = req.query;

    // Get most popular categories
    const trendingCategories = await Listing.aggregate([
      { $match: { status: 'active' } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 }
    ]);

    // Get most popular skills
    const trendingSkills = await Listing.aggregate([
      { $match: { status: 'active' } },
      { $unwind: '$skillsOffered' },
      { $group: { _id: '$skillsOffered', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 }
    ]);

    // Get most popular tags
    const trendingTags = await Listing.aggregate([
      { $match: { status: 'active' } },
      { $unwind: '$tags' },
      { $group: { _id: '$tags', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 }
    ]);

    res.json({
      categories: trendingCategories.map(item => ({
        name: item._id,
        count: item.count
      })),
      skills: trendingSkills.map(item => ({
        skill: item._id,
        count: item.count
      })),
      tags: trendingTags.map(item => ({
        tag: item._id,
        count: item.count
      }))
    });
  } catch (error) {
    console.error('Trending searches error:', error);
    res.status(500).json({ message: 'Failed to get trending searches', error: error.message });
  }
};

module.exports = {
  searchListings,
  getSearchSuggestions,
  getTrendingSearches
};
