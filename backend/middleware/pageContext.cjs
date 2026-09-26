/**
 * Middleware to capture and propagate page_id (Screen ID from screen_master)
 * across all incoming requests and operations.
 */

const ROUTE_PAGE_MAP = {
  '/api/company': 1,             // Company
  '/api/employees': 2,           // Employee
  '/api/employee': 2,
  '/api/screens': 3,             // Screen Rights
  '/api/banks': 4,               // Bank Master
  '/api/bank': 4,
  '/api/transactions': 5,        // Transaction Master
  '/api/payment-mode': 5,
  '/api/expense-categories': 6,  // Expense Categories
  '/api/expense-category': 6,
  '/api/sizes': 7,               // Size Master
  '/api/size': 7,
  '/api/dealers': 8,             // Dealer Master
  '/api/dealer': 8,
  '/api/customers': 9,           // Customer Master
  '/api/customer': 9,
  '/api/stock-inward': 10,       // Stock Inward
  '/api/rate-master': 11,        // Rate Master
  '/api/stocks': 12,             // Stock Checking
  '/api/stock': 12,
  '/api/bills': 13,              // Billing
  '/api/bill': 13,
  '/api/credits': 14,            // Credit Received
  '/api/credit': 14,
  '/api/advances': 16,           // Advance / Pre-booking
  '/api/advance': 16,
  '/api/expenses': 17,           // Expenses
  '/api/expense': 17,
  '/api/accounting': 18,         // Amount Transaction / Accounting
  '/api/auth/profile': 19,       // Profile
  '/api/roles': 20,              // Role Master
  '/api/role': 20,
  '/api/orders': 22,             // Order Management
  '/api/order': 22,
  '/api/reports': 23,            // Reports
  '/api/dealer-payments': 24,    // Dealer Payment
  '/api/dealer-payment': 24,
  '/api/dashboard': 25,          // Dashboard
  '/api/settings': 26,           // Control Panel
  '/api/control-panel': 26,
  '/api/product-names': 27,      // Product Name Master
  '/api/product-name': 27,
  '/api/design-names': 28,       // Design Name Master
  '/api/design-name': 28,
  '/api/offers': 29,             // Offer Master
  '/api/whatsapp': 30,           // WhatsApp Control
  '/api/catalog': 31,            // Product Catalog
  '/api/checkout': 32,           // Checkout
  '/api/track-orders': 33        // Track Orders
};

function pageContextMiddleware(req, res, next) {
  let resolvedId = null;

  // 1. Check HTTP header 'x-page-id'
  if (req.headers && req.headers['x-page-id']) {
    const parsed = parseInt(req.headers['x-page-id'], 10);
    if (!isNaN(parsed) && parsed > 0) {
      resolvedId = parsed;
    }
  }

  // 2. Check request body 'page_id'
  if (!resolvedId && req.body && req.body.page_id != null) {
    const parsed = parseInt(req.body.page_id, 10);
    if (!isNaN(parsed) && parsed > 0) {
      resolvedId = parsed;
    }
  }

  // 3. Check query param 'page_id'
  if (!resolvedId && req.query && req.query.page_id != null) {
    const parsed = parseInt(req.query.page_id, 10);
    if (!isNaN(parsed) && parsed > 0) {
      resolvedId = parsed;
    }
  }

  // 4. Fallback to API route prefix mapping
  if (!resolvedId) {
    const url = req.originalUrl || req.url || '';
    for (const [prefix, id] of Object.entries(ROUTE_PAGE_MAP)) {
      if (url.startsWith(prefix)) {
        resolvedId = id;
        break;
      }
    }
  }

  // Attach to req object for controllers and models
  req.page_id = resolvedId;

  // Automatically ensure req.body has page_id if body is an object
  if (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) {
    if (resolvedId && req.body.page_id == null) {
      req.body.page_id = resolvedId;
    }
  }

  next();
}

module.exports = { pageContextMiddleware, ROUTE_PAGE_MAP };
