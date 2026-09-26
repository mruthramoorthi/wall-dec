const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/settingsController.cjs');

router.get('/', ctrl.getSettings);
router.put('/', ctrl.updateSettings);
router.post('/', ctrl.updateSettings);
router.post('/test-order-notification', ctrl.testOrderNotification);

module.exports = router;
