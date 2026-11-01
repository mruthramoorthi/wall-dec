const brainPool = require('../config/brainDb.cjs');

async function populateWacRules() {
  console.log('--- Populating business rules for WhatsApp Automation & Gateway (PG-WAC) ---');

  const rules = [
    [
      'BR-WAC-001',
      'PG-WAC',
      '60-Second Disconnect Monitoring & Alerting: A background daemon (WhatsAppAlertMonitor) polls gateway status every 60s; if disconnected, it dispatches automated email alerts to the administrator to restore connection.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'IT Director'
    ],
    [
      'BR-WAC-002',
      'PG-WAC',
      'Baileys QR Handshake & Session Persistence: Gateway authentication operates via Baileys multi-device QR code pairing; encrypted session credentials persist across server restarts, automatically resuming live connections.',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'System Architect'
    ],
    [
      'BR-WAC-003',
      'PG-WAC',
      'E.164 Phone Normalization & Sanitization: Target mobile numbers are stripped of non-numeric characters; standard 10-digit national numbers automatically prepend country code 91 before socket dispatch.',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'Software Engineer'
    ],
    [
      'BR-WAC-004',
      'PG-WAC',
      'Anti-Ban Throttling & Rate-Limited Batching: Bulk broadcast campaigns enforce a mandatory inter-message delay (delayMs >= 300ms, default 1200ms) to throttle throughput and protect the sender line against WhatsApp anti-spam bans.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'Marketing Head'
    ],
    [
      'BR-WAC-005',
      'PG-WAC',
      'Dynamic Campaign Template Interpolation: Bulk broadcasts interpolate {customer_name}, {phone}, {address}, and {company_name} dynamically for every recipient from imported spreadsheet rows.',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'Operations Head'
    ],
    [
      'BR-WAC-006',
      'PG-WAC',
      'Non-Destructive Retry Architecture: Retrying a failed message preserves historical records: the original failure is flagged is_retried = 1 while a brand new SENT row is inserted with the new delivery messageId.',
      'AUDIT_POLICY',
      1,
      'VALIDATED',
      'Compliance Officer'
    ],
    [
      'BR-WAC-007',
      'PG-WAC',
      'Multi-Format Contact Import Validation: Ingestion supports .vcf, .csv, and .xlsx files; records with < 10 digits or blank contact names are quarantined into an invalid rows inspection table.',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'Database Admin'
    ],
    [
      'BR-WAC-008',
      'PG-WAC',
      'Multimodal Invoice & Receipt Dispatch: The gateway handles dual payloads: instant transactional plain-text notifications and binary media attachments (58mm PDF bills, product photos, payment receipts).',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'Chief Accountant'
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
    'SELECT COUNT(*) as cnt FROM business_rules WHERE page_code = "PG-WAC"'
  );
  console.log(`Total rules for PG-WAC in DB: ${res[0].cnt}`);
  process.exit(0);
}

populateWacRules().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});
