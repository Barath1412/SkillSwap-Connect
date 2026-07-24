const router = require('express').Router();
const ctrl = require('../controllers/reviewController');
const auth = require('../middleware/auth');

router.post('/', auth, ctrl.createReview);
router.get('/user/:userId', ctrl.getUserReviews);

module.exports = router;
