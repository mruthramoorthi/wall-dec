const brainPool = require('../config/brainDb.cjs');

async function populateStkRules() {
  console.log('--- Populating business rules for Stock Inward Entry (PG-STK) ---');

  const rules = [
    [
      'BR-STK-001',
      'PG-STK',
      'Inward Atomic Inventory Increment: Saving an inward consignment batch atomically increments on-hand warehouse physical inventory in stock_master and links product line, design pattern, and size dimensions.',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'Inventory Head'
    ],
    [
      'BR-STK-002',
      'PG-STK',
      'Mandatory Dealer for Commercial Trade Inwards: Stock purchases require an active registered supplier dealer (dealer_uid). Supplier association cannot be omitted unless explicitly flagged as initial opening inventory (is_opening = 1).',
      'AUDIT_POLICY',
      1,
      'VALIDATED',
      'Compliance Lead'
    ],
    [
      'BR-STK-003',
      'PG-STK',
      'Mandatory Line Item Structural Integrity: Every inward item line must specify product_name_uid, design_name_uid, size_uid, positive piece count (pieces > 0), and total purchase cost (avg_total_rate > 0). Incomplete lines are rejected (HTTP 400).',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'Operations Lead'
    ],
    [
      'BR-STK-004',
      'PG-STK',
      'Weighted Cost Per Piece Formula: The unit purchase cost is strictly calculated using the exact formula: avg_rate_per_piece = avg_total_rate / pieces, providing the authoritative cost basis for gross margin and valuation calculations.',
      'ACCOUNTING_CONTROL',
      1,
      'VALIDATED',
      'Finance Team'
    ],
    [
      'BR-STK-005',
      'PG-STK',
      'Proportional Batch Payment Allocation: When upfront payments (cash, bank, split) are tendered on multi-line inward consignments, paid amounts are allocated proportionally across each item line based on its relative cost ratio.',
      'TREASURY_POLICY',
      1,
      'VALIDATED',
      'Treasury Lead'
    ],
    [
      'BR-STK-006',
      'PG-STK',
      'General Ledger & Inventory Asset Sync: Commercial inward batches automatically post double-entry vouchers (Debit Warehouse Inventory Asset Account, Credit Accounts Payable/Dealer Account and Cash/Bank for upfront payments).',
      'DOUBLE_ENTRY',
      1,
      'VALIDATED',
      'Accounts Lead'
    ],
    [
      'BR-STK-007',
      'PG-STK',
      'Opening Inventory Liability Exemption: Opening stock batches (is_opening = 1) initialize base inventory assets without creating accounts payable liabilities (due_amount = 0, credit_status = paid).',
      'ACCOUNTING_CONTROL',
      1,
      'VALIDATED',
      'Lead Architect'
    ],
    [
      'BR-STK-008',
      'PG-STK',
      'Soft-Delete Audit & Journal Reversal: Soft-deleting an inward consignment preserves historical purchase logs (delete_datetime = NOW()) while automatically voiding the linked General Ledger accounting voucher (voidJournalEntry).',
      'AUDIT_POLICY',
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

  console.log('--- Successfully populated all 8 rules for PG-STK ---');
  process.exit(0);
}

populateStkRules().catch(err => {
  console.error('Failed to populate PG-STK rules:', err);
  process.exit(1);
});
