const User = require('../models/User');
const Listing = require('../models/Listing');
const Deal = require('../models/Deal');
const Payment = require('../models/Payment');
const Message = require('../models/Message');

// Check if user is admin
const isAdmin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({ message: 'Admin access required' });
  }
};

// Dashboard statistics
const getDashboardStats = async (req, res) => {
  try {
    const [
      totalUsers,
      totalListings,
      totalDeals,
      totalRevenue,
      recentUsers,
      recentListings,
      recentDeals,
      pendingPayments
    ] = await Promise.all([
      User.countDocuments(),
      Listing.countDocuments(),
      Deal.countDocuments(),
      Payment.aggregate([
        { $match: { status: 'completed' } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]),
      User.find().sort({ createdAt: -1 }).limit(5).select('name email createdAt'),
      Listing.find().sort({ createdAt: -1 }).limit(5).populate('owner', 'name'),
      Deal.find().sort({ createdAt: -1 }).limit(5).populate('buyer seller', 'name'),
      Payment.countDocuments({ status: 'pending' })
    ]);

    // Calculate growth metrics
    const now = new Date();
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
    const lastWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const [usersLastMonth, usersLastWeek, listingsLastMonth, listingsLastWeek] = await Promise.all([
      User.countDocuments({ createdAt: { $gte: lastMonth } }),
      User.countDocuments({ createdAt: { $gte: lastWeek } }),
      Listing.countDocuments({ createdAt: { $gte: lastMonth } }),
      Listing.countDocuments({ createdAt: { $gte: lastWeek } })
    ]);

    res.json({
      stats: {
        totalUsers,
        totalListings,
        totalDeals,
        totalRevenue: totalRevenue[0]?.total || 0,
        pendingPayments
      },
      growth: {
        users: {
          thisMonth: usersLastMonth,
          thisWeek: usersLastWeek
        },
        listings: {
          thisMonth: listingsLastMonth,
          thisWeek: listingsLastWeek
        }
      },
      recent: {
        users: recentUsers,
        listings: recentListings,
        deals: recentDeals
      }
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ message: 'Failed to get dashboard stats', error: error.message });
  }
};

// User management
const getUsers = async (req, res) => {
  try {
    const { page = 1, limit = 20, search = '', status = '', role = '' } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const query = {};
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }
    if (status) {
      query.status = status;
    }
    if (role) {
      query.role = role;
    }

    const [users, totalCount] = await Promise.all([
      User.find(query)
        .select('-password')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      User.countDocuments(query)
    ]);

    res.json({
      users,
      totalCount,
      page: parseInt(page),
      totalPages: Math.ceil(totalCount / parseInt(limit))
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ message: 'Failed to get users', error: error.message });
  }
};

const updateUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const updates = req.body;

    // Prevent admin from changing their own role
    if (req.user.id === userId && updates.role && updates.role !== 'admin') {
      return res.status(400).json({ message: 'Cannot change your own admin role' });
    }

    const user = await User.findByIdAndUpdate(
      userId,
      { $set: updates },
      { new: true, select: '-password' }
    );

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ message: 'User updated successfully', user });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ message: 'Failed to update user', error: error.message });
  }
};

const deleteUser = async (req, res) => {
  try {
    const { userId } = req.params;

    // Prevent admin from deleting themselves
    if (req.user.id === userId) {
      return res.status(400).json({ message: 'Cannot delete your own account' });
    }

    const user = await User.findByIdAndDelete(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Also delete user's listings and deals
    await Promise.all([
      Listing.deleteMany({ owner: userId }),
      Deal.deleteMany({ $or: [{ buyer: userId }, { seller: userId }] })
    ]);

    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ message: 'Failed to delete user', error: error.message });
  }
};

// Listing management
const getListings = async (req, res) => {
  try {
    const { page = 1, limit = 20, search = '', status = '', category = '', type = '' } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const query = {};
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }
    if (status) {
      query.status = status;
    }
    if (category) {
      query.category = category;
    }
    if (type) {
      query.type = type;
    }

    const [listings, totalCount] = await Promise.all([
      Listing.find(query)
        .populate('owner', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Listing.countDocuments(query)
    ]);

    res.json({
      listings,
      totalCount,
      page: parseInt(page),
      totalPages: Math.ceil(totalCount / parseInt(limit))
    });
  } catch (error) {
    console.error('Get listings error:', error);
    res.status(500).json({ message: 'Failed to get listings', error: error.message });
  }
};

const updateListing = async (req, res) => {
  try {
    const { listingId } = req.params;
    const updates = req.body;

    const listing = await Listing.findByIdAndUpdate(
      listingId,
      { $set: updates },
      { new: true }
    ).populate('owner', 'name email');

    if (!listing) {
      return res.status(404).json({ message: 'Listing not found' });
    }

    res.json({ message: 'Listing updated successfully', listing });
  } catch (error) {
    console.error('Update listing error:', error);
    res.status(500).json({ message: 'Failed to update listing', error: error.message });
  }
};

const deleteListing = async (req, res) => {
  try {
    const { listingId } = req.params;

    const listing = await Listing.findByIdAndDelete(listingId);
    if (!listing) {
      return res.status(404).json({ message: 'Listing not found' });
    }

    // Also delete related deals
    await Deal.deleteMany({ listing: listingId });

    res.json({ message: 'Listing deleted successfully' });
  } catch (error) {
    console.error('Delete listing error:', error);
    res.status(500).json({ message: 'Failed to delete listing', error: error.message });
  }
};

// Deal management
const getDeals = async (req, res) => {
  try {
    const { page = 1, limit = 20, status = '', search = '' } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const query = {};
    if (status) {
      query.status = status;
    }
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    const [deals, totalCount] = await Promise.all([
      Deal.find(query)
        .populate('buyer seller listing', 'name title')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Deal.countDocuments(query)
    ]);

    res.json({
      deals,
      totalCount,
      page: parseInt(page),
      totalPages: Math.ceil(totalCount / parseInt(limit))
    });
  } catch (error) {
    console.error('Get deals error:', error);
    res.status(500).json({ message: 'Failed to get deals', error: error.message });
  }
};

const updateDeal = async (req, res) => {
  try {
    const { dealId } = req.params;
    const updates = req.body;

    const deal = await Deal.findByIdAndUpdate(
      dealId,
      { $set: updates },
      { new: true }
    ).populate('buyer seller listing', 'name title');

    if (!deal) {
      return res.status(404).json({ message: 'Deal not found' });
    }

    res.json({ message: 'Deal updated successfully', deal });
  } catch (error) {
    console.error('Update deal error:', error);
    res.status(500).json({ message: 'Failed to update deal', error: error.message });
  }
};

// Payment management
const getPayments = async (req, res) => {
  try {
    const { page = 1, limit = 20, status = '', search = '' } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const query = {};
    if (status) {
      query.status = status;
    }

    const [payments, totalCount] = await Promise.all([
      Payment.find(query)
        .populate('payer receiver deal', 'name title')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Payment.countDocuments(query)
    ]);

    res.json({
      payments,
      totalCount,
      page: parseInt(page),
      totalPages: Math.ceil(totalCount / parseInt(limit))
    });
  } catch (error) {
    console.error('Get payments error:', error);
    res.status(500).json({ message: 'Failed to get payments', error: error.message });
  }
};

const updatePayment = async (req, res) => {
  try {
    const { paymentId } = req.params;
    const updates = req.body;

    const payment = await Payment.findByIdAndUpdate(
      paymentId,
      { $set: updates },
      { new: true }
    ).populate('payer receiver deal', 'name title');

    if (!payment) {
      return res.status(404).json({ message: 'Payment not found' });
    }

    res.json({ message: 'Payment updated successfully', payment });
  } catch (error) {
    console.error('Update payment error:', error);
    res.status(500).json({ message: 'Failed to update payment', error: error.message });
  }
};

// Analytics
const getAnalytics = async (req, res) => {
  try {
    const { period = '30d' } = req.query;
    
    let startDate;
    switch (period) {
      case '7d':
        startDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        break;
      case '90d':
        startDate = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    }

    const [
      userGrowth,
      listingGrowth,
      dealGrowth,
      revenueGrowth,
      categoryStats,
      typeStats
    ] = await Promise.all([
      // User growth
      User.aggregate([
        { $match: { createdAt: { $gte: startDate } } },
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' },
              day: { $dayOfMonth: '$createdAt' }
            },
            count: { $sum: 1 }
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } }
      ]),
      // Listing growth
      Listing.aggregate([
        { $match: { createdAt: { $gte: startDate } } },
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' },
              day: { $dayOfMonth: '$createdAt' }
            },
            count: { $sum: 1 }
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } }
      ]),
      // Deal growth
      Deal.aggregate([
        { $match: { createdAt: { $gte: startDate } } },
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' },
              day: { $dayOfMonth: '$createdAt' }
            },
            count: { $sum: 1 }
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } }
      ]),
      // Revenue growth
      Payment.aggregate([
        { $match: { createdAt: { $gte: startDate }, status: 'completed' } },
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' },
              day: { $dayOfMonth: '$createdAt' }
            },
            revenue: { $sum: '$amount' }
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } }
      ]),
      // Category statistics
      Listing.aggregate([
        { $match: { status: 'active' } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ]),
      // Type statistics
      Listing.aggregate([
        { $match: { status: 'active' } },
        { $group: { _id: '$type', count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ])
    ]);

    res.json({
      period,
      growth: {
        users: userGrowth,
        listings: listingGrowth,
        deals: dealGrowth,
        revenue: revenueGrowth
      },
      stats: {
        categories: categoryStats,
        types: typeStats
      }
    });
  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({ message: 'Failed to get analytics', error: error.message });
  }
};

module.exports = {
  isAdmin,
  getDashboardStats,
  getUsers,
  updateUser,
  deleteUser,
  getListings,
  updateListing,
  deleteListing,
  getDeals,
  updateDeal,
  getPayments,
  updatePayment,
  getAnalytics
};
