const brainPool = require('../config/brainDb.cjs');

async function populateRegRules() {
  console.log('--- Populating business rules for Customer Registration Portal (PG-REG) ---');

  const rules = [
    [
      'BR-REG-001',
      'PG-REG',
      'Mandatory Pre-Registration Email OTP Verification: Registration strictly requires prior email ownership verification. A 6-digit cryptographic OTP is generated, dispatched via email, and valid for 10 minutes; authModel.register() enforces email_otp_master.status = "verified" and is_used = 1 before creating the account (HTTP 403 if omitted).',
      'SECURITY_GOVERNANCE',
      1,
      'VALIDATED',
      'Security Officer'
    ],
    [
      'BR-REG-002',
      'PG-REG',
      'Real-Time Debounced Username Uniqueness: The registration form debounces input by 350ms to query checkUsernameAvailable(); backend blocks registration with HTTP 400 if LOWER(username) matches an existing active account in user_master.',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'Database Architect'
    ],
    [
      'BR-REG-003',
      'PG-REG',
      'Email Uniqueness & Duplicate Registration Guard: Email address is normalized to lowercase and verified against user_master.email. If already registered, OTP dispatch and registration are aborted with explicit messaging directing the user to log in instead.',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'Lead Architect'
    ],
    [
      'BR-REG-004',
      'PG-REG',
      '10-Digit Mobile Number Format Enforcement: Mobile numbers must strictly conform to a 10-digit numeric pattern (/^\\d{10}$/). Invalid formats are rejected both in the React form validator and on the backend with HTTP 422 Unprocessable Entity.',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'Compliance Officer'
    ],
    [
      'BR-REG-005',
      'PG-REG',
      'Bcrypt Password Hashing & Client Strength Evaluation: Passwords require a minimum length of 4 characters, verified against a 5-tier complexity meter (length, upper, lower, digit, symbol); backend securely hashes passwords with bcrypt salt rounds = 10 (bcrypt.hash(password, 10)), never storing plain text.',
      'SECURITY_GOVERNANCE',
      1,
      'VALIDATED',
      'Security Architect'
    ],
    [
      'BR-REG-006',
      'PG-REG',
      'Default Public Customer Role Segregation: Self-service registrations via the public /register portal automatically assign role = "customer" and role_position = "Customer"; privilege escalation is prevented during public signup.',
      'SECURITY_GOVERNANCE',
      1,
      'VALIDATED',
      'RBAC Lead'
    ],
    [
      'BR-REG-007',
      'PG-REG',
      'Interactive Profile Picture Crop & Rotation: Profile picture uploads integrate an interactive modal (ImageCropperModal) for zoom, rotate, and aspect ratio crop before multipart upload (multer), saving the file path in user_master.profile_picture.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'UX Lead'
    ],
    [
      'BR-REG-008',
      'PG-REG',
      'Mandatory Demographics & Post-Registration Redirect: Captures required personal demographics (first_name, last_name, dob, gender). Upon 201 Created confirmation, user is navigated to /login?registered=1 with pre-filled success banners for immediate sign-in.',
      'BUSINESS_LOGIC',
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
    'SELECT COUNT(*) as cnt FROM business_rules WHERE page_code = "PG-REG"'
  );
  console.log(`Successfully populated rules for PG-REG! Total in DB: ${res[0].cnt}`);
  process.exit(0);
}

populateRegRules().catch(err => {
  console.error('Failed to populate PG-REG rules:', err);
  process.exit(1);
});
