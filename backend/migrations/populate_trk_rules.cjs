const brainPool = require('../config/brainDb.cjs');

async function populateTrkRules() {
  console.log('--- Populating business rules for Public Order & Advance Tracker (PG-TRK) ---');

  const rules = [
    [
      'BR-TRK-001',
      'PG-TRK',
      'Customer Authentication Boundary: Access to order tracking requires an authenticated customer session (currentUser.uid); unauthenticated visitors are presented with an authentication gate modal directing them to /login.',
      'SECURITY_GOVERNANCE',
      1,
      'VALIDATED',
      'Security Officer'
    ],
    [
      'BR-TRK-002',
      'PG-TRK',
      'Dynamic Multi-Stage Delivery Timeline: A visual 4-stage tracking stepper (Order Placed ➔ Stock Confirmed ➔ In Transit ➔ Delivered) dynamically transitions based on orders_master.status, highlighting courier milestones and fulfillment progress.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'UX Lead'
    ],
    [
      'BR-TRK-003',
      'PG-TRK',
      'Live Courier Partner AWB Tracking & Clipboard Action: When an order enters Shipped status, orders_master.shipment_number (AWB) and courier_details are displayed with an integrated one-click clipboard copy utility for third-party courier tracking.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'Logistics Lead'
    ],
    [
      'BR-TRK-004',
      'PG-TRK',
      'Pre-Dispatch Order Cancellation & Stock Release: Customers can cancel orders in Pending, Placed, Processing, or Confirmed status with a mandatory cancellation reason; cancellation sets status = "Cancelled", updates cancelled_at = NOW(), and immediately releases reserved panels back into free warehouse inventory (available_pcs).',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'Inventory Controller'
    ],
    [
      'BR-TRK-005',
      'PG-TRK',
      'Shipped & Delivered Order Cancellation Lockout: Order cancellation is strictly blocked once an order status has progressed to Shipped, Delivered, or Closed (rejecting requests with HTTP 400: "Cannot cancel an order that has already been shipped/delivered").',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'Operations Head'
    ],
    [
      'BR-TRK-006',
      'PG-TRK',
      'Automated Invoice Generation on Delivery: When an order transitions to Delivered or Closed, convertOrderToBill() automatically creates an official bill_master invoice, links orders_master.bill_uid, posts general ledger journals via accountingService, and unlocks receipt PDF download (openReceiptPdf).',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'Finance Controller'
    ],
    [
      'BR-TRK-007',
      'PG-TRK',
      'Verified Buyer Star Rating & Review Feedback: Delivered panel items display interactive star rating pickers (1 to 5 stars) and review text inputs, logging buyer feedback in product_feedback with verified customer attribution.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'Customer Relations Lead'
    ],
    [
      'BR-TRK-008',
      'PG-TRK',
      'Post-Delivery Defect & Dispute Ticketing: Customers can file issue tickets for damaged or incorrect panels (Defect / Damaged Panels, Wrong Item, Quantity Shortage); records issue_type, issue_description, and sets issue_status = "Reported" for admin investigation.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'Support Lead'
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
    'SELECT COUNT(*) as cnt FROM business_rules WHERE page_code = "PG-TRK"'
  );
  console.log(`Successfully populated rules for PG-TRK! Total in DB: ${res[0].cnt}`);
  process.exit(0);
}

populateTrkRules().catch(err => {
  console.error('Failed to populate PG-TRK rules:', err);
  process.exit(1);
});
