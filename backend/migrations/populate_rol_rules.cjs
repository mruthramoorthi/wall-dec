const brainPool = require('../config/brainDb.cjs');

async function populateRolRules() {
  console.log('--- Populating business rules for Role Master (PG-ROL) ---');

  const rules = [
    [
      'BR-ROL-001',
      'PG-ROL',
      'Case-Insensitive Role Name Uniqueness: Role names must remain strictly unique across the enterprise (LOWER(role_name) = ?). Duplicate names during creation or renaming are rejected (HTTP 400) to prevent ambiguous privilege resolution.',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'Security Admin'
    ],
    [
      'BR-ROL-002',
      'PG-ROL',
      'System Default Role Immutability & Deletion Shield: System baseline roles (is_system = 1) cannot be renamed or deleted. The Role Name field is locked in the UI and backend validation blocks rename/delete attempts to protect core system governance.',
      'SECURITY_GOVERNANCE',
      1,
      'VALIDATED',
      'System Architect'
    ],
    [
      'BR-ROL-003',
      'PG-ROL',
      'Personnel Assignment Deletion Blocker: A role cannot be deleted if active employees are currently assigned to it (COUNT(employee_master.id) > 0). The UI disables the delete button, and the backend returns a descriptive blocker error requiring staff reassignment first.',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'HR Lead'
    ],
    [
      'BR-ROL-004',
      'PG-ROL',
      'Root Super-User Visibility Isolation: Root administrative roles (r.role_name = \'Super User\') are strictly excluded from general Role Master listings and API endpoints, preventing unauthorized inspection or tampering of root system authority.',
      'SECURITY_GOVERNANCE',
      1,
      'VALIDATED',
      'Security Officer'
    ],
    [
      'BR-ROL-005',
      'PG-ROL',
      'Cascading Rename Transactional Propagation: When a custom role is renamed, an atomic database transaction cascades the update synchronously across all linked role_screen_permissions.role_name rows and active employee_master.role_designation records.',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'Database Admin'
    ],
    [
      'BR-ROL-006',
      'PG-ROL',
      'Atomic RBAC Permission Matrix Purging on Deletion: Deleting an unreferenced role executes soft-delete (markDeleted) on role_master and atomically purges all linked screen access rows in role_screen_permissions, preventing orphaned permission ghosts.',
      'AUDIT_POLICY',
      1,
      'VALIDATED',
      'Compliance Officer'
    ],
    [
      'BR-ROL-007',
      'PG-ROL',
      'Operational Status Toggling & Staff Selection Filtering: Deactivating a role (is_active = 0) immediately hides it from new employee onboarding dropdowns, while existing staff bound to that role retain historical integrity until explicitly reassigned.',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'Operations Head'
    ],
    [
      'BR-ROL-008',
      'PG-ROL',
      'Deep-Linked Screen Rights Configuration Gateway: Role Master provides immediate contextual navigation to /screen-rights, enabling administrators to configure granular module permissions, edit time windows, print restrictions, and date-change rights per role.',
      'OPERATIONAL_CONTROL',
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
    'SELECT COUNT(*) as cnt FROM business_rules WHERE page_code = "PG-ROL"'
  );
  console.log(`Total rules for PG-ROL in DB: ${res[0].cnt}`);
  process.exit(0);
}

populateRolRules().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});
