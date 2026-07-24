const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const {
  findMatches,
  createProposal,
  getSkillCategories,
  getPopularSkills
} = require('../controllers/barterController');

// All routes require authentication
router.use(auth);

// Find skill barter matches
router.get('/matches', findMatches);

// Create barter proposal
router.post('/proposal', createProposal);

// Get skill categories for suggestions
router.get('/skills/categories', getSkillCategories);

// Get popular skills
router.get('/skills/popular', getPopularSkills);

module.exports = router;
