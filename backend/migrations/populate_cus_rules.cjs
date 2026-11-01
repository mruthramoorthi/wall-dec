const brainPool = require('../config/brainDb.cjs');

async function populateCusRules() {
  console.log('--- Populating business rules for Customer Master (PG-CUS) ---');

  const rules = [
    [
      'BR-CUS-001',
      'PG-CUS',
      '10-Digit Mobile Identity & Uniqueness: Customer mobile numbers must be exactly 10 digits (/^\\d{10}$/) and unique across all registered customers. Submitting an existing mobile returns the existing customer record to prevent duplicate profiles.',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'Compliance Lead'
    ],
    [
      'BR-CUS-002',
      'PG-CUS',
      'Active Transaction & Credit Receivable Deletion Blocker: Customer records actively referenced in child transactions (sales bills, advance pre-bookings, online orders, or unsettled credit debts) cannot be deleted to maintain referential integrity.',
      'AUDIT_POLICY',
      1,
      'VALIDATED',
      'Database Admin'
    ],
    [
      'BR-CUS-003',
      'PG-CUS',
      'Statutory Invoice Identity & Tax Mandate: Valid customer identification (Name, Mobile, State) is strictly mandatory on all POS and home billing transactions, ensuring compliance with statutory GST and cash transaction thresholds.',
      'LEGAL_REGULATORY',
      1,
      'VALIDATED',
      'Tax Consultant'
    ],
    [
      'BR-CUS-004',
      'PG-CUS',
      'Geographic Location Hierarchy Integrity: Customer registration enforces a strict structured location hierarchy: State, City, and Area are mandatory. Dependent dropdowns restrict cities and areas to the chosen state jurisdiction.',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'Operations Lead'
    ],
    [
      'BR-CUS-005',
      'PG-CUS',
      '6-Digit Pincode Auto-Lookup & Location Fill: Entering a valid 6-digit postal pincode automatically queries the internal postal repository (lookupPincode) to auto-populate the corresponding State, City, and Area without manual typing.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'Store Lead'
    ],
    [
      'BR-CUS-006',
      'PG-CUS',
      'GST Tax Jurisdiction Anchor: The customer registered state provides the authoritative statutory tax anchor for POS billing: if customer state matches company state, intra-state CGST + SGST applies; otherwise inter-state IGST applies.',
      'ACCOUNTING_CONTROL',
      1,
      'VALIDATED',
      'Finance Head'
    ],
    [
      'BR-CUS-007',
      'PG-CUS',
      'Temporal Superseding Versioning on Update: Updating a customer profile retains complete historical auditability via markSuperseded: existing rows are archived with update timestamps while a new current record is inserted under the same uid.',
      'AUDIT_POLICY',
      1,
      'VALIDATED',
      'Audit Team'
    ],
    [
      'BR-CUS-008',
      'PG-CUS',
      'Multi-Attribute Debounced Quick Search: Counter operators can locate customer records via a debounced multi-field search scanning partial substrings across name, mobile number, email, area, city, and pincode.',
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

  const [count] = await brainPool.execute('SELECT COUNT(*) as total FROM business_rules WHERE page_code = ?', ['PG-CUS']);
  console.log(`✅ Successfully populated. Total business rules for PG-CUS: ${count[0].total}`);
  process.exit(0);
}

populateCusRules().catch(err => {
  console.error('Error populating PG-CUS rules:', err);
  process.exit(1);
});
