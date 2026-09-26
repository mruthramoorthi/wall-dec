const express = require('express');
const router = express.Router();
const launcherController = require('../controllers/launcherController.cjs');

router.post('/visit', launcherController.logVisit);
router.get('/stats', launcherController.getStats);
router.post('/clear', launcherController.clearHistory);

module.exports = router;
