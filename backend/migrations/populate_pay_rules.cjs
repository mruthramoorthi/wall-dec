const brainPool = require('../config/brainDb.cjs');

async function populatePayRules() {
  console.log('--- Populating business rules for Payment Mode Master (PG-PAY) ---');

  const rules = [
    [
      'BR-PAY-001',
      'PG-PAY',
      'Permanent Ledger Deletion Protection: Payment modes cannot be hard-deleted from the database (delete_datetime = NOW()). They are only soft-deleted or deactivated (is_active = 0) to preserve historical accounting ledger integrity.',
      'AUDIT_POLICY',
      1,
      'VALIDATED',
      'Database Admin'
    ],
    [
      'BR-PAY-002',
      'PG-PAY',
      'Core System CASH Instrument Protection: The fundamental tender instrument CASH (is_cash = 1 / mode_code = \'cash\') can never be deleted or deactivated; it serves as the universal physical cash drawer baseline for the entire ERP.',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'Finance Head'
    ],
    [
      'BR-PAY-003',
      'PG-PAY',
      'Bank Linkage & Commercial Settlement Mandate: Payment modes marked as Bank-Linked (is_bank_linked = 1, e.g., UPI, NEFT, Card, Cheque) require a valid commercial bank account (bank_uid) for proper treasury settlement and contra accounting.',
      'ACCOUNTING_CONTROL',
      1,
      'VALIDATED',
      'Chief Accountant'
    ],
    [
      'BR-PAY-004',
      'PG-PAY',
      'Counter Tender Reference Number Capture: Digital, bank, or card tenders enforce capturing external payment reference identifiers (ref_number, UTR, Cheque No) on POS sales bills and receipt vouchers for banking reconciliation.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'Store Lead'
    ],
    [
      'BR-PAY-005',
      'PG-PAY',
      'Mode Name & Code Slug Uniqueness: Payment mode display names (mode_name) and code identifiers (mode_code, normalized to lowercase alphanumeric slugs) must be unique across all active payment modes (HTTP 409 Conflict).',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'Operations Lead'
    ],
    [
      'BR-PAY-006',
      'PG-PAY',
      'Cash Tender Denomination & Change Drawer Trigger: Tenders flagged as is_cash = 1 trigger the physical currency denomination modal (₹500, ₹200, ₹100, ₹50, ₹20, ₹10) and automatically compute change returned to customer at POS.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'Cashier Lead'
    ],
    [
      'BR-PAY-007',
      'PG-PAY',
      'Temporal Superseding Versioning on Mode Edit: Modifying payment mode configuration creates a historical audit record via markSuperseded: existing configuration rows are archived with update timestamps while a new current row is created with the same uid.',
      'AUDIT_POLICY',
      1,
      'VALIDATED',
      'Audit Team'
    ],
    [
      'BR-PAY-008',
      'PG-PAY',
      'Counter Tender Priority & Active Filtering: Transaction dropdowns filter active modes (is_active = 1) and prioritize physical cash first (CASE WHEN is_cash = 1 THEN 1 ELSE 2 END), followed alphabetically by instrument name.',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'UX Lead'
    ],
    [
      'BR-PAY-009',
      'PG-PAY',
      'Single Primary Cash Instrument Exclusivity: Exactly one primary Cash instrument (is_cash = 1 / mode_code = "cash") is permitted in the ERP. Creating a second cash mode is strictly rejected; all other modes must be digital or bank-linked.',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'Finance Head'
    ]
  ];

  for (const r of rules) {
    const [existing] = await brainPool.execute(
      'SELECT rule_id FROM business_rules WHERE rule_id = ?',
      [r[0]]
    );

    if (existing.length > 0) {
      await brainPool.execute(
        `UPDATE business_rules 
         SET page_code = ?, rule_description = ?, evidence_type = ?, version = ?, status = ?, validated_by = ?, effective_date = CURRENT_TIMESTAMP
         WHERE rule_id = ?`,
        [r[1], r[2], r[3], r[4], r[5], r[6], r[0]]
      );
      console.log(`Updated rule: ${r[0]}`);
    } else {
      await brainPool.execute(
        `INSERT INTO business_rules (rule_id, page_code, rule_description, evidence_type, version, status, validated_by, effective_date)
         VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
        r
      );
      console.log(`Inserted rule: ${r[0]}`);
    }
  }

  const [count] = await brainPool.execute('SELECT COUNT(*) as total FROM business_rules WHERE page_code = ?', ['PG-PAY']);
  console.log(`✅ Successfully populated. Total business rules for PG-PAY: ${count[0].total}`);
  process.exit(0);
}

populatePayRules().catch(err => {
  console.error('Error populating PG-PAY rules:', err);
  process.exit(1);
});
