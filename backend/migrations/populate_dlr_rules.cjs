const brainPool = require('../config/brainDb.cjs');

async function populateDlrRules() {
  console.log('--- Populating business rules for Dealer Master (PG-DLR) ---');

  const rules = [
    [
      'BR-DLR-001',
      'PG-DLR',
      'Dealer Code Structural Length & Uniqueness: Dealer code must be strictly 5 alphanumeric characters (/^[A-Za-z0-9]{5}$/) and globally unique across all active dealer profiles (HTTP 409 on conflict).',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'Compliance Lead'
    ],
    [
      'BR-DLR-002',
      'PG-DLR',
      'Dealer Name Alphabetical Integrity & Uniqueness: Dealer name must strictly consist of alphabetic characters without spaces (/^[A-Za-z]+$/) and must be globally unique across active suppliers.',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'Compliance Lead'
    ],
    [
      'BR-DLR-003',
      'PG-DLR',
      'Inward Batch & Accounts Payable Deletion Blocker: Dealers linked to existing commercial stock inward consignments (stock_inward) or accounts payable disbursement vouchers (dealer_payments) cannot be deleted to safeguard inventory cost histories and accounting balance sheets.',
      'AUDIT_POLICY',
      1,
      'VALIDATED',
      'Database Admin'
    ],
    [
      'BR-DLR-004',
      'PG-DLR',
      '10-Digit Mobile Identity & Multi-Supplier Collision Check: Dealer mobile number must be exactly 10 digits (/^\\d{10}$/) and unique across all active dealer profiles. Duplicating an existing supplier mobile is blocked (HTTP 409).',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'Operations Lead'
    ],
    [
      'BR-DLR-005',
      'PG-DLR',
      'Statutory GSTIN Validation & Enterprise Uniqueness: When provided, the dealer GSTIN must conform to standard statutory 15-character Indian format (/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/) and must be unique among active dealers.',
      'LEGAL_REGULATORY',
      1,
      'VALIDATED',
      'Tax Consultant'
    ],
    [
      'BR-DLR-006',
      'PG-DLR',
      'Mandatory Geographic Nexus (City & State): Every supplier dealer requires an explicit registered City and State (city, state) to establish tax origin and regional supplier groupings for freight and procurement.',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'Procurement Head'
    ],
    [
      'BR-DLR-007',
      'PG-DLR',
      'Temporal Superseding Versioning on Supplier Modification: Modifying a dealer profile retains complete historical auditability via markSuperseded: existing rows are archived with update timestamps while a new current row is created with the same uid.',
      'AUDIT_POLICY',
      1,
      'VALIDATED',
      'Audit Team'
    ],
    [
      'BR-DLR-008',
      'PG-DLR',
      'Multi-Column Debounced Search & Sorting: The supplier catalog supports real-time debounced multi-attribute search across name, code, mobile, GSTIN, city, and state, with bidirectional column sorting.',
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

  const [count] = await brainPool.execute('SELECT COUNT(*) as total FROM business_rules WHERE page_code = ?', ['PG-DLR']);
  console.log(`✅ Successfully populated. Total business rules for PG-DLR: ${count[0].total}`);
  process.exit(0);
}

populateDlrRules().catch(err => {
  console.error('Error populating PG-DLR rules:', err);
  process.exit(1);
});
