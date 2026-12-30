const express = require('express');
const router = express.Router();
const { requireBrainAdmin } = require('../middleware/requireBrainAdmin.cjs');
const ctrl = require('../controllers/testingBotController.cjs');

// Every route under /api/brain/testing-bot strictly requires an authenticated Admin JWT
router.use(requireBrainAdmin);

// Admin Gemini & VAPT security config
router.get('/config', ctrl.getConfig);
router.put('/config', ctrl.updateConfig);

// Registered software connectors CRUD & handshake
router.get('/software', ctrl.listSoftware);
router.post('/software', ctrl.createSoftware);
router.put('/software/:id', ctrl.updateSoftware);
router.post('/software/:id/rotate-secret', ctrl.rotateSoftwareSecret);
router.post('/software/:id/handshake', ctrl.verifyHandshake);
router.delete('/software/:id', ctrl.deleteSoftware);

// Testing-only AI chat sessions
router.get('/sessions', ctrl.listSessions);
router.post('/sessions', ctrl.createSession);
router.get('/sessions/:sessionId/messages', ctrl.getSessionMessages);
router.post('/sessions/:sessionId/messages', ctrl.sendMessage);

// VAPT security audit logs
router.get('/audit-logs', ctrl.getAuditLogs);

module.exports = router;
