const brainPool = require('../config/brainDb.cjs');

async function populateCrpRules() {
  console.log('--- Populating business rules for Credit Report & Debt Aging (PG-CRP) ---');

  const rules = [
    [
      'BR-CRP-001',
      'PG-CRP',
      'Credit Scope Invariant Filtering: The debt aging statement is strictly restricted to credit sales invoices (b.is_credit = 1 AND b.delete_datetime IS NULL). Spot cash/UPI transactions with zero credit extended are excluded from the receivables ledger.',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'Chief Accountant'
    ],
    [
      'BR-CRP-002',
      'PG-CRP',
      'Real-Time Debt Aging Calculation: Overdue aging is dynamically computed in real-time as DATEDIFF(CURDATE(), b.due_date) whenever b.due_amount > 0 AND b.due_date < CURDATE(). Overdue rows are prominently highlighted in crimson with elapsed delinquency badges.',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'Credit Controller'
    ],
    [
      'BR-CRP-003',
      'PG-CRP',
      'Balance Due & Payment Reconciliation: Current balance due is enforced by formula: b.due_amount = MAX(0, b.grand_total - (total_receipts + advance_adjusted)). Cumulative customer payments are tracked as b.grand_total - b.due_amount.',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'Finance Manager'
    ],
    [
      'BR-CRP-004',
      'PG-CRP',
      'Three-Tier Debt Lifecycle Segmentation: Invoices are partitioned into three actionable collection states: overdue (delinquent past promised date), pending (unpaid but within agreed credit term), and paid (zero balance remaining).',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'Collections Head'
    ],
    [
      'BR-CRP-005',
      'PG-CRP',
      'Executive Receivables KPI Aggregation: The header dashboard computes four real-time metric aggregates: Total Credit Extended (SUM(grand_total)), Total Collected (SUM(grand_total - due_amount)), Total Outstanding Due (SUM(due_amount)), and Total Overdue Amount.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'CFO'
    ],
    [
      'BR-CRP-006',
      'PG-CRP',
      'Cross-Module Rapid Collection Routing: Unpaid invoices provide immediate contextual action routing directly to /credit-received?bill_uid=${bill_uid}, pre-loading customer and invoice parameters for rapid cashier debt settlement.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'Operations Head'
    ],
    [
      'BR-CRP-007',
      'PG-CRP',
      'Unallocated Customer Advance Visibility: The report inspects unadjusted customer credit balances (SUM(customer_advance.amount)), surfacing available deposit credits that collectors can immediately allocate against delinquent invoices.',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'Accounts Officer'
    ],
    [
      'BR-CRP-008',
      'PG-CRP',
      'Thermal Invoice Duplicate Audit Generation: Operators can instantly generate and print duplicate 58mm thermal receipts (openReceiptPdf(bill_uid, \'bill\')), providing portable audit proofs for on-field debt recovery personnel.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'Internal Auditor'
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
    'SELECT COUNT(*) as cnt FROM business_rules WHERE page_code = "PG-CRP"'
  );
  console.log(`Total rules for PG-CRP in DB: ${res[0].cnt}`);
  process.exit(0);
}

populateCrpRules().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});
