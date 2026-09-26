require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const routes = require('./routes/index.cjs');
const { errorHandler } = require('./middleware/errorHandler.cjs');
const { serveOptimizedImage } = require('./middleware/imageOptimizer.cjs');

const { pageContextMiddleware } = require('./middleware/pageContext.cjs');

const app = express();
app.use(cors());
app.use(express.json());
app.use(pageContextMiddleware);

// Serve optimized and resized WebP images from the image store with on-the-fly caching
app.get('/images/*', serveOptimizedImage);
const IMAGE_STORE = path.join(__dirname, '..', 'image-search-service', 'image-store');
app.use('/images', express.static(IMAGE_STORE));

app.use('/api', routes);

app.get('/health', (req, res) => res.json({ ok: true }));

app.use(errorHandler);

let server;

if (require.main === module) {
  const PORT = process.env.PORT || 4000;
  server = app.listen(PORT, () => console.log(`Inventory ERP API listening on port ${PORT}`));

  const whatsappService = require('./services/whatsappService.cjs');
  const whatsappAlertMonitor = require('./services/whatsappAlertMonitor.cjs');

  // Start WhatsApp background connection alert monitor
  whatsappAlertMonitor.start(60000);

  function shutdown() {
    try {
      whatsappAlertMonitor.stop();
      whatsappService.destroy();
    } catch (_) {}
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 2000).unref();
  }
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

module.exports = app;

