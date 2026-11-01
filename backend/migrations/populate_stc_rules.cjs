const brainPool = require('../config/brainDb.cjs');

async function populateStcRules() {
  console.log('--- Populating business rules for Stock Checking (PG-STC) ---');

  const rules = [
    [
      'BR-STC-001',
      'PG-STC',
      'Mandatory Justification for Stock Variance: Any physical count discrepancy (variance != 0) identified during stock audit requires documented supervisor notes explaining breakage, transit loss, or shrinkage before adjustments are posted.',
      'AUDIT_POLICY',
      1,
      'VALIDATED',
      'Supervisor'
    ],
    [
      'BR-STC-002',
      'PG-STC',
      'Multi-Stream Net Available Stock Formula: Available on-hand inventory is strictly computed across concurrent demand streams using the exact formula: available_pcs = total_inward_pcs - total_billed_pcs - pending_orders_pcs - shipped_orders_pcs.',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'Inventory Head'
    ],
    [
      'BR-STC-003',
      'PG-STC',
      'Real-Time Inventory Asset Valuation Formula: Total holding stock value is evaluated against the authoritative weighted average purchase rate: stock_value = available_pcs * avg_purchase_rate_per_piece.',
      'ACCOUNTING_CONTROL',
      1,
      'VALIDATED',
      'Finance Head'
    ],
    [
      'BR-STC-004',
      'PG-STC',
      'Automated Stock Status & Reorder Thresholds: Stock levels are dynamically classified into three operational states: In Stock (available_pcs > 0), Low Stock Alert (available_pcs > 0 AND available_pcs <= 5), and Out of Stock (available_pcs <= 0).',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'Warehouse Manager'
    ],
    [
      'BR-STC-005',
      'PG-STC',
      'Chronological Movement History Audit Trail: Every design SKU maintains an immutable consolidated chronological movement ledger merging stock inward batches (with supplier dealer) and sales bills (with customer and order link) ordered newest first.',
      'AUDIT_POLICY',
      1,
      'VALIDATED',
      'Audit Team'
    ],
    [
      'BR-STC-006',
      'PG-STC',
      'Soft-Delete Exclusion Integrity: Stock counts strictly exclude soft-deleted records (delete_datetime IS NULL) across all 6 interrelated entities: stock_master, size_master, stock_inward, bill_master, bill_items, and orders_master.',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'Database Admin'
    ],
    [
      'BR-STC-007',
      'PG-STC',
      'Observational Read-Only Ledger Policy: The Stock Check interface is strictly an observational reconciliation audit window; it does not directly mutate inventory tables. Physical corrections must flow through verified stock inward or shrinkage entries.',
      'AUDIT_POLICY',
      1,
      'VALIDATED',
      'Operations Head'
    ],
    [
      'BR-STC-008',
      'PG-STC',
      'Point-in-Time Temporal Snapshot Audit: Stock balances can be retrospectively audited as of any specific historical date and time window (from_date to to_date) by calculating inflows and outflows up to that exact timestamp.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'Audit Team'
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

  const [count] = await brainPool.execute('SELECT COUNT(*) as total FROM business_rules WHERE page_code = ?', ['PG-STC']);
  console.log(`✅ Successfully populated. Total business rules for PG-STC: ${count[0].total}`);
  process.exit(0);
}

populateStcRules().catch(err => {
  console.error('Error populating PG-STC rules:', err);
  process.exit(1);
});
