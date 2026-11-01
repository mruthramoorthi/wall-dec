const brainPool = require('../config/brainDb.cjs');

async function populateAmtRules() {
  console.log('--- Populating business rules for Amount Transaction & Contra (PG-AMT) ---');

  const rules = [
    [
      'BR-AMT-001',
      'PG-AMT',
      'Contra Balance Equivalence: Contra transfers (Cash to Bank or Bank to Cash) must move identical monetary amounts simultaneously out of the source account and into the destination account. Debit must equal Credit.',
      'DOUBLE_ENTRY',
      1,
      'VALIDATED',
      'Lead Architect'
    ],
    [
      'BR-AMT-002',
      'PG-AMT',
      'Strict Signed Polarity Enforcement: Inflows (BILLING, ADVANCE, CREDIT_RECEIVED) are strictly stored as positive amounts (+amount), while outflows (EXPENSE, DEALER_PAYMENT) are strictly stored as negative amounts (-amount) for net cash flow aggregation.',
      'ACCOUNTING_CONTROL',
      1,
      'VALIDATED',
      'Finance Team'
    ],
    [
      'BR-AMT-003',
      'PG-AMT',
      'Multi-Source Ledger Synchronization: Transactions synchronize automatically from upstream transactional sources via composite key (source_table + source_uid). Orphan transactions without a registered source table are blocked.',
      'AUDIT_POLICY',
      1,
      'VALIDATED',
      'Lead Architect'
    ],
    [
      'BR-AMT-004',
      'PG-AMT',
      'Cascade Voiding on Source Deletion: When an upstream invoice, advance, or expense is voided/soft-deleted, the corresponding row in account_transactions is immediately marked delete_datetime = NOW() and excluded from active balances.',
      'ACCOUNTING_CONTROL',
      1,
      'VALIDATED',
      'Finance Team'
    ],
    [
      'BR-AMT-005',
      'PG-AMT',
      'Non-Negative Balance Threshold Guard: Contra cash-to-bank or bank-to-cash withdrawals cannot exceed the real-time cleared ledger balance to prevent negative physical cash drawers.',
      'TREASURY_POLICY',
      1,
      'VALIDATED',
      'Treasury Lead'
    ],
    [
      'BR-AMT-006',
      'PG-AMT',
      'Cash Denomination Auditability: Physical cash transactions record denomination breakdowns (denominations), tendered_amount, and change_returned to guarantee cash register drawer balance integrity.',
      'TREASURY_POLICY',
      1,
      'VALIDATED',
      'Audit Team'
    ],
    [
      'BR-AMT-007',
      'PG-AMT',
      'Bank Instrument Reference Tracking: Transactions processed via bank modes (upi, card, netbanking, cheque) require a valid institutional bank account (bank_uid) and external instrument reference (ref_number / UTR).',
      'AUDIT_POLICY',
      1,
      'VALIDATED',
      'Treasury Lead'
    ],
    [
      'BR-AMT-008',
      'PG-AMT',
      'Fiscal Ledger Immutability: Financial transactions cannot be modified through ad-hoc direct edits. Accounting corrections must be executed via compensating adjusting journal entries.',
      'DOUBLE_ENTRY',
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

  console.log('--- Successfully populated all 8 rules for PG-AMT ---');
  process.exit(0);
}

populateAmtRules().catch(err => {
  console.error('Failed to populate PG-AMT rules:', err);
  process.exit(1);
});
