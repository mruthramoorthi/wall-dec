const brainPool = require('../config/brainDb.cjs');

async function populateExcRules() {
  console.log('--- Populating business rules for Expense Category Master (PG-EXC) ---');

  const rules = [
    [
      'BR-EXC-001',
      'PG-EXC',
      'Historical Expense Voucher Soft-Delete Preservation: Expense categories must never be hard-deleted from the database (delete_datetime = NOW()). Soft-delete preserves historical expense vouchers and general ledger audit trails.',
      'AUDIT_POLICY',
      1,
      'VALIDATED',
      'Database Admin'
    ],
    [
      'BR-EXC-002',
      'PG-EXC',
      'Case-Insensitive Category Name Uniqueness: Category names (category_name) must be globally unique across the organization case-insensitively (LOWER(category_name)). Registering a duplicate category is rejected (HTTP 409 Conflict).',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'Finance Head'
    ],
    [
      'BR-EXC-003',
      'PG-EXC',
      'Recorded Voucher Dependency & Deletion Blocker: Categories actively linked to recorded vouchers in expense_master cannot be deleted to prevent orphaning financial cost-center allocations.',
      'AUDIT_POLICY',
      1,
      'VALIDATED',
      'Chief Accountant'
    ],
    [
      'BR-EXC-004',
      'PG-EXC',
      'Profit & Loss Account Head Anchor: Serves as the primary operational cost-center classification, directly mapping operational overheads (Rent, Utilities, Wages, Repairs, Tea/Snacks) to P&L account heads in double-entry accounting.',
      'ACCOUNTING_CONTROL',
      1,
      'VALIDATED',
      'Chief Accountant'
    ],
    [
      'BR-EXC-005',
      'PG-EXC',
      'Mandatory Non-Empty Category Identity: Every category requires a non-empty name (category_name.trim()). Blank or whitespace-only submissions are rejected (HTTP 400).',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'Operations Lead'
    ],
    [
      'BR-EXC-006',
      'PG-EXC',
      'Unpaginated Fast In-Line Dropdown Retrieval: Provides a dedicated unpaginated endpoint (all=true) sorted alphabetically (ORDER BY category_name ASC) for instant dropdown caching inside the Expense Voucher Entry screen (/expense).',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'UX Lead'
    ],
    [
      'BR-EXC-007',
      'PG-EXC',
      'Temporal Superseding Versioning on Category Edit: Modifying an expense category creates a historical audit record via markSuperseded: existing rows are archived with update timestamps while a new current row is created with the same uid.',
      'AUDIT_POLICY',
      1,
      'VALIDATED',
      'Audit Team'
    ],
    [
      'BR-EXC-008',
      'PG-EXC',
      'Debounced Real-Time Substring Search & Sort: Operators can search categories in real-time via debounced partial sub-string matching across category names with responsive table pagination.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'UX Lead'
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

  const [count] = await brainPool.execute('SELECT COUNT(*) as total FROM business_rules WHERE page_code = ?', ['PG-EXC']);
  console.log(`✅ Successfully populated. Total business rules for PG-EXC: ${count[0].total}`);
  process.exit(0);
}

populateExcRules().catch(err => {
  console.error('Error populating PG-EXC rules:', err);
  process.exit(1);
});
