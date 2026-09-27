const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const ctrl = require('../controllers/companyController.cjs');

const router = express.Router();

const IMAGE_STORE_DIR = path.join(__dirname, '..', '..', 'image-search-service', 'image-store');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    fs.mkdirSync(IMAGE_STORE_DIR, { recursive: true });
    cb(null, IMAGE_STORE_DIR);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '.png') || '.png';
    const safeExt = ['.jpg', '.jpeg', '.png', '.webp', '.svg'].includes(ext.toLowerCase()) ? ext.toLowerCase() : '.png';
    const prefix = file.fieldname === 'powered_by_logo' ? 'powered-logo' : 'comp-logo';
    const filename = `${prefix}-${Date.now()}-${Math.round(Math.random() * 100000)}${safeExt}`;
    cb(null, filename);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only image files are allowed.'));
  }
});

router.get('/', ctrl.get);
router.post(
  '/',
  upload.fields([
    { name: 'logo', maxCount: 1 },
    { name: 'powered_by_logo', maxCount: 1 }
  ]),
  ctrl.upsert
);
router.post('/test-smtp', ctrl.testSmtp);

router.get('/whatsapp-status', ctrl.getWhatsappStatus);
router.post('/whatsapp-reconnect', ctrl.reconnectWhatsapp);
router.post('/whatsapp-reset', ctrl.resetWhatsapp);
router.post('/whatsapp-toggle', ctrl.toggleWhatsappService);
router.post('/test-whatsapp', ctrl.testWhatsapp);
router.post('/whatsapp-send', ctrl.sendWhatsapp);

module.exports = router;
