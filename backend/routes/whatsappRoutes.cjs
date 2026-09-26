const express = require('express');
const multer = require('multer');
const ctrl = require('../controllers/whatsappController.cjs');
const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 } // 10 MB limit
});

router.get('/status', ctrl.getStatus);
router.post('/trigger-online', ctrl.triggerOnline);
router.post('/reconnect', ctrl.reconnect);
router.post('/reset', ctrl.reset);
router.get('/logs', ctrl.getLogs);
router.post('/send', ctrl.sendMessage);
router.post('/send-image', ctrl.sendImage);
router.post('/retry/:id', ctrl.retryLog);
router.delete('/logs/:id', ctrl.deleteLog);
router.delete('/logs', ctrl.clearLogs);
router.get('/contacts', ctrl.getContacts);
router.post('/contacts/sync', ctrl.syncContacts);
router.post('/contacts/import', upload.single('file'), ctrl.importContacts);
router.post('/parse-contacts-file', upload.single('file'), ctrl.parseContactsFile);
router.get('/download-template', ctrl.downloadTemplate);
router.post('/send-bulk', ctrl.sendBulk);

module.exports = router;
