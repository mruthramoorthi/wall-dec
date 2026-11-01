const brainPool = require('../config/brainDb.cjs');

async function populatePrdRules() {
  console.log('--- Populating business rules for Product Name Master (PG-PRD) ---');

  const rules = [
    [
      'BR-PRD-001',
      'PG-PRD',
      'Global Product Name Uniqueness: Product names (product_name) must be globally unique across all active catalog products. Attempting to create an existing product name is rejected (HTTP 400).',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'Catalog Manager'
    ],
    [
      'BR-PRD-002',
      'PG-PRD',
      'Downstream Taxonomy & Inventory Deletion Blocker: A product category cannot be deleted if referenced by child design patterns (design_name_master), stock warehouse items (stock_master), or inward purchase batches (stock_inward).',
      'AUDIT_POLICY',
      1,
      'VALIDATED',
      'Database Admin'
    ],
    [
      'BR-PRD-003',
      'PG-PRD',
      'Statutory HSN Code Syntax & Tax Tariff Mapping: When provided, the Harmonized System of Nomenclature (hsn_code) must conform to the standard 4-to-8 digit Indian GST tax tariff code for accurate GST e-invoicing and statutory reporting.',
      'LEGAL_REGULATORY',
      1,
      'VALIDATED',
      'Tax Consultant'
    ],
    [
      'BR-PRD-004',
      'PG-PRD',
      'Active Catalog Availability & Dropdown Filtering: Inactive product lines (is_active = 0) are immediately hidden from stock inward selectors and design master creation dropdowns, while remaining preserved in historical ledgers.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'Operations Lead'
    ],
    [
      'BR-PRD-005',
      'PG-PRD',
      'Unique Alphanumeric Product Code Indexing: Supports an optional alphanumeric product code (product_code) providing a standard short identifier for warehouse storage and catalog grouping.',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'Inventory Head'
    ],
    [
      'BR-PRD-006',
      'PG-PRD',
      'Temporal Superseding Versioning on Product Edit: Modifying product line metadata executes via markSuperseded: existing rows are archived with update timestamps while a new current row is created with the same uid.',
      'AUDIT_POLICY',
      1,
      'VALIDATED',
      'Audit Team'
    ],
    [
      'BR-PRD-007',
      'PG-PRD',
      'Root Classification Anchor for Visual Wall-Dec Inventory: Serves as the top-level parent entity of the 3-tier catalog hierarchy: Product Name Master -> Design Name Master -> Stock Master (SKU with Size & Photo).',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'Product Architect'
    ],
    [
      'BR-PRD-008',
      'PG-PRD',
      'Multi-Attribute Debounced Catalog Search & Sorting: Operators can locate product categories in real-time through debounced sub-string searches across product name, product code, HSN code, and description with column sorting.',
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

  const [count] = await brainPool.execute('SELECT COUNT(*) as total FROM business_rules WHERE page_code = ?', ['PG-PRD']);
  console.log(`✅ Successfully populated. Total business rules for PG-PRD: ${count[0].total}`);
  process.exit(0);
}

populatePrdRules().catch(err => {
  console.error('Error populating PG-PRD rules:', err);
  process.exit(1);
});
