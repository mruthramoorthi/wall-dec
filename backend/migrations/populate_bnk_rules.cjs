const brainPool = require('../config/brainDb.cjs');

async function populateBnkRules() {
  console.log('--- Populating business rules for Bank Master (PG-BNK) ---');

  const rules = [
    [
      'BR-BNK-001',
      'PG-BNK',
      'Bank Account Deletion Protection & Ledger Integrity: Commercial bank accounts must never be hard-deleted (delete_datetime = NOW()). Accounts linked to transactions (account_transactions, dealer_payments, bill_payments, expenses) remain preserved to guarantee continuous double-entry ledger reconciliation.',
      'AUDIT_POLICY',
      1,
      'VALIDATED',
      'Database Admin'
    ],
    [
      'BR-BNK-002',
      'PG-BNK',
      'Strict Account Number Uniqueness: Bank account numbers (account_number) must be globally unique across all active bank master accounts. Attempting to register an existing account number is rejected (HTTP 409 Conflict).',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'Finance Head'
    ],
    [
      'BR-BNK-003',
      'PG-BNK',
      'Bank Code Uniqueness & Uppercase Normalization: Short bank identifiers (bank_code, e.g., HDFC, SBI, ICICI) are automatically normalized to uppercase and must be unique among active bank accounts (HTTP 409 Conflict).',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'Operations Lead'
    ],
    [
      'BR-BNK-004',
      'PG-BNK',
      'Statutory IFSC Code Syntax & RBI Format Validation: Every commercial account requires an official 11-character alphanumeric IFSC code conforming to RBI standard syntax: 4 uppercase alphabets, a literal 0, and 6 alphanumeric branch characters (/^[A-Z]{4}0[A-Z0-9]{6}$/).',
      'LEGAL_REGULATORY',
      1,
      'VALIDATED',
      'Compliance Lead'
    ],
    [
      'BR-BNK-005',
      'PG-BNK',
      'Non-Negative Opening Balance Asset Initialization: Opening ledger balance must be non-negative (opening_balance >= 0.00). Initial balances initialize the opening bank asset balance in the general ledger and financial reports.',
      'ACCOUNTING_CONTROL',
      1,
      'VALIDATED',
      'Chief Accountant'
    ],
    [
      'BR-BNK-006',
      'PG-BNK',
      'Mandatory Branch & City Geographical Attribution: Every commercial bank account mandates an explicit physical Branch name and City (branch, city) to distinguish multiple branch accounts held under the same banking institution.',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'Operations Lead'
    ],
    [
      'BR-BNK-007',
      'PG-BNK',
      'Temporal Superseding Versioning on Account Modification: Modifying bank account details preserves historical audit continuity via markSuperseded: existing rows are archived with update timestamps while a new current row is created with the same uid.',
      'AUDIT_POLICY',
      1,
      'VALIDATED',
      'Audit Team'
    ],
    [
      'BR-BNK-008',
      'PG-BNK',
      'Multi-Column Debounced Search & Directional Sort: The banking dashboard provides real-time debounced searching across bank name, code, account number, IFSC, branch, and city, with bidirectional column sorting.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'UX Lead'
    ],
    [
      'BR-BNK-009',
      'PG-BNK',
      'Branch Address Auto-Resolution: When adding new bank accounts from fast modal views, if branch or city are left empty, the system automatically resolves sensible defaults from the bank name to prevent operational halt.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'Cashier Lead'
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

  const [count] = await brainPool.execute('SELECT COUNT(*) as total FROM business_rules WHERE page_code = ?', ['PG-BNK']);
  console.log(`✅ Successfully populated. Total business rules for PG-BNK: ${count[0].total}`);
  process.exit(0);
}

populateBnkRules().catch(err => {
  console.error('Error populating PG-BNK rules:', err);
  process.exit(1);
});
