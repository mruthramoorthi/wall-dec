const brainPool = require('../config/brainDb.cjs');

async function populateOrdRules() {
  console.log('--- Populating business rules for Order Management & Fulfillment (PG-ORD) ---');

  const rules = [
    [
      'BR-ORD-001',
      'PG-ORD',
      'AWB & Courier Dispatch Gate: Orders cannot be transitioned to Shipped or Dispatched status without entering a registered courier carrier name and consignment tracking AWB number (shipment_number).',
      'LOGISTICS_POLICY',
      1,
      'VALIDATED',
      'Logistics Head'
    ],
    [
      'BR-ORD-002',
      'PG-ORD',
      'Atomic Concurrency Inventory Reservation: Order placement performs an atomic row-lock (FOR UPDATE) verifying available stock (Inward - Billed - Prebooked - Active Orders). If requested quantity exceeds stock, the order is rejected (HTTP 409 Conflict), preventing overselling.',
      'WAREHOUSE_AUDIT',
      1,
      'VALIDATED',
      'Inventory Head'
    ],
    [
      'BR-ORD-003',
      'PG-ORD',
      'Fulfillment Lifecycle State Machine: Orders follow a validated lifecycle progression: Pending => Confirmed => Processing => Shipped => Delivered. Premature status jumps without logistics evidence are prohibited.',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'Operations Lead'
    ],
    [
      'BR-ORD-004',
      'PG-ORD',
      'Automated Official Invoicing on Delivery: Marking an order as Delivered automatically generates an official tax sales bill in bill_master, deducts warehouse inventory, updates payment_status = Paid, and links bill_uid.',
      'ACCOUNTING_CONTROL',
      1,
      'VALIDATED',
      'Finance Team'
    ],
    [
      'BR-ORD-005',
      'PG-ORD',
      'Double-Entry Revenue & Cash Realization: Order conversion to bill automatically posts double-entry accounting entries: Debit Cash in Hand or Bank/Payment Gateway Ledger, Credit Product Sales Revenue Account.',
      'DOUBLE_ENTRY',
      1,
      'VALIDATED',
      'Accounts Lead'
    ],
    [
      'BR-ORD-006',
      'PG-ORD',
      'Stock Hold Release on Order Cancellation: Cancelling an undelivered order (Pending, Confirmed, Processing) immediately releases reserved pieces back to available inventory and records mandatory cancellation reason and timestamp.',
      'WAREHOUSE_AUDIT',
      1,
      'VALIDATED',
      'Inventory Head'
    ],
    [
      'BR-ORD-007',
      'PG-ORD',
      'Delivered Order Cancellation Lock: An order that is Delivered and converted to an official sales bill cannot be cancelled via order management; it must be handled through formal credit note / sales return workflows.',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'Lead Architect'
    ],
    [
      'BR-ORD-008',
      'PG-ORD',
      'Customer Transit Issue & Grievance Governance: Customer transit damage or fulfillment tickets require structured issue_type and issue_description. Resolution transitions require logged administrator audit notes.',
      'AUDIT_POLICY',
      1,
      'VALIDATED',
      'Support Lead'
    ]
  ];

  for (const [rule_id, page_code, desc, evidence, version, status, validated_by] of rules) {
    await brainPool.query(`
      INSERT INTO business_rules (rule_id, page_code, rule_description, evidence_type, version, status, validated_by, effective_date)
      VALUES (?, ?, ?, ?, ?, ?, ?, CURDATE())
      ON DUPLICATE KEY UPDATE
        rule_description = VALUES(rule_description),
        evidence_type = VALUES(evidence_type),
        version = VALUES(version),
        status = VALUES(status),
        validated_by = VALUES(validated_by),
        effective_date = VALUES(effective_date)
    `, [rule_id, page_code, desc, evidence, version, status, validated_by]);
    console.log(`✓ Upserted rule ${rule_id}`);
  }

  console.log('--- Successfully populated all 8 rules for PG-ORD ---');
  process.exit(0);
}

populateOrdRules().catch(err => {
  console.error('Failed to populate PG-ORD rules:', err);
  process.exit(1);
});
