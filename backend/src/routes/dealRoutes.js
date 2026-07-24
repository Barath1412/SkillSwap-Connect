const router = require('express').Router();
const ctrl = require('../controllers/dealController');
const auth = require('../middleware/auth');

router.post('/', auth, ctrl.createDeal);
router.get('/me', auth, ctrl.getUserDeals);
router.get('/:id', auth, ctrl.getDeal);
router.put('/:id', auth, ctrl.updateDealStatus);
router.post('/:id/milestones', auth, ctrl.addMilestone);
router.post('/:id/deliverables', auth, ctrl.submitDeliverable);

module.exports = router;
