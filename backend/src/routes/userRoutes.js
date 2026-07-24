const router = require('express').Router();
const ctrl = require('../controllers/userController');
const auth = require('../middleware/auth');

// Protected static routes
router.get('/profile', auth, (req, res) => res.redirect(307, '/api/auth/me'));
router.put('/profile', auth, ctrl.updateMyProfile);

// Public parametric routes
router.get('/:id', ctrl.getUserProfile);

module.exports = router;
