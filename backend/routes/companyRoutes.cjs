const express = require('express');
const ctrl = require('../controllers/companyController.cjs');
const router = express.Router();

router.get('/', ctrl.get);
router.post('/', ctrl.upsert);
router.post('/test-smtp', ctrl.testSmtp);

router.get('/whatsapp-status', ctrl.getWhatsappStatus);
router.post('/whatsapp-reconnect', ctrl.reconnectWhatsapp);
router.post('/whatsapp-reset', ctrl.resetWhatsapp);
router.post('/whatsapp-toggle', ctrl.toggleWhatsappService);
router.post('/test-whatsapp', ctrl.testWhatsapp);
router.post('/whatsapp-send', ctrl.sendWhatsapp);

module.exports = router;
