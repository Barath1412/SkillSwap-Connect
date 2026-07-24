const Listing = require('../models/Listing');
const Deal = require('../models/Deal');
const User = require('../models/User');

// Find skill barter matches for a user
const findMatches = async (req, res) => {
  try {
    const userId = req.user.id;
    const { limit = 10, category } = req.query;

    // Get user's skills and listings
    const user = await User.findById(userId);
    const userListings = await Listing.find({ owner: userId, type: 'barter' });

    if (!user || !userListings.length) {
      return res.json({ matches: [], message: 'No barter listings found for user' });
    }

    // Collect all skills the user offers and wants
    const userSkillsOffered = new Set();
    const userSkillsWanted = new Set();

    userListings.forEach(listing => {
      listing.skillsOffered?.forEach(skill => userSkillsOffered.add(skill.toLowerCase()));
      listing.skillsWanted?.forEach(skill => userSkillsWanted.add(skill.toLowerCase()));
    });

    // Find potential matches
    const query = {
      type: 'barter',
      owner: { $ne: userId }, // Exclude user's own listings
      status: 'active'
    };

    if (category && category !== 'all') {
      query.category = category;
    }

    const potentialListings = await Listing.find(query)
      .populate('owner', 'name email rating reviewCount')
      .limit(parseInt(limit) * 3); // Get more to filter

    // Score and rank matches
    const scoredMatches = potentialListings.map(listing => {
      const score = calculateMatchScore(
        userSkillsOffered,
        userSkillsWanted,
        listing.skillsOffered || [],
        listing.skillsWanted || []
      );

      return {
        listing,
        score,
        matchReason: generateMatchReason(
          userSkillsOffered,
          userSkillsWanted,
          listing.skillsOffered || [],
          listing.skillsWanted || []
        )
      };
    })
    .filter(match => match.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, parseInt(limit));

    res.json({
      matches: scoredMatches,
      userSkills: {
        offered: Array.from(userSkillsOffered),
        wanted: Array.from(userSkillsWanted)
      }
    });
  } catch (error) {
    console.error('Error finding matches:', error);
    res.status(500).json({ message: 'Failed to find matches', error: error.message });
  }
};

// Calculate match score between two users
const calculateMatchScore = (userOffered, userWanted, listingOffered, listingWanted) => {
  let score = 0;
  const reasons = [];

  // Convert to lowercase for comparison
  const userOfferedLower = Array.from(userOffered).map(s => s.toLowerCase());
  const userWantedLower = Array.from(userWanted).map(s => s.toLowerCase());
  const listingOfferedLower = listingOffered.map(s => s.toLowerCase());
  const listingWantedLower = listingWanted.map(s => s.toLowerCase());

  // Perfect match: User offers what listing wants AND listing offers what user wants
  const userOffersWhatListingWants = listingWantedLower.filter(want => 
    userOfferedLower.some(offer => offer.includes(want) || want.includes(offer))
  );
  
  const listingOffersWhatUserWants = userWantedLower.filter(want => 
    listingOfferedLower.some(offer => offer.includes(want) || want.includes(offer))
  );

  // Calculate base score
  if (userOffersWhatListingWants.length > 0 && listingOffersWhatUserWants.length > 0) {
    score += 100; // Perfect mutual match
    reasons.push('Perfect mutual skill match');
  } else if (userOffersWhatListingWants.length > 0) {
    score += 60; // User can fulfill listing's needs
    reasons.push('You can provide what they need');
  } else if (listingOffersWhatUserWants.length > 0) {
    score += 40; // Listing can fulfill user's needs
    reasons.push('They can provide what you need');
  }

  // Bonus points for exact skill matches
  const exactMatches = userOfferedLower.filter(skill => 
    listingWantedLower.some(want => want === skill)
  );
  score += exactMatches.length * 20;

  // Bonus points for similar skills
  const similarMatches = userOfferedLower.filter(skill => 
    listingWantedLower.some(want => 
      calculateSimilarity(skill, want) > 0.7
    )
  );
  score += similarMatches.length * 10;

  // Penalty for too many unmatched wants
  const unmatchedWants = Math.max(0, listingWantedLower.length - userOffersWhatListingWants.length);
  score -= unmatchedWants * 5;

  // Category bonus (if same category)
  score += 10;

  return Math.max(0, score);
};

// Calculate string similarity using simple algorithm
const calculateSimilarity = (str1, str2) => {
  const longer = str1.length > str2.length ? str1 : str2;
  const shorter = str1.length > str2.length ? str2 : str1;
  
  if (longer.length === 0) return 1.0;
  
  const editDistance = levenshteinDistance(longer, shorter);
  return (longer.length - editDistance) / longer.length;
};

// Calculate Levenshtein distance
const levenshteinDistance = (str1, str2) => {
  const matrix = [];
  
  for (let i = 0; i <= str2.length; i++) {
    matrix[i] = [i];
  }
  
  for (let j = 0; j <= str1.length; j++) {
    matrix[0][j] = j;
  }
  
  for (let i = 1; i <= str2.length; i++) {
    for (let j = 1; j <= str1.length; j++) {
      if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  
  return matrix[str2.length][str1.length];
};

// Generate human-readable match reason
const generateMatchReason = (userOffered, userWanted, listingOffered, listingWanted) => {
  const userOfferedLower = Array.from(userOffered).map(s => s.toLowerCase());
  const userWantedLower = Array.from(userWanted).map(s => s.toLowerCase());
  const listingOfferedLower = listingOffered.map(s => s.toLowerCase());
  const listingWantedLower = listingWanted.map(s => s.toLowerCase());

  const userOffersWhatListingWants = listingWantedLower.filter(want => 
    userOfferedLower.some(offer => offer.includes(want) || want.includes(offer))
  );
  
  const listingOffersWhatUserWants = userWantedLower.filter(want => 
    listingOfferedLower.some(offer => offer.includes(want) || want.includes(offer))
  );

  if (userOffersWhatListingWants.length > 0 && listingOffersWhatUserWants.length > 0) {
    return `Perfect match! You can help with ${userOffersWhatListingWants.slice(0, 2).join(', ')} and they can help with ${listingOffersWhatUserWants.slice(0, 2).join(', ')}.`;
  } else if (userOffersWhatListingWants.length > 0) {
    return `You can provide ${userOffersWhatListingWants.slice(0, 3).join(', ')}.`;
  } else if (listingOffersWhatUserWants.length > 0) {
    return `They can provide ${listingOffersWhatUserWants.slice(0, 3).join(', ')}.`;
  }
  
  return 'Potential skill overlap found.';
};

// Create a barter proposal
const createProposal = async (req, res) => {
  try {
    const { listingId, proposedSkills, message } = req.body;
    const userId = req.user.id;

    const listing = await Listing.findById(listingId);
    if (!listing) {
      return res.status(404).json({ message: 'Listing not found' });
    }

    if (listing.owner.toString() === userId) {
      return res.status(400).json({ message: 'Cannot propose barter to yourself' });
    }

    if (listing.type !== 'barter') {
      return res.status(400).json({ message: 'This listing is not available for barter' });
    }

    // Create deal with barter proposal
    const deal = new Deal({
      listing: listingId,
      buyer: userId,
      seller: listing.owner,
      mode: 'barter',
      title: `Barter Proposal: ${listing.title}`,
      description: message || 'Barter exchange proposal',
      barterOffer: {
        skillsOffered: proposedSkills || [],
        skillsWanted: listing.skillsWanted || [],
        description: message || 'Skill exchange proposal'
      },
      status: 'pending'
    });

    await deal.save();

    res.json({
      message: 'Barter proposal sent successfully',
      deal
    });
  } catch (error) {
    console.error('Error creating proposal:', error);
    res.status(500).json({ message: 'Failed to create proposal', error: error.message });
  }
};

// Get skill categories for better matching
const getSkillCategories = async (req, res) => {
  try {
    const categories = [
      {
        name: 'Design & Creative',
        skills: ['Graphic Design', 'Web Design', 'Logo Design', 'UI/UX Design', 'Illustration', 'Photography', 'Video Editing', 'Animation', 'Branding']
      },
      {
        name: 'Development',
        skills: ['Web Development', 'Mobile Development', 'Backend Development', 'Frontend Development', 'Database Design', 'API Development', 'DevOps', 'Testing', 'Code Review']
      },
      {
        name: 'Marketing',
        skills: ['Digital Marketing', 'SEO', 'Social Media Marketing', 'Content Marketing', 'Email Marketing', 'PPC Advertising', 'Analytics', 'Brand Strategy', 'Influencer Marketing']
      },
      {
        name: 'Writing & Translation',
        skills: ['Content Writing', 'Copywriting', 'Technical Writing', 'Blog Writing', 'Translation', 'Proofreading', 'Editing', 'Ghostwriting', 'Script Writing']
      },
      {
        name: 'Business',
        skills: ['Business Strategy', 'Financial Planning', 'Project Management', 'Consulting', 'Market Research', 'Sales', 'Customer Service', 'Operations', 'Legal']
      },
      {
        name: 'Other',
        skills: ['Teaching', 'Coaching', 'Research', 'Data Analysis', 'Administrative', 'Virtual Assistant', 'Transcription', 'Voice Over', 'Music Production']
      }
    ];

    res.json({ categories });
  } catch (error) {
    console.error('Error getting skill categories:', error);
    res.status(500).json({ message: 'Failed to get skill categories', error: error.message });
  }
};

// Get popular skills for suggestions
const getPopularSkills = async (req, res) => {
  try {
    const pipeline = [
      { $match: { type: 'barter', status: 'active' } },
      { $unwind: '$skillsOffered' },
      { $group: { _id: '$skillsOffered', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 50 }
    ];

    const popularSkills = await Listing.aggregate(pipeline);
    
    res.json({ 
      skills: popularSkills.map(item => ({
        skill: item._id,
        count: item.count
      }))
    });
  } catch (error) {
    console.error('Error getting popular skills:', error);
    res.status(500).json({ message: 'Failed to get popular skills', error: error.message });
  }
};

module.exports = {
  findMatches,
  createProposal,
  getSkillCategories,
  getPopularSkills
};
