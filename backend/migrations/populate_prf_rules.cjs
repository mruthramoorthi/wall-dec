const brainPool = require('../config/brainDb.cjs');

async function populatePrfRules() {
  console.log('--- Populating business rules for User Profile & Preferences (PG-PRF) ---');

  const rules = [
    [
      'BR-PRF-001',
      'PG-PRF',
      'Password Complexity & Verification Standard: Changing passwords requires authenticating current credentials first (bcrypt.compare). New password must meet minimum length, and confirmation fields must match identically (new_password === conf_password).',
      'SECURITY_GOVERNANCE',
      1,
      'VALIDATED',
      'Security Officer'
    ],
    [
      'BR-PRF-002',
      'PG-PRF',
      'Real-Time Username Collision Prevention: Updating usernames triggers real-time debounced checks against user_master and employee_master (excluding current uid). Conflicting usernames are blocked (HTTP 400).',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'Database Admin'
    ],
    [
      'BR-PRF-003',
      'PG-PRF',
      '10-Digit Mobile Identity Mandate: Operator profile contact number mandates exactly 10 numeric digits (/^\\d{10}$/), preserving primary contact reachability and automated SMS notification routing.',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'HR Lead'
    ],
    [
      'BR-PRF-004',
      'PG-PRF',
      'Mandatory Identity Names Sanitation: First Name and Last Name are mandatory non-empty fields. Input strings are trimmed (.trim()) to prevent ghost spaces and maintain clean audit log attribution.',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'Operations Head'
    ],
    [
      'BR-PRF-005',
      'PG-PRF',
      'Profile Picture Cropping & Image MIME Restriction: Avatar uploads strictly permit standard image MIME types (image/*). Client-side interactive canvas modal allows rotating and cropping before multipart upload.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'UX Lead'
    ],
    [
      'BR-PRF-006',
      'PG-PRF',
      'Bcrypt Salted One-Way Password Hashing: Password updates are hashed with bcrypt (10 rounds of cryptographic salting) before persistent storage in user_master.password_hash, ensuring zero plaintext exposure.',
      'SECURITY_GOVERNANCE',
      1,
      'VALIDATED',
      'Security Admin'
    ],
    [
      'BR-PRF-007',
      'PG-PRF',
      'Synchronized Session State & Storage Propagation: Successful profile modifications immediately refresh active application context (onUserUpdated) and synchronize localStorage.getItem(\'auth_user\') without terminating user session.',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'Frontend Architect'
    ],
    [
      'BR-PRF-008',
      'PG-PRF',
      'Incremental UI Preferences JSON Serialization: Personalized dashboard layouts, themes, and table column visibility presets are incrementally merged and serialized to JSON in user_master.ui_preferences.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'Product Manager'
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
    'SELECT COUNT(*) as cnt FROM business_rules WHERE page_code = "PG-PRF"'
  );
  console.log(`Total rules for PG-PRF in DB: ${res[0].cnt}`);
  process.exit(0);
}

populatePrfRules().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});
