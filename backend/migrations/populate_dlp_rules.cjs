const brainPool = require('../config/brainDb.cjs');

async function populateDlpRules() {
  console.log('--- Populating business rules for Dealer Payment Entry (PG-DLP) ---');

  const rules = [
    [
      'BR-DLP-001',
      'PG-DLP',
      'Payable Debt Cap & Anti-Overpayment: Disbursed payments to a supplier dealer cannot exceed the purchase inward outstanding due balance (payAmt <= inward.due_amount). Cleared purchases (due_amount <= 0) are locked against extra payments.',
      'TREASURY_POLICY',
      1,
      'VALIDATED',
      'Finance Team'
    ],
    [
      'BR-DLP-002',
      'PG-DLP',
      'Positive Disbursement Enforcement: Payment amount must be strictly greater than zero (payAmt > 0). Zero or negative supplier disbursement entries are rejected (HTTP 422).',
      'ACCOUNTING_CONTROL',
      1,
      'VALIDATED',
      'Finance Team'
    ],
    [
      'BR-DLP-003',
      'PG-DLP',
      'Real-Time Accounts Payable Status Transition: Submitting a dealer payment immediately updates the purchase balance and transitions status (due = 0 => PAID, due > 0 => PARTIALLY_PAID).',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'Lead Architect'
    ],
    [
      'BR-DLP-004',
      'PG-DLP',
      'Exclusion of Opening Stock Inwards: Initial inventory opening balances (is_opening = 1) are excluded from dealer payments. Only commercial trade inwards linked to an active dealer (dealer_uid IS NOT NULL) can receive payment vouchers.',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'Inventory Head'
    ],
    [
      'BR-DLP-005',
      'PG-DLP',
      'General Ledger & AP Subledger Posting: Every dealer payment disbursement automatically posts balanced double-entry vouchers (Debit Accounts Payable/Sundry Creditors, Credit Cash in Hand or Institutional Bank Account).',
      'DOUBLE_ENTRY',
      1,
      'VALIDATED',
      'Accounts Lead'
    ],
    [
      'BR-DLP-006',
      'PG-DLP',
      'Bank Instrument Reference Tracking: Electronic supplier payments (upi, card, netbanking, cheque) require a valid institutional bank account (bank_uid) and bank instrument/UTR transaction reference number (ref_number).',
      'AUDIT_POLICY',
      1,
      'VALIDATED',
      'Treasury Lead'
    ],
    [
      'BR-DLP-007',
      'PG-DLP',
      'Cash Outflow Denomination Auditability: Cash disbursements record physical cash denomination counts, tendered amount, and change returned to guarantee physical cash drawer reconciliation.',
      'TREASURY_POLICY',
      1,
      'VALIDATED',
      'Audit Team'
    ],
    [
      'BR-DLP-008',
      'PG-DLP',
      'Payment Voiding & Debt Reinstatement: Deleting/voiding a dealer payment automatically restores the unpaid amount to stock_inward.due_amount, decrements paid_amount, re-evaluates the credit status, and voids the General Ledger accounting voucher.',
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

  console.log('--- Successfully populated all 8 rules for PG-DLP ---');
  process.exit(0);
}

populateDlpRules().catch(err => {
  console.error('Failed to populate PG-DLP rules:', err);
  process.exit(1);
});
