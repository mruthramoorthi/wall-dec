const brainPool = require('../config/brainDb.cjs');

async function populateCatRules() {
  console.log('--- Populating business rules for Public Product Catalog (PG-CAT) ---');

  const rules = [
    [
      'BR-CAT-001',
      'PG-CAT',
      'Real-Time Price & Physical Inventory Truth: Public catalog selling prices and availability mirror stock_master.selling_price_per_piece and live warehouse inventory (SUM(inward) - SUM(billed)). Catalog tiles automatically suppress unpriced items (selling_price <= 0).',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'Inventory Head'
    ],
    [
      'BR-CAT-002',
      'PG-CAT',
      'Dynamic Multi-Tier Promotional Discounting: Active campaigns (offers_master) evaluate against product scope (all, product, design, size), dynamically calculating percentage, flat, or quantity-tier volume discounts directly on the product card.',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'Marketing Lead'
    ],
    [
      'BR-CAT-003',
      'PG-CAT',
      'Search Demand Telemetry & Zero-Result Tracking: logSearchDemand logs all customer search terms (queryText, resultsCount, userUid) after a 1.5s debounce. Zero-result queries are flagged for procurement analysis of unmet market demand.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'Product Manager'
    ],
    [
      'BR-CAT-004',
      'PG-CAT',
      'Multi-Faceted Parametric Filtering & Sorting: Catalog provides real-time client-side faceted filtering across panel thickness (thickness_mm), price sliders (maxPrice), in-stock status (available_pcs > 0), active promotional deals, and customer review scores.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'Frontend Architect'
    ],
    [
      'BR-CAT-005',
      'PG-CAT',
      'Multi-Touch Gesture Pinch-Zoom & Lightbox Inspection: High-resolution wall decor inspection supports touch pinch-to-zoom and mousewheel zoom scaling (1.0x to 4.5x), pan positioning, and full-screen lightbox viewing.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'UX Lead'
    ],
    [
      'BR-CAT-006',
      'PG-CAT',
      'Verified Buyer Reviews & Community Ratings: Product feedback entries (product_feedback) calculate dynamic average star ratings and review tallies, allowing verified buyers to post installation feedback.',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'Customer Relations Lead'
    ],
    [
      'BR-CAT-007',
      'PG-CAT',
      'Cart Inventory Clamping & Duplicate Prevention: Adding items to cart clamps quantity to physical availability (available_pcs). Existing cart lines activate inline quantity steppers rather than inserting duplicate line items.',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'E-Commerce Lead'
    ],
    [
      'BR-CAT-008',
      'PG-CAT',
      'Multimodal Promotional Tower Banners & Product Reels: The storefront dynamically mounts left and right desktop tower banners and mobile strip reels, auto-cycling matching designs based on active promotional targeting rules.',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'Creative Director'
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
    'SELECT COUNT(*) as cnt FROM business_rules WHERE page_code = "PG-CAT"'
  );
  console.log(`Total rules for PG-CAT in DB: ${res[0].cnt}`);
  process.exit(0);
}

populateCatRules().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});
