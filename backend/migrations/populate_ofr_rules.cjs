const brainPool = require('../config/brainDb.cjs');

async function populateOfrRules() {
  console.log('--- Populating business rules for Offers & Promotions Master (PG-OFR) ---');

  const rules = [
    [
      'BR-OFR-001',
      'PG-OFR',
      'Chronological Date Window Integrity: Promotion end_date must be greater than or equal to start_date (end_date >= start_date). Both start and end dates are strictly mandatory for all promotional campaigns.',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'Marketing Lead'
    ],
    [
      'BR-OFR-002',
      'PG-OFR',
      'Discount Bound & Ceiling Governance: For percentage discounts, discount_value must be bounded between 0.01% and 100.00%. Flat currency discounts must be strictly positive (> 0) and cannot exceed item base value.',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'Finance Manager'
    ],
    [
      'BR-OFR-003',
      'PG-OFR',
      'Minimum Order Volume Threshold: Promotional eligibility enforces a minimum quantity threshold (min_qty >= 1 sheet/unit) before the discount calculation activates in the cart or POS billing engine.',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'Sales Head'
    ],
    [
      'BR-OFR-004',
      'PG-OFR',
      'Dynamic Temporal Validity Gate: Active promotional pricing in public catalog and billing POS is strictly restricted to current valid dates: CURDATE() >= start_date AND CURDATE() <= end_date where is_active = 1. Expired or future campaigns are automatically excluded.',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'System Architect'
    ],
    [
      'BR-OFR-005',
      'PG-OFR',
      'Target Scope Hierarchical Filtering: Offers apply either store-wide (all) or targeted exclusively to selected Product Names (product), Design Names (design), or Sizes (size), stored as a serialized JSON array in target_uids.',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'Product Manager'
    ],
    [
      'BR-OFR-006',
      'PG-OFR',
      'Quantity Tier Stepped Discount Matrix: For qty_based discounts, progressive bulk tiers are governed by tier_rules JSON ([{ min_qty, discount_pct }]), incentivizing volume purchases with escalating discount brackets.',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'Pricing Strategist'
    ],
    [
      'BR-OFR-007',
      'PG-OFR',
      'Catalog Showcase & Multimodal Media Governance: Promotional banners can be featured on customer-facing e-commerce storefronts (show_in_catalog = 1) with defined positioning (both, left, right, none), media types (dynamic_slideshow, video, gif, image), and custom branding accents.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'Creative Director'
    ],
    [
      'BR-OFR-008',
      'PG-OFR',
      'Audit-Preserving Soft Deletion & Status Toggling: Offers cannot be hard-deleted if referenced in historical sales invoices; deletion applies soft-delete (delete_datetime = NOW()) with instant deactivation (is_active = 0), preserving transactional audit integrity.',
      'AUDIT_POLICY',
      1,
      'VALIDATED',
      'Compliance Officer'
    ]
  ];

  for (const r of rules) {
    const [rule_id, page_code, rule_description, evidence_type, version, status, validated_by] = r;
    await brainPool.query(
      `INSERT INTO business_rules (rule_id, page_code, rule_description, evidence_type, version, status, validated_by, effective_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, CURDATE())
       ON DUPLICATE KEY UPDATE
         rule_description = VALUES(rule_description),
         evidence_type = VALUES(evidence_type),
         version = VALUES(version),
         status = VALUES(status),
         validated_by = VALUES(validated_by),
         effective_date = VALUES(effective_date)`,
      [rule_id, page_code, rule_description, evidence_type, version, status, validated_by]
    );
    console.log(`Saved rule ${rule_id}`);
  }

  const [res] = await brainPool.query(
    'SELECT COUNT(*) as cnt FROM business_rules WHERE page_code = "PG-OFR"'
  );
  console.log(`Total rules for PG-OFR in DB: ${res[0].cnt}`);
  process.exit(0);
}

populateOfrRules().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});
