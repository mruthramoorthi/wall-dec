const brainPool = require('../config/brainDb.cjs');

async function populateDsgRules() {
  console.log('--- Populating business rules for Design Name Master (PG-DSG) ---');

  const rules = [
    [
      'BR-DSG-001',
      'PG-DSG',
      'Hierarchical Design Name Uniqueness per Product: Design names (design_name) must be unique within the same parent product category (product_name_uid). Attempting to register an identical name under the same product is rejected (HTTP 400).',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'Product Manager'
    ],
    [
      'BR-DSG-002',
      'PG-DSG',
      'Active Inventory Reference & Deletion Blocker: Design patterns linked to warehouse inventory (stock_master) or supplier inward consignments (stock_inward) cannot be deleted to preserve catalog genealogy.',
      'AUDIT_POLICY',
      1,
      'VALIDATED',
      'Database Admin'
    ],
    [
      'BR-DSG-003',
      'PG-DSG',
      'Mandatory Parent Product Association: Every design pattern mandates a valid parent product foreign key (product_name_uid). Standalone designs without product categorization are rejected (HTTP 400).',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'Compliance Lead'
    ],
    [
      'BR-DSG-004',
      'PG-DSG',
      'Status Toggle & Inward Selection Gate: Inactive design records (is_active = 0) are automatically excluded from stock inward item selectors and counter creation dropdowns while remaining intact for historical ledger reports.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'Operations Lead'
    ],
    [
      'BR-DSG-005',
      'PG-DSG',
      'Color Tone & Aesthetic Texture Attribute Tracking: Tracks optional surface finishes and tonal classifications (color_tone, description) enabling filtered discovery across customer web storefronts and store catalogs.',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'Catalog Manager'
    ],
    [
      'BR-DSG-006',
      'PG-DSG',
      'Unique Alphanumeric Design Code Tagging: Supports specialized design codes (design_code) allowing unique alphanumeric tagging for factory barcodes and supplier catalog cross-referencing.',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'Inventory Head'
    ],
    [
      'BR-DSG-007',
      'PG-DSG',
      'Temporal Superseding Versioning on Design Edit: Editing design pattern metadata creates a historical audit snapshot via markSuperseded: existing rows are archived with update timestamps while a new current row is created with the same uid.',
      'AUDIT_POLICY',
      1,
      'VALIDATED',
      'Audit Team'
    ],
    [
      'BR-DSG-008',
      'PG-DSG',
      'Cascading Product Filter & Multi-Attribute Search: The catalog management grid supports real-time parent-product dropdown cascading combined with debounced text search across design name, code, color tone, and description.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'UX Lead'
    ],
    [
      'BR-DSG-009',
      'PG-DSG',
      'Primary Design Code Pattern Uniqueness: The Design Code (design_code, e.g. 1042 or WS-1042) is the primary customer-facing pattern identifier used on sample albums, roll tags, and in billing search. It must be unique within its parent product line, preventing duplicate pattern tags.',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'Catalog Manager'
    ],
    [
      'BR-DSG-010',
      'PG-DSG',
      'In-Line Stock Inward Design Provisioning: When a shipment arrives with an uncataloged design, warehouse receivers can launch Design Master in-line (?from=stock-inward), link the parent product, save, and automatically broadcast the new design to Stock Inward dropdowns via BroadcastChannel("erp_master_updates") without page reload.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'Operations Lead'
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

  const [count] = await brainPool.execute('SELECT COUNT(*) as total FROM business_rules WHERE page_code = ?', ['PG-DSG']);
  console.log(`✅ Successfully populated. Total business rules for PG-DSG: ${count[0].total}`);
  process.exit(0);
}

populateDsgRules().catch(err => {
  console.error('Error populating PG-DSG rules:', err);
  process.exit(1);
});
