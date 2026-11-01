const brainPool = require('../config/brainDb.cjs');

async function populateRatRules() {
  console.log('--- Populating business rules and flows for Rate Master (PG-RAT) ---');

  const rules = [
    [
      'BR-RAT-001',
      'PG-RAT',
      'Base Retail Selling Price per Piece: Default retail selling price (selling_price_per_piece) is maintained on the inward catalog variant; wholesale customer tiering and trade discounts are handled at the counter during customer billing.',
      'BUSINESS_LOGIC',
      2,
      'VALIDATED',
      'Human Authority (Shop Owner)'
    ],
    [
      'BR-RAT-002',
      'PG-RAT',
      'Strict Non-Negative Rate Validation: Selling price per piece cannot be negative (selling_price_per_piece >= 0.00). Negative rates are rejected with HTTP 400 Bad Request.',
      'SYSTEM_ENFORCED',
      2,
      'VALIDATED',
      'Human Authority (Shop Owner)'
    ],
    [
      'BR-RAT-003',
      'PG-RAT',
      'Immutable Weighted Purchase Rate Formula: Purchase rate per piece is strictly non-editable and dynamically derived from the inward consignment batch using the formula: purchase_rate_per_piece = ROUND(si.avg_total_rate / si.pieces, 2).',
      'ACCOUNTING_CONTROL',
      2,
      'VALIDATED',
      'Human Authority (Shop Owner)'
    ],
    [
      'BR-RAT-004',
      'PG-RAT',
      'Gross Margin Visual Indicator: System computes and displays the calculated margin percentage and markup spread (((selling_price - purchase_rate) / purchase_rate) * 100) with visual indicators to guide operators against unintentional losses.',
      'OPERATIONAL_CONTROL',
      2,
      'VALIDATED',
      'Human Authority (Shop Owner)'
    ],
    [
      'BR-RAT-005',
      'PG-RAT',
      'Unpriced Priority Sorting Queue: Inward batches lacking a selling price (is_unpriced = 1) are automatically prioritized at the top of the queue (ORDER BY is_unpriced DESC, si.entry_datetime DESC) so unpriced stock is immediately resolved before sales floor display.',
      'OPERATIONAL_CONTROL',
      2,
      'VALIDATED',
      'Human Authority (Shop Owner)'
    ],
    [
      'BR-RAT-006',
      'PG-RAT',
      'Atomic Stock Catalog Synchronization: Updating selling_price_per_piece in Rate Master atomically synchronizes stock_master.selling_price_per_piece, immediately reflecting on billing checkout terminals and catalog lookups.',
      'BUSINESS_LOGIC',
      2,
      'VALIDATED',
      'Human Authority (Shop Owner)'
    ],
    [
      'BR-RAT-007',
      'PG-RAT',
      'Dual-Entry Surface (Table & Photo Swipe Modal): Operators can update selling prices directly within the table cells or via full-screen photo swipe modal with keyboard navigation (ArrowLeft, ArrowRight, Enter to auto-advance).',
      'OPERATIONAL_CONTROL',
      2,
      'VALIDATED',
      'Human Authority (Shop Owner)'
    ],
    [
      'BR-RAT-008',
      'PG-RAT',
      'Price Revision Audit Logging: Every rate change records update timestamp (update_datetime = NOW()) and originates from authorized page scope (page_id = 11) to preserve pricing accountability.',
      'AUDIT_POLICY',
      2,
      'VALIDATED',
      'Human Authority (Shop Owner)'
    ],
    [
      'BR-RAT-009',
      'PG-RAT',
      'Null Clearing Support: Setting the sell price to empty string or null resets the selling rate (selling_price_per_piece = NULL), re-flagging the item as is_unpriced = 1 for repricing.',
      'BUSINESS_LOGIC',
      2,
      'VALIDATED',
      'Human Authority (Shop Owner)'
    ],
    [
      'BR-RAT-010',
      'PG-RAT',
      'Search by Design Number and Supplier: Fast multi-column filtering by design number or supplier dealer name (sm.design_number LIKE ? OR d.dealer_name LIKE ?) with responsive server pagination.',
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

  // Workflows for Rate Master
  const flows = [
    [
      'FLW-RAT-01',
      'Set Variant Selling Price',
      'PG-RAT',
      'Operator updates unit selling rate',
      'Validates selling price >= 0, updates stock_inward.selling_price_per_piece, synchronizes stock_master, and logs update timestamp.',
      'Sets authoritative retail unit selling price for product design variant.',
      'APPROVED',
      'Human Authority (Shop Owner)',
      'LIVE'
    ],
    [
      'FLW-RAT-02',
      'Unpriced Queue Resolution',
      'PG-RAT',
      'Operator opens Rate Master page',
      'Sorts unpriced inwards (is_unpriced = 1) at the top of the queue; operator reviews purchase cost, enters retail price, and auto-advances to next unpriced item.',
      'Ensures zero unpriced stock reaches billing counters.',
      'APPROVED',
      'Human Authority (Shop Owner)',
      'LIVE'
    ],
    [
      'FLW-RAT-03',
      'Visual Photo Swipe Pricing Review',
      'PG-RAT',
      'Operator opens full-screen photo modal',
      'Inspects high-resolution design photography, reviews purchase rate, enters selling price, and uses keyboard shortcuts (Enter/Arrow keys) to price sequentially.',
      'Visual pricing workflow matching physical sticker designs with market rates.',
      'APPROVED',
      'Human Authority (Shop Owner)',
      'LIVE'
    ],
    [
      'FLW-RAT-04',
      'POS Counter Rate Synchronization',
      'PG-RAT',
      'Counter staff selects design in Billing module',
      'Billing terminal queries stock_master.selling_price_per_piece and pre-populates unit sale price per piece automatically.',
      'Seamless pricing handoff from inventory rate governance to POS checkout.',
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
         purpose = 'Manages unit purchase costs, retail selling rates, and profit margin governance across product, design, and size variants with unpriced escalation queue.',
         ai_purpose = 'Pricing engine maintaining retail selling rates, weighted cost derivations, unpriced priority queues, and catalog price synchronization to billing counters.'
     WHERE page_code = 'PG-RAT'`
  );

  const [count] = await brainPool.execute('SELECT COUNT(*) as total FROM business_rules WHERE page_code = ?', ['PG-RAT']);
  const [fCount] = await brainPool.execute('SELECT COUNT(*) as total FROM flows WHERE page_code = ?', ['PG-RAT']);
  console.log(`✅ Successfully calibrated PG-RAT in software_ai_brain. Rules: ${count[0].total}, Flows: ${fCount[0].total}`);
  process.exit(0);
}

populateRatRules().catch(err => {
  console.error('Error populating PG-RAT rules:', err);
  process.exit(1);
});
