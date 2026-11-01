const brainPool = require('../config/brainDb.cjs');

async function populateGlsRules() {
  console.log('--- Populating business rules for Global Active Screens Master (PG-GLS) ---');

  const rules = [
    [
      'BR-GLS-001',
      'PG-GLS',
      'Global Inactive Route Enforcement: A screen marked is_active = 0 in screen_master is globally blocked across all client navigation, sidebar menus, and direct URL routes, intercepting access with HTTP 403.',
      'SECURITY_GOVERNANCE',
      1,
      'VALIDATED',
      'Security Officer'
    ],
    [
      'BR-GLS-002',
      'PG-GLS',
      'Super-User Privilege Isolation Gate: Access to /global-screens is strictly restricted to root Super-User credentials; standard Administrators and store staff are blocked to protect platform-level module switches.',
      'SECURITY_GOVERNANCE',
      1,
      'VALIDATED',
      'Security Admin'
    ],
    [
      'BR-GLS-003',
      'PG-GLS',
      'Self-Deactivation Anti-Lockout Shield: Core management screens (screen_key = \'global_screens\') cannot be deactivated. The action switch is permanently disabled (System Core), preventing administrative lockout.',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'System Architect'
    ],
    [
      'BR-GLS-004',
      'PG-GLS',
      'Global Override Over Role Permissions: When a screen is deactivated globally (is_active = 0), it unconditionally overrides and suppresses all subordinate permissions in role_screen_permissions regardless of user role.',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'IT Director'
    ],
    [
      'BR-GLS-005',
      'PG-GLS',
      'Atomic Real-Time Status Toggling: Modifying screen availability executes an instant SQL transaction (UPDATE screen_master SET is_active = ?, update_datetime = NOW()), immediately reflecting in sidebar navigation menus without server restart.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'System Admin'
    ],
    [
      'BR-GLS-006',
      'PG-GLS',
      'Architectural Module Categorization: Screens are categorized into core architectural domains (TRANSACTION, MASTER, REPORT, SYSTEM, PUBLIC), enabling filtered inspection and segregated module governance.',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'Lead Architect'
    ],
    [
      'BR-GLS-007',
      'PG-GLS',
      'Platform Fleet Availability Metrics: Header KPI counters summarize total registered ERP screens, count of globally active modules, and count of deactivated screens, providing instantaneous fleet availability visibility.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'Operations Head'
    ],
    [
      'BR-GLS-008',
      'PG-GLS',
      'Route Key Integrity & Modification Audit: Screen identifiers (screen_key, route_path) remain uniquely locked; state changes update update_datetime preserving full accountability for operational module adjustments.',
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
    'SELECT COUNT(*) as cnt FROM business_rules WHERE page_code = "PG-GLS"'
  );
  console.log(`Total rules for PG-GLS in DB: ${res[0].cnt}`);
  process.exit(0);
}

populateGlsRules().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});
