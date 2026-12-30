const brainPool = require('../config/brainDb.cjs');

async function populateCusRules() {
  console.log('--- Populating business rules and flows for Customer Master (PG-CUS) ---');

  const rules = [
    [
      'BR-CUS-001',
      'PG-CUS',
      '10-Digit Mobile Identity & Uniqueness: Customer mobile numbers must be exactly 10 digits (/^\\d{10}$/). Submitting an existing mobile number returns the existing customer profile to prevent duplicate customer records at sales counters.',
      'SYSTEM_ENFORCED',
      2,
      'VALIDATED',
      'Human Authority (Shop Owner)'
    ],
    [
      'BR-CUS-002',
      'PG-CUS',
      'Active Transaction & Credit Deletion Blocker: Customer records actively linked to historical retail bills (bill_master), pre-booking advances (customer_advance), credit balance receipts (credit_receipts), or store orders (orders_master) CANNOT be deleted (HTTP 400 Bad Request) to protect revenue journals, GST invoices, and accounts receivable ledgers.',
      'AUDIT_POLICY',
      2,
      'VALIDATED',
      'Human Authority (Shop Owner)'
    ],
    [
      'BR-CUS-003',
      'PG-CUS',
      'Statutory Invoice Identity & Mandatory Parameters: Valid customer name, 10-digit mobile number, state, city, and area are strictly mandatory on customer registration to establish customer identity and ensure GST invoice compliance.',
      'LEGAL_REGULATORY',
      2,
      'VALIDATED',
      'Human Authority (Shop Owner)'
    ],
    [
      'BR-CUS-004',
      'PG-CUS',
      'Geographic Location Hierarchy Integrity: Customer registration enforces a strict structured geographical hierarchy: State, City, and Area are mandatory. Dependent dropdowns restrict cities and areas to the chosen state jurisdiction.',
      'BUSINESS_LOGIC',
      2,
      'VALIDATED',
      'Human Authority (Shop Owner)'
    ],
    [
      'BR-CUS-005',
      'PG-CUS',
      '6-Digit Pincode Auto-Lookup & Location Fill: Entering a valid 6-digit postal pincode automatically queries the internal postal repository (lookupPincode) to auto-populate the corresponding State, City, and Area, while permitting manual override.',
      'OPERATIONAL_CONTROL',
      2,
      'VALIDATED',
      'Human Authority (Shop Owner)'
    ],
    [
      'BR-CUS-006',
      'PG-CUS',
      'GST Tax Jurisdiction Anchor: The customer registered state provides the authoritative statutory tax anchor for POS billing: if customer state matches company state, intra-state CGST + SGST applies; otherwise inter-state IGST applies.',
      'ACCOUNTING_CONTROL',
      2,
      'VALIDATED',
      'Human Authority (Shop Owner)'
    ],
    [
      'BR-CUS-007',
      'PG-CUS',
      'Temporal Superseding Versioning on Update: Updating a customer profile retains complete historical auditability via markSuperseded: existing rows are archived with update timestamps while a new current record is inserted under the same uid.',
      'AUDIT_POLICY',
      2,
      'VALIDATED',
      'Human Authority (Shop Owner)'
    ],
    [
      'BR-CUS-008',
      'PG-CUS',
      'Multi-Customer Mobile Collision Guard on Edit: Modifying a customer\'s mobile number strictly verifies that the new 10-digit number is not already registered to another active customer (HTTP 409 Conflict).',
      'SYSTEM_ENFORCED',
      2,
      'VALIDATED',
      'Human Authority (Shop Owner)'
    ],
    [
      'BR-CUS-009',
      'PG-CUS',
      'Unreferenced Customer Soft Deletion: Only customers with zero sales bills, zero advances, zero credit receipts, and zero store orders may be deleted via soft deletion (delete_datetime = NOW()), safely archiving unreferenced data.',
      'AUDIT_POLICY',
      2,
      'VALIDATED',
      'Human Authority (Shop Owner)'
    ],
    [
      'BR-CUS-010',
      'PG-CUS',
      'Debounced Multi-Field Search: Counter operators can locate customer records via a debounced multi-field search scanning partial substrings across customer name, mobile number, email, area, city, and pincode.',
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

  // Workflows for Customer Master
  const flows = [
    [
      'FLW-CUS-01',
      'Register Customer Profile',
      'PG-CUS',
      'User submits customer form or registers at POS',
      'Validates 10-digit mobile, name, state, city, and area. If mobile already exists, returns existing customer profile to prevent duplication; otherwise inserts new record.',
      'Registers verified purchaser profile with contact details and delivery jurisdiction.',
      'APPROVED',
      'Human Authority (Shop Owner)',
      'LIVE'
    ],
    [
      'FLW-CUS-02',
      'Update Customer Profile',
      'PG-CUS',
      'User edits existing customer details',
      'Updates contact, address, or location while verifying mobile collision against other active profiles and preserving audit history via markSuperseded.',
      'Maintains accurate customer contact details and delivery addresses with complete audit logs.',
      'APPROVED',
      'Human Authority (Shop Owner)',
      'LIVE'
    ],
    [
      'FLW-CUS-03',
      'Safe Deletion Guard & Blocker',
      'PG-CUS',
      'User clicks Delete button on customer row',
      'Checks if customer is linked to sales bills, customer advances, credit receipts, or store orders. If referenced, returns HTTP 400 blocker error; if unreferenced, executes soft deletion.',
      'Safeguards billing invoices and accounts receivable aging ledgers against orphan records.',
      'APPROVED',
      'Human Authority (Shop Owner)',
      'LIVE'
    ],
    [
      'FLW-CUS-04',
      'Pincode Auto-Lookup & Location Fill',
      'PG-CUS',
      'User types 6-digit postal pincode',
      'Queries internal postal repository to auto-populate State, City, and Area, reducing manual data entry friction at counter checkout.',
      'Automated geographical location resolution from postal code.',
      'APPROVED',
      'Human Authority (Shop Owner)',
      'LIVE'
    ],
    [
      'FLW-CUS-05',
      'POS Counter Customer Detection & Tax Nexus',
      'PG-CUS',
      'Billing counter enters customer mobile number',
      'Auto-detects registered customer profile and establishes statutory state nexus for intra-state (CGST+SGST) vs inter-state (IGST) tax calculation.',
      'Seamless customer integration between CRM and point-of-sale billing engine.',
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
         purpose = 'Central CRM directory of retail and contractor clients, recording unique mobile identifiers, delivery addresses, and city locations with deletion guards.',
         ai_purpose = 'Client master catalog maintaining purchaser profiles, contact points, location hierarchies, tax state anchors, and transaction deletion protections.'
     WHERE page_code = 'PG-CUS'`
  );

  const [count] = await brainPool.execute('SELECT COUNT(*) as total FROM business_rules WHERE page_code = ?', ['PG-CUS']);
  const [fCount] = await brainPool.execute('SELECT COUNT(*) as total FROM flows WHERE page_code = ?', ['PG-CUS']);
  console.log(`✅ Successfully calibrated PG-CUS in software_ai_brain. Rules: ${count[0].total}, Flows: ${fCount[0].total}`);
  process.exit(0);
}

populateCusRules().catch(err => {
  console.error('Error populating PG-CUS rules:', err);
  process.exit(1);
});
