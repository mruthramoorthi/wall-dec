const brainPool = require('../config/brainDb.cjs');

async function populateCreRules() {
  console.log('--- Populating business rules for Credit Received Entry (PG-CRE) ---');

  const rules = [
    [
      'BR-CRE-001',
      'PG-CRE',
      'Due Debt Cap & Anti-Overcollection: Collected credit payments cannot exceed the bill outstanding due balance (payAmt <= due_amount). Fully paid bills (due_amount <= 0) are locked against further collection receipts.',
      'ACCOUNTING_CONTROL',
      1,
      'VALIDATED',
      'Finance Team'
    ],
    [
      'BR-CRE-002',
      'PG-CRE',
      'Positive Receipt Value Enforcement: Receipt collection amount must be strictly greater than zero (payAmt > 0). Zero or negative credit collection entries are rejected (HTTP 422).',
      'ACCOUNTING_CONTROL',
      1,
      'VALIDATED',
      'Finance Team'
    ],
    [
      'BR-CRE-003',
      'PG-CRE',
      'Real-Time Debt Status Lifecycle Transition: Submitting a collection receipt recalculates the remaining due amount in real time and automatically transitions the bill status (due = 0 => PAID, due > 0 => PARTIALLY_PAID).',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'Lead Architect'
    ],
    [
      'BR-CRE-004',
      'PG-CRE',
      'Customer Advance Balance Offset Validation: When settling a credit debt using an existing customer advance deposit (advance_uid), the advance must be active (is_converted_to_bill = 0) and the adjustment amount cannot exceed the available advance balance.',
      'CREDIT_POLICY',
      1,
      'VALIDATED',
      'Credit Manager'
    ],
    [
      'BR-CRE-005',
      'PG-CRE',
      'Pre-Booking Stock Hold vs Release Choice: When offsetting an advance pre-booking against credit debt, the system enforces an explicit stock decision (keep_reserved retains stock hold; release_stock releases reserved items back into available inventory).',
      'WAREHOUSE_AUDIT',
      1,
      'VALIDATED',
      'Inventory Head'
    ],
    [
      'BR-CRE-006',
      'PG-CRE',
      'General Ledger & AR Subledger Posting: Every debt receipt automatically posts balanced journal vouchers (Debit Cash/Bank, Credit Accounts Receivable/Sundry Debtors), updating customer receivables in trial balance and aging reports.',
      'DOUBLE_ENTRY',
      1,
      'VALIDATED',
      'Accounts Lead'
    ],
    [
      'BR-CRE-007',
      'PG-CRE',
      'Payment Instrument & Drawer Validation: Cash mode tracks physical denomination counts, tendered amount, and change returned. Bank/UPI receipts require an institutional bank account (bank_uid) and instrument reference (ref_number).',
      'TREASURY_POLICY',
      1,
      'VALIDATED',
      'Treasury Lead'
    ],
    [
      'BR-CRE-008',
      'PG-CRE',
      'Receipt Voiding & Due Balance Restoration: Deleting/voiding a credit collection receipt automatically restores the unpaid amount to the bill due_amount, reverts the bill status, voids the General Ledger entry, and re-credits any offset customer advance.',
      'ACCOUNTING_CONTROL',
      1,
      'VALIDATED',
      'Lead Architect'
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

  console.log('--- Successfully populated all 8 rules for PG-CRE ---');
  process.exit(0);
}

populateCreRules().catch(err => {
  console.error('Failed to populate PG-CRE rules:', err);
  process.exit(1);
});
