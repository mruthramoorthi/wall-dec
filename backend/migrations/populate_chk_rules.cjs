const brainPool = require('../config/brainDb.cjs');

async function populateChkRules() {
  console.log('--- Populating business rules for Public Customer Checkout (PG-CHK) ---');

  const rules = [
    [
      'BR-CHK-001',
      'PG-CHK',
      'Verified Indian Postal Pincode Validation: Mandatory 6-digit postal code format (/^\\d{6}$/) validated client-side and recorded in orders_master.shipping_pincode for courier parcel dispatch and address deliverability.',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'Logistics Lead'
    ],
    [
      'BR-CHK-002',
      'PG-CHK',
      'Non-Empty Cart Precondition: Checkout submission requires cart.length > 0 and total pieces >= 1; attempts to check out with an empty cart raise a blocking validation banner and prompt customer navigation back to /catalog.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'UX Lead'
    ],
    [
      'BR-CHK-003',
      'PG-CHK',
      'Atomic Inventory Stock Concurrency Lock: In orderModel.createOrder(), each cart line item executes a SELECT ... FOR UPDATE row lock verifying available_pcs >= item.quantity (free stock after inward minus billed, prebooked, and open orders). Depleted stock aborts transaction with HTTP 409 Conflict.',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'Database Architect'
    ],
    [
      'BR-CHK-004',
      'PG-CHK',
      'Mandatory Customer Shipping Identity & Address Verification: Enforces non-blank recipient name (shipping_name), 10-digit mobile number (shipping_phone), complete street address, city, and state before order placement is permitted.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'Compliance Officer'
    ],
    [
      'BR-CHK-005',
      'PG-CHK',
      'Sequential Order Tracking Number Generation: Every successful customer order is assigned an automated human-readable tracking identifier in format ORD-YYYYMMDD-XXXX (using current date string and randomized 4-digit sequence) stored in orders_master.order_number.',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'Systems Architect'
    ],
    [
      'BR-CHK-006',
      'PG-CHK',
      'Automated Multi-Channel Order Notification Dispatch: Upon successful order transaction commit, orderNotificationService.sendOrderNotification() asynchronously triggers customer WhatsApp order confirmation messages and store admin email dispatch without blocking API response.',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'Communications Lead'
    ],
    [
      'BR-CHK-007',
      'PG-CHK',
      'Payment Mode Selection & Delivery Tiering: Supports Cash on Delivery (COD) and Online UPI/Card (ONLINE) payment modes with automated delivery surcharge waiver (free delivery on orders >= ₹5,000, otherwise standard flat delivery fee ₹250).',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'Finance Controller'
    ],
    [
      'BR-CHK-008',
      'PG-CHK',
      'Post-Order Cart Purge & Live Tracking Deep-Link: Upon 201 Created confirmation, the client cart is purged (onOrderComplete/onClearCart), the completed order summary view renders order reference ID and net amount, and deep-links the user to /track-orders.',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'Frontend Architect'
    ]
  ];

  for (const r of rules) {
    const [rule_id, page_code, rule_description, evidence_type, version, status, validated_by] = r;
    await brainPool.query(
      `INSERT INTO business_rules (rule_id, page_code, rule_description, evidence_type, version, status, validated_by, effective_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, CURDATE())
       ON DUPLICATE KEY UPDATE
         rule_description = VALUES(rule_description),
         evidence_type = VALUES(evidence_type),
         version = VALUES(version),
         status = VALUES(status),
         validated_by = VALUES(validated_by),
         effective_date = VALUES(effective_date)`,
      [rule_id, page_code, rule_description, evidence_type, version, status, validated_by]
    );
    console.log(`Saved rule ${rule_id}`);
  }

  const [res] = await brainPool.query(
    'SELECT COUNT(*) as cnt FROM business_rules WHERE page_code = "PG-CHK"'
  );
  console.log(`Successfully populated rules for PG-CHK! Total in DB: ${res[0].cnt}`);
  process.exit(0);
}

populateChkRules().catch(err => {
  console.error('Failed to populate PG-CHK rules:', err);
  process.exit(1);
});
