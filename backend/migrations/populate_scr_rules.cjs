const brainPool = require('../config/brainDb.cjs');

async function populateScrRules() {
  console.log('--- Populating business rules for Screen Rights Master (PG-SCR) ---');

  const rules = [
    [
      'BR-SCR-001',
      'PG-SCR',
      'Administrator Omnipresence & Unrestricted Access: Admin and Super User roles automatically retain unrestricted, non-revocable permissions across all screens. The UI locks permission toggles for Admin, and backend queries return default full access.',
      'SECURITY_GOVERNANCE',
      1,
      'VALIDATED',
      'Security Admin'
    ],
    [
      'BR-SCR-002',
      'PG-SCR',
      'Hierarchical Access Revocation Cascade: Disabling screen_access or can_view automatically cascades to deny all subordinate functional privileges (can_edit, can_delete, can_print, can_date_change) for that module.',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'System Architect'
    ],
    [
      'BR-SCR-003',
      'PG-SCR',
      'Backdated Entry Governance & Date Modification Lock: can_date_change authority is restricted by default. Unauthorized roles cannot alter transaction voucher dates, preventing post-closing date tampering and audit distortions.',
      'SECURITY_GOVERNANCE',
      1,
      'VALIDATED',
      'Internal Auditor'
    ],
    [
      'BR-SCR-004',
      'PG-SCR',
      'Temporal Window & Day-Provisioning Governance: Operational privileges enforce rolling age cutoffs (edit_days, delete_days, print_days, date_change_days). Transactions older than the assigned threshold (e.g. 1-day provision) are permanently locked against modifications.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'Compliance Officer'
    ],
    [
      'BR-SCR-005',
      'PG-SCR',
      'Time-of-Day Execution Restrictions: Granular action parameters (edit_time, delete_time, view_time) enforce daily operational cutoff hours, preventing unauthorized off-hours voucher editing or ledger deletion.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'Operations Head'
    ],
    [
      'BR-SCR-006',
      'PG-SCR',
      'Global System Screens Administrative Exemption: Administrative core screens (screen_key = \'global_screens\') are strictly excluded from general role assignment matrices and reserved exclusively for root infrastructure management.',
      'SECURITY_GOVERNANCE',
      1,
      'VALIDATED',
      'Security Officer'
    ],
    [
      'BR-SCR-007',
      'PG-SCR',
      'Dual-Matrix Upsert Synchronization: Saving permissions atomically synchronizes both the high-level role matrix (screen_access) and granular action columns (can_view, can_edit, can_delete, etc.) via MySQL ON DUPLICATE KEY UPDATE transactions.',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'Database Admin'
    ],
    [
      'BR-SCR-008',
      'PG-SCR',
      'Module Organization & Rapid Provisioning Profiles: Permissions are organized by operational categories (TRANSACTION, MASTER, REPORT, SYSTEM) with standard preset profiles (Full Access, 1-Day Provision, Read Only, Disabled) for accelerated role setup.',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'IT Director'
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
    'SELECT COUNT(*) as cnt FROM business_rules WHERE page_code = "PG-SCR"'
  );
  console.log(`Total rules for PG-SCR in DB: ${res[0].cnt}`);
  process.exit(0);
}

populateScrRules().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});
