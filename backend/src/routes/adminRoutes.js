const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const {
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
} = require('../controllers/adminController');

// All admin routes require authentication and admin role
router.use(auth);
router.use(isAdmin);

// Dashboard
router.get('/dashboard', getDashboardStats);

// User management
router.get('/users', getUsers);
router.put('/users/:userId', updateUser);
router.delete('/users/:userId', deleteUser);

// Listing management
router.get('/listings', getListings);
router.put('/listings/:listingId', updateListing);
router.delete('/listings/:listingId', deleteListing);

// Deal management
router.get('/deals', getDeals);
router.put('/deals/:dealId', updateDeal);

// Payment management
router.get('/payments', getPayments);
router.put('/payments/:paymentId', updatePayment);

// Analytics
router.get('/analytics', getAnalytics);

module.exports = router;
