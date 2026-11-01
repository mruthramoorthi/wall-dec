const brainPool = require('../config/brainDb.cjs');

async function populateRules() {
  console.log('--- Updating and populating business rules for Customer Advance Pre-booking (PG-ADV) ---');

  // 1. Update BR-ADV-001 to explicitly include "edited or deleted"
  await brainPool.query(`
    UPDATE business_rules
    SET rule_description = 'Non-Reversible Advance Token: An advance prebook code cannot be edited or deleted once adjusted against a counter sales invoice.'
    WHERE rule_id = 'BR-ADV-001'
  `);
  console.log('✓ Updated BR-ADV-001 (cannot be edited or deleted)');

  // 2. Insert BR-ADV-002 through BR-ADV-009
  const rules = [
    [
      'BR-ADV-002',
      'PG-ADV',
      'Mandatory Stock Item Selection: When marked as a Pre-booking, at least one physical stock item must be selected to hold reservation.',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'Lead Architect'
    ],
    [
      'BR-ADV-003',
      'PG-ADV',
      'Real-Time Anti-Overselling Guard: A pre-booking cannot reserve more pieces than real-time available inventory (Inward - Billed - Active Pre-bookings). Out of stock items are rejected.',
      'WAREHOUSE_AUDIT',
      1,
      'VALIDATED',
      'Inventory Head'
    ],
    [
      'BR-ADV-004',
      'PG-ADV',
      'Positive Deposit Requirement: The collected advance deposit amount must be strictly greater than zero (amount > 0). Negative or zero deposits are rejected.',
      'ACCOUNTING_CONTROL',
      1,
      'VALIDATED',
      'Finance Team'
    ],
    [
      'BR-ADV-005',
      'PG-ADV',
      'Mandatory Customer Association: Every advance voucher must be linked to a registered customer account (name and mobile). Anonymous deposits are prohibited.',
      'SECURITY_POLICY',
      1,
      'VALIDATED',
      'Compliance Lead'
    ],
    [
      'BR-ADV-006',
      'PG-ADV',
      'Double-Entry General Ledger Sync: Every recorded advance automatically generates balanced journal entries (Debit Cash/Bank, Credit Customer Advance Liability). Soft-deleting an advance voids the ledger entry.',
      'DOUBLE_ENTRY',
      1,
      'VALIDATED',
      'Accounts Lead'
    ],
    [
      'BR-ADV-007',
      'PG-ADV',
      'Payment Instrument Validation: Cash transactions capture denomination breakdowns, tendered amount, and change returned. Bank/UPI modes require a linked bank master record and reference number.',
      'TREASURY_POLICY',
      1,
      'VALIDATED',
      'Treasury Lead'
    ],
    [
      'BR-ADV-008',
      'PG-ADV',
      'Unique Token Identity: Every pre-booking is assigned a unique sequential identifier code (ADV-XXXXX / PB-XXXXX) for single-scan lookup and conversion during sales checkout.',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'System'
    ],
    [
      'BR-ADV-009',
      'PG-ADV',
      'Automatic Lifecycle Reversibility: When a sales bill adjusting an advance is voided or cancelled, the pre-booking automatically reverts to unbilled status, restoring the advance credit and stock hold.',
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

  console.log('--- Successfully populated all 9 rules for Customer Advance Pre-booking ---');
  process.exit(0);
}

populateRules().catch(err => {
  console.error('Failed to populate rules:', err);
  process.exit(1);
});
