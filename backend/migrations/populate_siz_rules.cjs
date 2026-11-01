const brainPool = require('../config/brainDb.cjs');

async function populateSizRules() {
  console.log('--- Populating business rules for Size Master (PG-SIZ) ---');

  const rules = [
    [
      'BR-SIZ-001',
      'PG-SIZ',
      'Historical Bill & Inward Soft-Delete Preservation: A physical size dimension variant must never be hard-deleted from the database (delete_datetime = NOW()). Soft-delete preserves historical sales line items and inward purchase records.',
      'AUDIT_POLICY',
      1,
      'VALIDATED',
      'Database Admin'
    ],
    [
      'BR-SIZ-002',
      'PG-SIZ',
      'Composite Dimensional Combination Uniqueness: The composite tuple of Width, Height, and Thickness (width_ft, height_ft, thickness_mm) must be unique across all active size records to prevent duplicate physical sheet variants.',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'Operations Lead'
    ],
    [
      'BR-SIZ-003',
      'PG-SIZ',
      'Active Inventory & Stock Inward Deletion Blocker: Size records actively linked to warehouse inventory (stock_master) or inward consignments (stock_inward) cannot be deleted to maintain dimensional consistency.',
      'AUDIT_POLICY',
      1,
      'VALIDATED',
      'Inventory Head'
    ],
    [
      'BR-SIZ-004',
      'PG-SIZ',
      'Strict Positive Measurement Values: All three physical dimensions (width_ft, height_ft, thickness_mm) must be positive numbers strictly greater than zero (> 0.00). Non-numeric or zero values are rejected (HTTP 400).',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'Compliance Lead'
    ],
    [
      'BR-SIZ-005',
      'PG-SIZ',
      'Inward Consignment Quick-Return & Window Broadcast: When accessed via the Stock Inward entry modal (?from=stock-inward), saving a new size broadcasts the update across windows via BroadcastChannel(\'erp_master_updates\') and returns directly to inward entry without page reload.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'UX Lead'
    ],
    [
      'BR-SIZ-006',
      'PG-SIZ',
      'Temporal Superseding Versioning on Dimension Edit: Editing dimension measurements creates a historical audit snapshot via markSuperseded: the previous dimension values are archived with update timestamps while a new current row is created with the same uid.',
      'AUDIT_POLICY',
      1,
      'VALIDATED',
      'Audit Team'
    ],
    [
      'BR-SIZ-007',
      'PG-SIZ',
      'Calculated Surface Footprint & Dimensional Categorization: Serves as the authoritative dimensional anchor for square footage surface calculations and physical bundle volume tracking across stock checking and POS invoicing.',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'Inventory Head'
    ],
    [
      'BR-SIZ-008',
      'PG-SIZ',
      'Numeric Casting Debounced Search & Directional Sort: Supports real-time debounced search by casting floating-point dimensions (CAST(width_ft AS CHAR), CAST(height_ft AS CHAR), CAST(thickness_mm AS CHAR)) with multi-column sorting.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'UX Lead'
    ],
    [
      'BR-SIZ-009',
      'PG-SIZ',
      'Standard Foot Decimal Representation for Stickers: Wall stickers and decorative items measured in inches or metric units must be converted and recorded as standard decimal feet (e.g. 24 in = 2.00 ft, 18 in = 1.50 ft, 6 in = 0.50 ft) to ensure consistent catalog dimensions.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'Store Lead'
    ],
    [
      'BR-SIZ-010',
      'PG-SIZ',
      'Mandatory Gauge & Thickness Attribute: Every wall sticker, decorative sheet, and roll strictly mandates an explicit physical thickness in millimeters (thickness_mm > 0.00, e.g. 0.20 mm for vinyl, 1.00 mm for acrylics, 2.00 - 5.00 mm for 3D foam), differentiating thin stickers from heavy panels.',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'Inventory Head'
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

  const [count] = await brainPool.execute('SELECT COUNT(*) as total FROM business_rules WHERE page_code = ?', ['PG-SIZ']);
  console.log(`✅ Successfully populated. Total business rules for PG-SIZ: ${count[0].total}`);
  process.exit(0);
}

populateSizRules().catch(err => {
  console.error('Error populating PG-SIZ rules:', err);
  process.exit(1);
});
