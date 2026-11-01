const brainPool = require('../config/brainDb.cjs');

async function populateRepRules() {
  console.log('--- Populating business rules for Accounts Reports & Daybook (PG-REP) ---');

  const rules = [
    [
      'BR-REP-001',
      'PG-REP',
      'Chronological Daybook Ledger Completeness: Daybook aggregates all transaction vouchers chronologically (je.entry_date ASC, je.id ASC) across all operational voucher types (SALES_INVOICE, CUSTOMER_ADVANCE, CREDIT_RECEIPT, DEALER_PAYMENT, EXPENSE_VOUCHER, JOURNAL), verifying status = \'POSTED\' with zero omissions.',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'Chief Accountant'
    ],
    [
      'BR-REP-002',
      'PG-REP',
      'Double-Entry Trial Balance Parity Verification: In Trial Balance generation, cumulative debit postings must strictly equal cumulative credit postings (Math.abs(sumDebit - sumCredit) < 0.01). Any non-zero variance triggers an immediate out-of-balance discrepancy alert.',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'Finance Director'
    ],
    [
      'BR-REP-003',
      'PG-REP',
      'Dynamic Normal-Balance Running Ledger Math: In General Ledger statements, running balances calculate conditionally on account normal balance (DEBIT: running += dr - cr; CREDIT: running += cr - dr), preserving opening balance continuity across custom date intervals.',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'Financial Controller'
    ],
    [
      'BR-REP-004',
      'PG-REP',
      'Liquid Asset Cash & Bank Book Reconciliation: Cash Book and Bank Book statements isolate liquid assets (1010 Cash in Hand, 1020 Bank Accounts), calculating period opening balance, cash inflows, outflows, and closing balance per individual physical bank account.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'Treasury Head'
    ],
    [
      'BR-REP-005',
      'PG-REP',
      'Multi-Step Profit & Loss Margin Computation: P&L calculates gross and net performance: Gross Margin (Total Revenue - Cost of Goods Sold) and Net Operating Profit/Loss (Gross Profit - Operating Expenses), dynamically partitioned by primary account types.',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'CFO'
    ],
    [
      'BR-REP-006',
      'PG-REP',
      'Dual Register Inflow/Outflow Segregation: Receipt Register tracks all inbound collections (Billing, Advance, Credit Receipts), while Payment Register tracks all outbound disbursements (Dealer Inward Payments, General Expenses, Contra Transfers) with bank references.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'Accounts Manager'
    ],
    [
      'BR-REP-007',
      'PG-REP',
      'Customer Statement Receivables Ledger: Customer Ledger generates an itemized statement of all debits (sales invoices) and credits (advance pre-bookings, credit collections), calculating cumulative billed vs collected amounts and net customer balance.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'Credit Controller'
    ],
    [
      'BR-REP-008',
      'PG-REP',
      'Non-Repudiation Export & Printable Audit Trail: All 10 financial statements provide printable views and tabular CSV/PDF exports without altering posted journal lines, preserving non-repudiation and immutable audit trail standards.',
      'AUDIT_POLICY',
      1,
      'VALIDATED',
      'External Auditor'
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
    'SELECT COUNT(*) as cnt FROM business_rules WHERE page_code = "PG-REP"'
  );
  console.log(`Total rules for PG-REP in DB: ${res[0].cnt}`);
  process.exit(0);
}

populateRepRules().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});
