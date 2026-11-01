const brainPool = require('../config/brainDb.cjs');

async function populateDshRules() {
  console.log('--- Populating business rules for Executive Dashboard & Analytics (PG-DSH) ---');

  const rules = [
    [
      'BR-DSH-001',
      'PG-DSH',
      'Daily Aggregate Real-Time Synchronization: Dashboard KPI metrics dynamically calculate from live invoices without caching stale figures across calendar day transitions. Today\'s sales metrics filter strictly by DATE(entry_datetime) = CURDATE().',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'CTO'
    ],
    [
      'BR-DSH-002',
      'PG-DSH',
      'Month-to-Date (MTD) Fiscal Revenue Aggregation: MTD Sales aggregates all active invoices matching MONTH(entry_datetime) = MONTH(CURDATE()) AND YEAR(entry_datetime) = YEAR(CURDATE()), tracking cumulative bill counts and gross turnover for the active calendar month.',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'CFO'
    ],
    [
      'BR-DSH-003',
      'PG-DSH',
      'Dynamic Net Available Inventory Stock Balancing: Warehouse available stock is calculated in real time as SUM(stock_inward.pieces) - SUM(bill_items.pieces) across all catalog designs, ensuring the dashboard reflects physical shelf inventory without batch sync delays.',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'Warehouse Operations Head'
    ],
    [
      'BR-DSH-004',
      'PG-DSH',
      'Critical Low-Stock Automated Warning Threshold: Warehouse items with available quantities <= 5 pieces automatically trigger a prominent amber alert card and quick launch routing directly to /stock-inward for immediate replenishment.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'Inventory Manager'
    ],
    [
      'BR-DSH-005',
      'PG-DSH',
      'Storefront Order Pipeline & Dispatch Monitoring: Online customer e-commerce orders are aggregated into pending pipeline counts vs fulfilled deliveries, displaying real-time badge counters on the top navigation launchpad.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'E-Commerce Head'
    ],
    [
      'BR-DSH-006',
      'PG-DSH',
      'Dual Working Capital Exposure Monitoring: The dashboard aggregates customer receivables (SUM(due_amount WHERE is_credit = 1)) alongside pending dealer liabilities (SUM(inward_total - dealer_payments)), presenting net outstanding credit exposure.',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'Financial Controller'
    ],
    [
      'BR-DSH-007',
      'PG-DSH',
      'Unadjusted Advance Deposit Liability Tracking: Unconverted customer deposits (customer_advance WHERE is_converted_to_bill = 0) are aggregated continuously to ensure pre-booking customer cash liabilities remain fully visible to management.',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'Accounts Officer'
    ],
    [
      'BR-DSH-008',
      'PG-DSH',
      'Executive Quick-Action Navigation Gateway: The dashboard acts as the operational nerve center, providing instantaneous deep-linked launchpad cards into POS Billing, Inward Entry, Stock Verification, Credit Recovery, and Storefront.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'Managing Director'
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
    'SELECT COUNT(*) as cnt FROM business_rules WHERE page_code = "PG-DSH"'
  );
  console.log(`Total rules for PG-DSH in DB: ${res[0].cnt}`);
  process.exit(0);
}

populateDshRules().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});
