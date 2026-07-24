const express = require('express');
const router = express.Router();
const {
  searchListings,
  getSearchSuggestions,
  getTrendingSearches
} = require('../controllers/searchController');

// Public routes (no authentication required)
router.get('/trending', getTrendingSearches);
router.get('/suggestions', getSearchSuggestions);

// Search route (optional authentication for recommendations)
router.get('/', searchListings);

module.exports = router;
