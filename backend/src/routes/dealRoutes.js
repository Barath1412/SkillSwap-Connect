const router = require('express').Router();
const ctrl = require('../controllers/dealController');
const auth = require('../middleware/auth');

// Static protected routes (MUST be defined before parametric /:id routes)
router.get('/pending-count', auth, ctrl.getPendingCount);
router.get('/me', auth, ctrl.getUserDeals);
router.get('/', auth, ctrl.getUserDeals);

// Create deal
router.post('/', auth, ctrl.createDeal);

// Parametric routes
router.get('/:id', auth, ctrl.getDeal);
router.patch('/:id/status', auth, ctrl.updateDealStatus);
router.put('/:id/status', auth, ctrl.updateDealStatus);
router.put('/:id', auth, ctrl.updateDealStatus);
router.post('/:id/milestones', auth, ctrl.addMilestone);
router.post('/:id/deliverables', auth, ctrl.submitDeliverable);

module.exports = router;
