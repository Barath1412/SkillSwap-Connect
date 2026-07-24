const router = require('express').Router();
const ctrl = require('../controllers/listingController');
const auth = require('../middleware/auth');

// Protected static routes (MUST be defined before parametric /:id route)
router.get('/mine', auth, ctrl.getUserListings);
router.get('/user/my-listings', auth, ctrl.getUserListings);

// Public routes
router.get('/', ctrl.getListings);
router.get('/:id', ctrl.getListing);

// Protected routes
router.post('/', auth, ctrl.createListing);
router.put('/:id', auth, ctrl.updateListing);
router.delete('/:id', auth, ctrl.deleteListing);
router.patch('/:id/toggle-status', auth, ctrl.toggleListingStatus);

module.exports = router;
