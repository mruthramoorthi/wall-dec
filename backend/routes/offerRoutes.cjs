const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const ctrl = require('../controllers/offerController.cjs');

const router = express.Router();

const IMAGE_STORE_DIR = path.join(__dirname, '..', '..', 'image-search-service', 'image-store');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    fs.mkdirSync(IMAGE_STORE_DIR, { recursive: true });
    cb(null, IMAGE_STORE_DIR);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '.jpg').toLowerCase();
    const safeExts = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.mp4', '.webm', '.mov'];
    const finalExt = safeExts.includes(ext) ? ext : '.jpg';
    const filename = `offer-media-${Date.now()}-${Math.round(Math.random() * 100000)}${finalExt}`;
    cb(null, filename);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB max for video or animated gif
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/') || file.mimetype.startsWith('video/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image, GIF, or video files are allowed for offer banners.'));
    }
  }
});

router.get('/active', ctrl.getActive);
router.get('/', ctrl.list);
router.post('/', ctrl.create);
router.get('/:uid', ctrl.get);
router.put('/:uid', ctrl.update);
router.delete('/:uid', ctrl.remove);
router.patch('/:uid/toggle', ctrl.toggleStatus);
router.post('/upload-media', upload.single('file'), ctrl.uploadMedia);

module.exports = router;
