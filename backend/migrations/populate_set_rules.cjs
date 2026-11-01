const brainPool = require('../config/brainDb.cjs');

async function populateSetRules() {
  console.log('--- Populating business rules for Control Panel & System Settings (PG-SET) ---');

  const rules = [
    [
      'BR-SET-001',
      'PG-SET',
      'Statutory Tax Ceiling & Configuration Bounds: System-wide tax percentages and GST calculation parameters are strictly bounded between 0.00% and 28.00%. Out-of-range rates are blocked to prevent compliance violations.',
      'LEGAL_REGULATORY',
      1,
      'VALIDATED',
      'Tax Consultant'
    ],
    [
      'BR-SET-002',
      'PG-SET',
      'Global Invoice Prefix Numbering Protocol: POS invoice generation formats numbers via formatBillNumber: if bill_prefix is populated, numbers format as ${bill_prefix}${LPAD(id, 4, \'0\')} (e.g. BILL-0037); if empty, pure padded numeric sequences are emitted (0037).',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'Chief Accountant'
    ],
    [
      'BR-SET-003',
      'PG-SET',
      'Enterprise Typography & Font Asset Distribution: The global font family configuration dynamically distributes font tokens across the ERP layout (Lexend, Inter, Roboto, Plus Jakarta Sans), updating typography in real time via applyFontFamily.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'UX Lead'
    ],
    [
      'BR-SET-004',
      'PG-SET',
      'Platform Visual Theme Mode Synchronization: Global theme selection (theme_mode = \'light\' | \'dark\') dynamically sets CSS custom properties, ensuring synchronized contrast and visual accessibility across all client sessions.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'Design Systems Lead'
    ],
    [
      'BR-SET-005',
      'PG-SET',
      'Automated Dual-Channel Order Notifications: Configuration switches (order_notify_whatsapp_enabled, order_notify_email_enabled) govern automatic dispatch of order confirmation receipts to customers and management upon public storefront checkout.',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'E-Commerce Head'
    ],
    [
      'BR-SET-006',
      'PG-SET',
      'Dynamic Notification Template Placeholder Engine: Dispatch templates require valid placeholder tags ({order_number}, {customer_name}, {total_amount}, {shipping_address}, {items_table}, {tracking_url}), interpolated dynamically upon order creation.',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'Marketing Lead'
    ],
    [
      'BR-SET-007',
      'PG-SET',
      'Live Notification Sandbox & Channel Testing: Administrators can trigger live test dispatches (testOrderNotification) for WhatsApp and SMTP email channels to verify gateway credentials without generating artificial sales orders.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'IT Director'
    ],
    [
      'BR-SET-008',
      'PG-SET',
      'Application Launcher Mode Broadcasting: Changing navigation presentation (launcher_mode = \'default\' | \'compact\') atomically broadcasts the app_launcher_mode_changed custom event to all open browser tabs, updating navigation instantly.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'Frontend Architect'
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
    'SELECT COUNT(*) as cnt FROM business_rules WHERE page_code = "PG-SET"'
  );
  console.log(`Total rules for PG-SET in DB: ${res[0].cnt}`);
  process.exit(0);
}

populateSetRules().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});
