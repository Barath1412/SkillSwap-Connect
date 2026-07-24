const router = require('express').Router();
const ctrl = require('../controllers/listingController');
const auth = require('../middleware/auth');

// Public routes
router.get('/', ctrl.getListings);
router.get('/:id', ctrl.getListing);

// Protected routes
router.post('/', auth, ctrl.createListing);
router.put('/:id', auth, ctrl.updateListing);
router.delete('/:id', auth, ctrl.deleteListing);
router.get('/user/my-listings', auth, ctrl.getUserListings);
router.patch('/:id/toggle-status', auth, ctrl.toggleListingStatus);

module.exports = router;
