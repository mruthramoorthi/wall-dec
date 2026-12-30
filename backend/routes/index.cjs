const express = require('express');
const router = express.Router();

const dns = require('dns').promises;

router.get('/health', async (req, res) => {
  let hasInternet = false;
  try {
    const lookupPromise = dns.lookup('google.com');
    const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 2500));
    await Promise.race([lookupPromise, timeoutPromise]);
    hasInternet = true;
  } catch {
    hasInternet = false;
  }

  res.json({
    ok: true,
    status: 'online',
    internet: hasInternet,
    timestamp: Date.now()
  });
});

router.use('/size', require('./sizeRoutes.cjs'));
router.use('/dealer', require('./dealerRoutes.cjs'));
router.use('/stock-inward', require('./stockInwardRoutes.cjs'));
router.use('/stock', require('./stockRoutes.cjs'));
router.use('/customer', require('./customerRoutes.cjs'));
router.use('/bill', require('./billRoutes.cjs'));
router.use('/reports', require('./reportRoutes.cjs'));
router.use('/stock-check', require('./stockCheckRoutes.cjs'));
router.use('/advance', require('./advanceRoutes.cjs'));
router.use('/company', require('./companyRoutes.cjs'));
router.use('/employee', require('./employeeRoutes.cjs'));
router.use('/rate-master', require('./rateMasterRoutes.cjs'));
router.use('/credit', require('./creditRoutes.cjs'));
router.use('/auth', require('./authRoutes.cjs'));
router.use('/bank', require('./bankRoutes.cjs'));
router.use('/payment-mode', require('./paymentModeRoutes.cjs'));
router.use('/expense', require('./expenseRoutes.cjs'));
router.use('/expense-category', require('./expenseCategoryRoutes.cjs'));
router.use('/print', require('./printRoutes.cjs'));
router.use('/screens', require('./screenRoutes.cjs'));
router.use('/roles', require('./roleRoutes.cjs'));
router.use('/orders', require('./orderRoutes.cjs'));
router.use('/accounting', require('./accountingRoutes.cjs'));
router.use('/dealer-payments', require('./dealerPaymentRoutes.cjs'));
router.use('/settings', require('./settingsRoutes.cjs'));
router.use('/control-panel', require('./settingsRoutes.cjs'));
router.use('/launcher', require('./launcherRoutes.cjs'));
router.use('/product-name', require('./productNameRoutes.cjs'));
router.use('/design-name', require('./designNameRoutes.cjs'));
router.use('/offers', require('./offerRoutes.cjs'));
router.use('/whatsapp', require('./whatsappRoutes.cjs'));
router.use('/brain/testing-bot', require('./testingBotRoutes.cjs'));
router.use('/brain', require('./brainRoutes.cjs'));

module.exports = router;
