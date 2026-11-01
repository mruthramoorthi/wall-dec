const brainPool = require('../config/brainDb.cjs');

async function populateCmpRules() {
  console.log('--- Populating business rules for Company Master (PG-CMP) ---');

  const rules = [
    [
      'BR-CMP-001',
      'PG-CMP',
      'Singleton Enterprise Legal Entity: Only exactly one active company master record exists at any time. Saving profile details performs an atomic upsert that archives the previous state and activates the new legal profile.',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'System Architect'
    ],
    [
      'BR-CMP-002',
      'PG-CMP',
      'Statutory GSTIN Validation & State Code Match: When is_gst_registered = 1, an official 15-character GSTIN (/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/) is mandatory and its initial 2 digits must correspond to the company registered state.',
      'LEGAL_REGULATORY',
      1,
      'VALIDATED',
      'Tax Consultant'
    ],
    [
      'BR-CMP-003',
      'PG-CMP',
      'Independent Statutory Tax Rate Configuration: CGST%, SGST%, and IGST% percentages are configured independently (clamped between 0% and 100%) without forced mathematical equality, granting the enterprise full flexibility for special or concessional tax tariffs.',
      'ACCOUNTING_CONTROL',
      2,
      'VALIDATED',
      'Finance Head'
    ],
    [
      'BR-CMP-004',
      'PG-CMP',
      'Enterprise Ledger Deletion Immutability: The company master record cannot be deleted once commercial operations have begun (sales bills, stock inwards, or journal entries exist) to maintain financial accountability.',
      'AUDIT_POLICY',
      1,
      'VALIDATED',
      'Database Admin'
    ],
    [
      'BR-CMP-005',
      'PG-CMP',
      'Mandatory Enterprise Identity & Contact Baseline: Enterprise registration strictly mandates company name, 10-digit primary mobile number (/^\\d{10}$/), full physical address, 6-digit postal pincode, state, city, and area (HTTP 400 on omission).',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'Compliance Lead'
    ],
    [
      'BR-CMP-006',
      'PG-CMP',
      'Origin Tax Jurisdiction for Point-of-Sale Billing: The company registered state acts as the definitive tax origin for all sales: transactions shipping within this state trigger CGST + SGST; shipments to any other state trigger IGST.',
      'BUSINESS_LOGIC',
      1,
      'VALIDATED',
      'Finance Head'
    ],
    [
      'BR-CMP-007',
      'PG-CMP',
      'Dual Communication Hubs (SMTP & WhatsApp Automation): Governs enterprise notification infrastructure: validates SMTP server configurations for automated PDF invoice emails, and manages WhatsApp gateway credentials, recipient destination mobile numbers, and heartbeat disconnect alerts.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'IT Admin'
    ],
    [
      'BR-CMP-008',
      'PG-CMP',
      'Enterprise Legal Policies & White-Label Governance: Stores authoritative legal documents (Terms & Conditions, Privacy Policy, Copyright Text) and white-label branding (powered_by_name, powered_by_logo, powered_by_url, software_version) rendered globally across customer-facing receipts and public portals.',
      'LEGAL_REGULATORY',
      1,
      'VALIDATED',
      'Legal Counsel'
    ],
    [
      'BR-CMP-009',
      'PG-CMP',
      'Automated WhatsApp Verification Dispatch on Profile Save: Whenever the company profile is saved with a destination WhatsApp mobile number, the system automatically dispatches an immediate test verification message confirming live bridge operational readiness.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'IT Admin'
    ],
    [
      'BR-CMP-010',
      'PG-CMP',
      'Dual-Cadence WhatsApp Disconnect Alert Policy: WhatsApp gateway health is monitored by an automated background heartbeat: when Service ON (is_whatsapp_enabled = 1), disconnected states dispatch hourly email reminders; when Service OFF, exactly one single email is sent.',
      'OPERATIONAL_CONTROL',
      1,
      'VALIDATED',
      'IT Admin'
    ],
    [
      'BR-CMP-011',
      'PG-CMP',
      'Hybrid SMTP Fallback Engine: System email notifications prioritize custom credentials configured in company_master (smtp_host, smtp_port, smtp_user, smtp_pass); if blank, the engine automatically falls back to server .env environment variables without downtime.',
      'SYSTEM_ENFORCED',
      1,
      'VALIDATED',
      'Technical Architect'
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

  const [count] = await brainPool.execute('SELECT COUNT(*) as total FROM business_rules WHERE page_code = ?', ['PG-CMP']);
  console.log(`✅ Successfully populated. Total business rules for PG-CMP: ${count[0].total}`);
  process.exit(0);
}

populateCmpRules().catch(err => {
  console.error('Error populating PG-CMP rules:', err);
  process.exit(1);
});
