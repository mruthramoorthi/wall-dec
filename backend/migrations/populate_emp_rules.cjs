const brainPool = require('../config/brainDb.cjs');

async function populateEmpRules() {
  console.log('--- Populating business rules for Employee Master (PG-EMP) ---');

  const rules = [
    [
      'BR-EMP-001',
      'PG-EMP',
      'Sequential Employee Code Uniqueness: Employee codes follow an immutable sequential pattern (EMP-001, EMP-002, etc.) generated via nextEmployeeCode and must remain strictly unique across active and historical personnel records.',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'HR Lead'
    ],
    [
      'BR-EMP-002',
      'PG-EMP',
      '10-Digit Mobile Identity Mandate: Every employee record mandates a valid 10-digit numeric phone number (/^\\d{10}$/) serving as primary contact and SMS authentication baseline.',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'HR Lead'
    ],
    [
      'BR-EMP-003',
      'PG-EMP',
      'Super Admin Deletion Protection: Primary Administrator accounts (role_designation = \'Admin\') cannot be deleted or revoked to protect the enterprise against administrative lockout.',
      'SECURITY_GOVERNANCE',
      1,
      'VALIDATED',
      'Security Admin'
    ],
    [
      'BR-EMP-004',
      'PG-EMP',
      'Synchronized Account Deactivation & Session Revocation: Soft-deleting or deactivating an employee atomically soft-deletes linked credentials in user_master (delete_datetime = NOW()), immediately revoking login authorization.',
      'SECURITY_GOVERNANCE',
      1,
      'VALIDATED',
      'Security Admin'
    ],
    [
      'BR-EMP-005',
      'PG-EMP',
      'Cross-Table Global Username Uniqueness: Usernames must be globally unique across both employee_master and user_master pools (checkUsernameAvailable). Duplicates are blocked (HTTP 400).',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'Database Admin'
    ],
    [
      'BR-EMP-006',
      'PG-EMP',
      'Dual Synchronization & Bcrypt Password Hashing: When credentials are provided, passwords are salted and hashed via bcrypt (10 rounds) and atomically synced into user_master, granting instant authentication rights.',
      'SECURITY_GOVERNANCE',
      1,
      'VALIDATED',
      'Security Admin'
    ],
    [
      'BR-EMP-007',
      'PG-EMP',
      'Temporal Superseding Versioning on Staff Edit: Updating staff profile details retains complete historical auditability via markSuperseded: existing rows are archived with update timestamps while a new current row is created with the same uid.',
      'AUDIT_POLICY',
      1,
      'VALIDATED',
      'Audit Team'
    ],
    [
      'BR-EMP-008',
      'PG-EMP',
      'Role Designation & Organizational Hierarchy: Every staff member is bound to an authorized operational designation (Admin, Manager, Cashier, Staff), determining downstream RBAC screen permissions and transaction approval rights.',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'Operations Head'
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

  const [count] = await brainPool.execute('SELECT COUNT(*) as total FROM business_rules WHERE page_code = ?', ['PG-EMP']);
  console.log(`✅ Successfully populated. Total business rules for PG-EMP: ${count[0].total}`);
  process.exit(0);
}

populateEmpRules().catch(err => {
  console.error('Error populating PG-EMP rules:', err);
  process.exit(1);
});
