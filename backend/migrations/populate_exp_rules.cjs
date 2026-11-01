const brainPool = require('../config/brainDb.cjs');

async function populateExpRules() {
  console.log('--- Populating business rules for Expense Voucher Entry (PG-EXP) ---');

  const rules = [
    [
      'BR-EXP-001',
      'PG-EXP',
      'Mandatory Category Classification: All operational expense vouchers must be mapped to an approved cost-center category (category) with non-empty title/narration. Uncategorized expenses are rejected (HTTP 400).',
      'AUDIT_POLICY',
      1,
      'VALIDATED',
      'Lead Architect'
    ],
    [
      'BR-EXP-002',
      'PG-EXP',
      'Strict Positive Amount Enforcement: Expense disbursement amount must be strictly greater than zero (amount > 0). Non-numeric, zero, or negative expense entries are rejected (HTTP 400).',
      'ACCOUNTING_CONTROL',
      1,
      'VALIDATED',
      'Finance Team'
    ],
    [
      'BR-EXP-003',
      'PG-EXP',
      'Negative Outflow Polarity in Unified Ledger: In the central account_transactions ledger, expense amounts are strictly synchronized as negative values (-Math.abs(amount)) to accurately compute net cash flow and P&L expenses.',
      'ACCOUNTING_CONTROL',
      1,
      'VALIDATED',
      'Finance Team'
    ],
    [
      'BR-EXP-004',
      'PG-EXP',
      'General Ledger & P&L Statement Sync: Every recorded expense automatically generates balanced double-entry accounting records (Debit Expense Nominal Account, Credit Cash in Hand or Institutional Bank Account).',
      'DOUBLE_ENTRY',
      1,
      'VALIDATED',
      'Accounts Lead'
    ],
    [
      'BR-EXP-005',
      'PG-EXP',
      'Immutable Audit Trail via Superseding: Modifications to past expense entries preserve historical audit trails by marking old records superseded (markSuperseded) rather than destructively overwriting row history.',
      'AUDIT_POLICY',
      1,
      'VALIDATED',
      'Lead Architect'
    ],
    [
      'BR-EXP-006',
      'PG-EXP',
      'Bank Instrument & UTR Reference Enforcement: Expenses disbursed through electronic modes (upi, card, netbanking, cheque) require a valid institutional bank account (bank_uid) and an external instrument reference (ref_number / UTR).',
      'TREASURY_POLICY',
      1,
      'VALIDATED',
      'Treasury Lead'
    ],
    [
      'BR-EXP-007',
      'PG-EXP',
      'Cash Drawer Denomination Reconciliation: Physical cash expenses capture denomination piece counts, tendered amount, and change returned to guarantee end-of-day register drawer balance integrity.',
      'TREASURY_POLICY',
      1,
      'VALIDATED',
      'Audit Team'
    ],
    [
      'BR-EXP-008',
      'PG-EXP',
      'Voucher Voiding & P&L Restoration: Soft-deleting an expense voucher (markDeleted) immediately voids its transaction record in account_transactions and voids its General Ledger journal entry, restoring net profit margins.',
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

  console.log('--- Successfully populated all 8 rules for PG-EXP ---');
  process.exit(0);
}

populateExpRules().catch(err => {
  console.error('Failed to populate PG-EXP rules:', err);
  process.exit(1);
});
