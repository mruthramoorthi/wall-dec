const brainPool = require('../config/brainDb.cjs');

async function populateRatRules() {
  console.log('--- Populating business rules for Rate Master (PG-RAT) ---');

  const rules = [
    [
      'BR-RAT-001',
      'PG-RAT',
      'Gross Margin Floor & Cost Protection: The designated selling price per piece (selling_price_per_piece) should be strictly monitored against the weighted purchase cost (purchase_rate_per_piece) to protect the business against negative gross margins.',
      'ACCOUNTING_CONTROL',
      1,
      'VALIDATED',
      'Finance Head'
    ],
    [
      'BR-RAT-002',
      'PG-RAT',
      'Maximum Retail Price Ceiling Compliance: Selling rates cannot exceed printed statutory Maximum Retail Price (MRP) per the Legal Metrology Act and consumer protection regulations.',
      'LEGAL_REGULATORY',
      1,
      'VALIDATED',
      'Compliance Lead'
    ],
    [
      'BR-RAT-003',
      'PG-RAT',
      'Product, Design, and Size Pricing Triad: Base catalog pricing is uniquely anchored to the three-way intersection of product_name_uid, design_name_uid, and size_uid.',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'Catalog Manager'
    ],
    [
      'BR-RAT-004',
      'PG-RAT',
      'Immutable Weighted Purchase Rate Formula: Purchase rate per piece is strictly non-editable and dynamically derived from the inward consignment batch using the formula: purchase_rate_per_piece = ROUND(si.avg_total_rate / si.pieces, 2).',
      'ACCOUNTING_CONTROL',
      1,
      'VALIDATED',
      'Finance Head'
    ],
    [
      'BR-RAT-005',
      'PG-RAT',
      'Unpriced Priority Sorting Queue: Inward batches lacking a selling price (is_unpriced = 1) are automatically escalated to the top of the pricing review queue (ORDER BY is_unpriced DESC, si.entry_datetime DESC) to prevent unpriced merchandise on the sales floor.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'Store Lead'
    ],
    [
      'BR-RAT-006',
      'PG-RAT',
      'Master Stock Catalog Synchronization: Setting or modifying the selling price on an inward batch atomically propagates the new unit rate to stock_master.selling_price_per_piece, instantly updating POS billing counters and online product displays.',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'Inventory Head'
    ],
    [
      'BR-RAT-007',
      'PG-RAT',
      'Price Revision Audit Logging: Every rate update records the exact modification timestamp (update_datetime = NOW()) and originates from authorized page scope (page_id = 11) to preserve price change accountability.',
      'AUDIT_POLICY',
      1,
      'VALIDATED',
      'Audit Team'
    ],
    [
      'BR-RAT-008',
      'PG-RAT',
      'Visual Photo Swipe Modal & Keyboard Hotkey Pricing: Counter operators can review high-resolution design photography and update selling rates using in-line fast tabular edits or full-screen photo swipe navigation with keyboard shortcuts (ArrowLeft, ArrowRight, Enter).',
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

  const [count] = await brainPool.execute('SELECT COUNT(*) as total FROM business_rules WHERE page_code = ?', ['PG-RAT']);
  console.log(`✅ Successfully populated. Total business rules for PG-RAT: ${count[0].total}`);
  process.exit(0);
}

populateRatRules().catch(err => {
  console.error('Error populating PG-RAT rules:', err);
  process.exit(1);
});
