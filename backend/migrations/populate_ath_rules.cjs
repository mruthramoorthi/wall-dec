const brainPool = require('../config/brainDb.cjs');

async function populateAthRules() {
  console.log('--- Populating business rules for Staff & User Login Portal (PG-ATH) ---');

  const rules = [
    [
      'BR-ATH-001',
      'PG-ATH',
      'Rate Limiting on Failed Authentication: Consecutive failed login attempts trigger progressive throttling and account back-off protections, defending against credential stuffing and brute-force password guessing.',
      'SECURITY_GOVERNANCE',
      1,
      'VALIDATED',
      'Security Officer'
    ],
    [
      'BR-ATH-002',
      'PG-ATH',
      'Dual Identifier Login Resolution: Authentication permits either registered username or verified primary email interchangeably (LOWER(username) = ? OR LOWER(email) = ?), trimmed and lowercased for case-insensitivity.',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'System Architect'
    ],
    [
      'BR-ATH-003',
      'PG-ATH',
      'Mandatory Email Verification Gate: Unverified user accounts (is_email_verified != 1) are denied entry (HTTP 403), requiring operators to complete registration email verification before login access is granted.',
      'SECURITY_GOVERNANCE',
      1,
      'VALIDATED',
      'Compliance Officer'
    ],
    [
      'BR-ATH-004',
      'PG-ATH',
      'Bcrypt Salted Hash Validation: Passwords submitted on login are validated exclusively via bcrypt.compare(password, password_hash). Plaintext comparisons or storage are strictly prohibited.',
      'SECURITY_GOVERNANCE',
      1,
      'VALIDATED',
      'Security Admin'
    ],
    [
      'BR-ATH-005',
      'PG-ATH',
      'Cryptographic JWT Session Issuance: Valid credentials generate an HMAC-SHA256 signed JSON Web Token (expiresIn: \'7d\'), embedding claims (uid, username, email, role, role_position) for stateless client API authentication.',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'Lead Architect'
    ],
    [
      'BR-ATH-006',
      'PG-ATH',
      'Ephemeral 6-Digit Forgot-Password OTP: Password recovery dispatches a 6-digit numeric OTP to the masked registered email address, enforcing a strict 10-minute validity window (expires_at) with single-use revocation (is_used = 1).',
      'SECURITY_GOVERNANCE',
      1,
      'VALIDATED',
      'IT Director'
    ],
    [
      'BR-ATH-007',
      'PG-ATH',
      'Atomic Multi-Table Password Reset Propagation: Completing password reset via OTP updates password_hash synchronously across both user_master and employee_master, invalidating all active OTP tokens for that email address.',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'Database Admin'
    ],
    [
      'BR-ATH-008',
      'PG-ATH',
      'Session Hydration & Executive Dashboard Redirection: Upon successful login, user profile claims and UI preferences are hydrated into browser localStorage (auth_user, auth_token), automatically redirecting authenticated personnel to /dashboard.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'Frontend Lead'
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
    'SELECT COUNT(*) as cnt FROM business_rules WHERE page_code = "PG-ATH"'
  );
  console.log(`Total rules for PG-ATH in DB: ${res[0].cnt}`);
  process.exit(0);
}

populateAthRules().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});
