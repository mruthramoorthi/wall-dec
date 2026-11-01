const brainPool = require('../config/brainDb.cjs');

async function populateStkRules() {
  console.log('--- Populating business rules and flows for Stock Inward Entry (PG-STK) ---');

  const rules = [
    [
      'BR-STK-001',
      'PG-STK',
      'Inward Atomic Inventory Increment: Saving an inward consignment batch atomically increments on-hand warehouse physical inventory in stock_master for the exact tuple (product_name_uid, design_name_uid, size_uid) and assigns an auto-incremented design_number if new.',
      'SYSTEM_ENFORCED',
      2,
      'VALIDATED',
      'Human Authority (Shop Owner)'
    ],
    [
      'BR-STK-002',
      'PG-STK',
      'Mandatory Supplier for Commercial Consignments: Commercial stock purchases (is_opening = 0) strictly require a valid active supplier dealer (dealer_uid). Omission or deletion of dealer is rejected (HTTP 400 Bad Request).',
      'AUDIT_POLICY',
      2,
      'VALIDATED',
      'Human Authority (Shop Owner)'
    ],
    [
      'BR-STK-003',
      'PG-STK',
      'Opening Inventory Liability & Supplier Exemption: Opening stock entries (is_opening = 1) establish baseline warehouse inventory on-hand without requiring a supplier dealer (dealer_uid = NULL) and without creating Accounts Payable liabilities (due_amount = 0, credit_status = "paid").',
      'ACCOUNTING_CONTROL',
      2,
      'VALIDATED',
      'Human Authority (Shop Owner)'
    ],
    [
      'BR-STK-004',
      'PG-STK',
      'Strict Positive Quantity & Cost Validation: Every inward item line must specify product_name_uid, design_name_uid, size_uid, strictly positive integer pieces (pieces > 0), and strictly positive total purchase cost (avg_total_rate > 0). Zero or negative quantities/amounts are rejected (HTTP 400).',
      'BUSINESS_LOGIC',
      2,
      'VALIDATED',
      'Human Authority (Shop Owner)'
    ],
    [
      'BR-STK-005',
      'PG-STK',
      'Weighted Unit Cost Computation: Unit purchase cost is computed using the authoritative mathematical formula: avg_rate_per_piece = avg_total_rate / pieces, rounded to 2 decimal places, serving as the cost basis for inventory valuation and gross margin accounting.',
      'ACCOUNTING_CONTROL',
      2,
      'VALIDATED',
      'Human Authority (Shop Owner)'
    ],
    [
      'BR-STK-006',
      'PG-STK',
      'Optional Selling Price Propagation: selling_price_per_piece is optional at inward entry. When provided, it immediately sets/updates the default retail selling price in stock_master; when omitted, selling rates are managed downstream in Rate Master (PG-RAT).',
      'BUSINESS_LOGIC',
      2,
      'VALIDATED',
      'Human Authority (Shop Owner)'
    ],
    [
      'BR-STK-007',
      'PG-STK',
      'Proportional Split-Payment Allocation: When upfront payment (cash, bank, or multi-split) is tendered on multi-line inward consignments, paid amounts are allocated proportionally across each item line based on its relative cost ratio (item_paid = total_paid * (item_cost / batch_total)), accurately tracking per-line due amounts.',
      'TREASURY_POLICY',
      2,
      'VALIDATED',
      'Human Authority (Shop Owner)'
    ],
    [
      'BR-STK-008',
      'PG-STK',
      'General Ledger Double-Entry Posting: Commercial inward batches automatically post double-entry vouchers: Debit Inventory Asset Account (10010) and Credit Accounts Payable Dealer Account (20010), with upfront payments crediting Cash/Bank accounts and auto-generating payment vouchers in dealer_payments.',
      'DOUBLE_ENTRY',
      2,
      'VALIDATED',
      'Human Authority (Shop Owner)'
    ],
    [
      'BR-STK-009',
      'PG-STK',
      'On-Hand Stock & AP Disbursement Deletion Blocker: An inward consignment CANNOT be deleted (HTTP 400 Bad Request) if current available on-hand stock is less than inward pieces (indicating items have already been sold in customer bills) or if accounts payable payment disbursements have already been recorded against the inward consignment.',
      'AUDIT_POLICY',
      2,
      'VALIDATED',
      'Human Authority (Shop Owner)'
    ],
    [
      'BR-STK-010',
      'PG-STK',
      'Audit Preserving Soft Deletion & Journal Voiding: When an unreferenced, unsold inward record is deleted, it executes soft deletion (delete_datetime = NOW()) and automatically voids the linked General Ledger accounting journal entries (voidJournalEntry), preserving full audit compliance.',
      'AUDIT_POLICY',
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

  // Workflows for Stock Inward
  const flows = [
    [
      'FLW-STK-01',
      'Commercial Stock Purchase Inward',
      'PG-STK',
      'Warehouse Incharge submits commercial inward consignment',
      'Selects active supplier dealer, stages multiple items (product, design, size, pieces > 0, total cost > 0), tenders upfront cash/bank/split payment, updates warehouse inventory, creates AP liabilities, and posts GL journal entries.',
      'Core procurement workflow receiving supplier material consignments and establishing inventory assets.',
      'APPROVED',
      'Human Authority (Shop Owner)',
      'LIVE'
    ],
    [
      'FLW-STK-02',
      'Opening Balance Stock Inward',
      'PG-STK',
      'Admin toggles Opening Stock checkbox',
      'Initializes physical warehouse stock without requiring a supplier dealer (is_opening = 1, dealer_uid = null) and exempts the entry from Accounts Payable liability generation.',
      'Baseline inventory initialization establishing opening stock balances.',
      'APPROVED',
      'Human Authority (Shop Owner)',
      'LIVE'
    ],
    [
      'FLW-STK-03',
      'Visual Sample Image & CLIP Embedding Inward',
      'PG-STK',
      'Operator uploads or captures sample design image',
      'Uploads primary sample image and gallery photos, triggers Python CLIP vector embedding generation for AI visual similarity search during customer billing.',
      'Visual cataloging enabling instant image-based product discovery at billing counters.',
      'APPROVED',
      'Human Authority (Shop Owner)',
      'LIVE'
    ],
    [
      'FLW-STK-04',
      'In-Place Consignment Line Update',
      'PG-STK',
      'User edits existing inward consignment line',
      'Updates pieces, total cost rate, or selling price with strict validation (pieces > 0, cost > 0) and records audit trail via markSuperseded.',
      'Maintains accurate procurement quantity and valuation adjustments with complete audit history.',
      'APPROVED',
      'Human Authority (Shop Owner)',
      'LIVE'
    ],
    [
      'FLW-STK-05',
      'Safe Inward Deletion Guard & Voiding',
      'PG-STK',
      'User clicks delete button on inward record',
      'Checks if items have already been sold in customer bills (available stock < inward pieces) or if AP disbursements exist in dealer_payments. If blocked, returns HTTP 400 error; if clear, voids GL journal voucher and performs soft deletion.',
      'Safeguards physical inventory balances against negative stock and protects accounts payable financial ledgers.',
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
         purpose = 'Material procurement receipt gateway. Increments warehouse inventory balances across products, designs, and sizes while tracking dealer purchase amounts, freight, and payables.',
         ai_purpose = 'Warehouse receiving ledger capturing inward material consignments from authorized supplier dealers. Increases on-hand stock quantities for exact product/size/design variants, records average purchase costs, and generates supplier credit liability.'
     WHERE page_code = 'PG-STK'`
  );

  const [count] = await brainPool.execute('SELECT COUNT(*) as total FROM business_rules WHERE page_code = ?', ['PG-STK']);
  const [fCount] = await brainPool.execute('SELECT COUNT(*) as total FROM flows WHERE page_code = ?', ['PG-STK']);
  console.log(`✅ Successfully calibrated PG-STK in software_ai_brain. Rules: ${count[0].total}, Flows: ${fCount[0].total}`);
  process.exit(0);
}

populateStkRules().catch(err => {
  console.error('Error populating PG-STK rules:', err);
  process.exit(1);
});
