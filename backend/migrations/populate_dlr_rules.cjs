const brainPool = require('../config/brainDb.cjs');

async function populateDlrRules() {
  console.log('--- Populating business rules and flows for Dealer Master (PG-DLR) ---');

  const rules = [
    [
      'BR-DLR-001',
      'PG-DLR',
      'Dealer Code Structural Length & Uniqueness: Dealer code must be strictly 5 alphanumeric characters (/^[A-Za-z0-9]{5}$/) and globally unique across all active dealer profiles (HTTP 409 Conflict on conflict).',
      'SYSTEM_ENFORCED',
      2,
      'VALIDATED',
      'Human Authority (Shop Owner)'
    ],
    [
      'BR-DLR-002',
      'PG-DLR',
      'Dealer Name Format & Commercial Uniqueness: Dealer name supports multi-word supplier trade names including alphabetic characters, spaces, and punctuation (/^[A-Za-z0-9\\s&.,\'-]{2,100}$/) and must be unique among active dealers.',
      'SYSTEM_ENFORCED',
      2,
      'VALIDATED',
      'Human Authority (Shop Owner)'
    ],
    [
      'BR-DLR-003',
      'PG-DLR',
      '10-Digit Mobile Identity & Multi-Supplier Collision Check: Dealer mobile number must be exactly 10 digits (/^\\d{10}$/) and unique across all active dealer profiles. Duplicating an existing supplier mobile is blocked (HTTP 409).',
      'SYSTEM_ENFORCED',
      2,
      'VALIDATED',
      'Human Authority (Shop Owner)'
    ],
    [
      'BR-DLR-004',
      'PG-DLR',
      'Statutory GSTIN Format & State Nexus Matching: When provided, the dealer GSTIN must conform to 15-character statutory format (/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/) AND its first 2 digits must strictly match the selected State GST code (e.g., 33 for Tamil Nadu, 32 for Kerala, 29 for Karnataka). Must be unique across active dealers.',
      'LEGAL_REGULATORY',
      2,
      'VALIDATED',
      'Human Authority (Shop Owner)'
    ],
    [
      'BR-DLR-005',
      'PG-DLR',
      'Mandatory Geographic Nexus (City & State): Every supplier dealer requires an explicit registered City and State to establish tax origin and determine intra-state (CGST+SGST) vs inter-state (IGST) input tax credits.',
      'BUSINESS_LOGIC',
      2,
      'VALIDATED',
      'Human Authority (Shop Owner)'
    ],
    [
      'BR-DLR-006',
      'PG-DLR',
      'Mandatory Supplier Linkage for Stock Inward: Non-opening commercial stock inward consignments (stock_inward where is_opening = 0) strictly require an active dealer_uid. Opening stock (is_opening = 1) may omit supplier linkage.',
      'BUSINESS_LOGIC',
      2,
      'VALIDATED',
      'Human Authority (Shop Owner)'
    ],
    [
      'BR-DLR-007',
      'PG-DLR',
      'Inward Batch & Accounts Payable Deletion Blocker: Dealers linked to existing commercial stock inward consignments (stock_inward) or accounts payable disbursement vouchers (dealer_payments) CANNOT be deleted (HTTP 400 Bad Request) to protect purchase audit trails and vendor payment ledgers.',
      'AUDIT_POLICY',
      2,
      'VALIDATED',
      'Human Authority (Shop Owner)'
    ],
    [
      'BR-DLR-008',
      'PG-DLR',
      'Unreferenced Supplier Soft Deletion: Only dealers with zero inward consignments and zero payment vouchers may be deleted. Deletion executes soft deletion setting delete_datetime = NOW(), archiving the supplier without destructive data purge.',
      'AUDIT_POLICY',
      2,
      'VALIDATED',
      'Human Authority (Shop Owner)'
    ],
    [
      'BR-DLR-009',
      'PG-DLR',
      'Temporal Superseding Versioning on Supplier Modification: Modifying a dealer profile retains complete historical auditability via markSuperseded: existing rows are archived with update timestamps while a new current row is created with the same uid.',
      'AUDIT_POLICY',
      2,
      'VALIDATED',
      'Human Authority (Shop Owner)'
    ],
    [
      'BR-DLR-010',
      'PG-DLR',
      'Multi-Column Debounced Search & Sorting: The supplier catalog supports real-time debounced multi-attribute search across name, code, mobile, GSTIN, city, and state, with bidirectional column sorting and configurable pagination.',
      'OPERATIONAL_CONTROL',
      2,
      'VALIDATED',
      'Human Authority (Shop Owner)'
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

  // Update / Insert flows
  const flows = [
    [
      'FLW-DLR-01',
      'Register Supplier Profile',
      'PG-DLR',
      'User submits new dealer form',
      'Validates 5-character dealer code, multi-word dealer trade name, 10-digit mobile, city, state, and state-matched GSTIN before inserting into dealer_master.',
      'Registers verified supplier merchant with tax and contact credentials.',
      'APPROVED',
      'Human Authority (Shop Owner)',
      'LIVE'
    ],
    [
      'FLW-DLR-02',
      'Update Supplier Information',
      'PG-DLR',
      'User edits existing dealer',
      'Updates supplier name, contact details, city, state, or GSTIN while enforcing uniqueness conflicts (excluding current UID) and archiving history via markSuperseded.',
      'Maintains accurate supplier contact and taxation credentials with complete audit history.',
      'APPROVED',
      'Human Authority (Shop Owner)',
      'LIVE'
    ],
    [
      'FLW-DLR-03',
      'Safe Deletion Guard & Blocker',
      'PG-DLR',
      'User clicks delete button in Actions column',
      'Checks if dealer is referenced in stock_inward or dealer_payments. If referenced, displays strict blocker error (HTTP 400); if unreferenced, executes soft deletion setting delete_datetime = NOW().',
      'Protects historical procurement inward records and accounts payable ledgers against orphan data.',
      'APPROVED',
      'Human Authority (Shop Owner)',
      'LIVE'
    ],
    [
      'FLW-DLR-04',
      'Supplier Inward & AP Settlement Workflow',
      'PG-DLR',
      'Commercial stock receipt or supplier payment entry',
      'Links dealer to incoming inventory batches in stock_inward (is_opening = 0) and tracks outstanding credit balances settled via dealer_payments.',
      'End-to-end procurement and accounts payable ledger tracking across suppliers.',
      'APPROVED',
      'Human Authority (Shop Owner)',
      'LIVE'
    ]
  ];

  for (const f of flows) {
    const [existingFlow] = await brainPool.execute(
      'SELECT flow_id FROM flows WHERE flow_id = ?',
      [f[0]]
    );

    if (existingFlow.length > 0) {
      await brainPool.execute(
        `UPDATE flows
         SET flow_name = ?, page_code = ?, trigger_type = ?, description = ?, ai_description = ?, approval_status = ?, approved_by = ?, approved_at = NOW(), status = ?, updated_at = NOW()
         WHERE flow_id = ?`,
        [f[1], f[2], f[3], f[4], f[5], f[6], f[7], f[8], f[0]]
      );
      console.log(`Updated flow: ${f[0]}`);
    } else {
      await brainPool.execute(
        `INSERT INTO flows (flow_id, flow_name, page_code, trigger_type, description, ai_description, approval_status, approved_by, approved_at, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(), ?, NOW(), NOW())`,
        f
      );
      console.log(`Inserted flow: ${f[0]}`);
    }
  }

  // Update Page status
  await brainPool.execute(
    `UPDATE pages
     SET approval_status = 'APPROVED',
         approved_by = 'Human Authority (Shop Owner)',
         approved_at = NOW(),
         index_status = 'LOCKED',
         index_locked_at = NOW(),
         current_version = 2,
         purpose = 'Maintains verified raw material suppliers and panel distributors, tracking supplier codes, contact details, state-matched GSTIN, and municipal location with deletion guards.',
         ai_purpose = 'Vendor registry managing supplier procurement codes, trade identities, GST tax nexus, stock inward dependencies, and accounts payable balances.'
     WHERE page_code = 'PG-DLR'`
  );

  const [count] = await brainPool.execute('SELECT COUNT(*) as total FROM business_rules WHERE page_code = ?', ['PG-DLR']);
  const [fCount] = await brainPool.execute('SELECT COUNT(*) as total FROM flows WHERE page_code = ?', ['PG-DLR']);
  console.log(`✅ Successfully calibrated PG-DLR in software_ai_brain. Rules: ${count[0].total}, Flows: ${fCount[0].total}`);
  process.exit(0);
}

populateDlrRules().catch(err => {
  console.error('Error populating PG-DLR rules:', err);
  process.exit(1);
});
