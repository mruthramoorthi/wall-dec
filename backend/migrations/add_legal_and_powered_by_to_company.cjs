const pool = require('../config/db.cjs');

const DEFAULT_PRIVACY_POLICY = `INVENTORY & ERP PRIVACY POLICY

1. General Overview
This enterprise resource planning (ERP) system is maintained and operated for official internal business operations, customer relationship management, order fulfillment, inventory management, and billing accounting. We are committed to protecting the confidentiality and privacy of business, customer, and employee data.

2. Information We Collect
The system records and stores operational information necessary for commerce and accounting, including:
- Customer Data: Names, billing and delivery addresses, contact numbers, email addresses, and purchase history.
- Financial & Transaction Data: Invoice details, payments, advance deposits, credit ledger balances, and payment modes.
- Staff & Operational Logs: System user accounts, authorization roles, audit timestamps, and operational entries.
- Inventory & Vendor Records: Supplier profiles, item catalogs, stock inward records, and price lists.

3. Purpose of Processing
Collected data is used strictly for:
- Generating tax and billing invoices in compliance with regulatory requirements.
- Order processing, production dispatch, and customer shipment tracking.
- Accounting, double-entry ledger bookkeeping, and business analytics.
- Automated order updates and receipt dispatch via authorized communication channels.

4. Data Security & Confidentiality
- All system accounts are secured with encrypted password hashing and granular role-based access permissions.
- Operational logs are maintained with immutable timestamps to safeguard against unauthorized modification.
- Data access is strictly restricted to authenticated personnel according to assigned access levels.

5. Third-Party Services
External integrations (such as SMTP email relays and communication webhooks) are utilized exclusively for operational messaging. Sensitive credentials are encrypted and stored within isolated system parameters.

6. System Ownership & Engineering
This software platform is developed, maintained, and powered by RUDS. For technical inquiries, support, or privacy questions regarding the ERP platform, contact your system administrator or RUDS support.`;

const DEFAULT_TERMS = `ERP SYSTEM TERMS OF SERVICE & USAGE

1. Authorized Access
Access to this ERP management software is restricted to authorized employees, administrators, and registered partners. Unauthorized access, sharing of operational credentials, or attempted circumvention of security screens is strictly prohibited.

2. Account Security & Auditability
Users are solely responsible for actions performed under their authenticated login credentials. All stock entries, billing transactions, discounts, and ledger settlements are tracked with user audit identifiers.

3. Accuracy of Data
Users must ensure the accuracy of all customer records, tax rates, inventory counts, and financial entries recorded into the system.

4. Intellectual Property
The software architecture, database design, and user interfaces are proprietary and powered by RUDS. All company brand assets, trademarks, and logos remain the property of their respective owners.

5. Support & Maintenance
System updates, backups, and feature enhancements are governed by service agreements with RUDS. Scheduled maintenance windows will be communicated by administrators.`;

async function runMigration() {
  try {
    console.log('Starting migration: add legal and powered by fields to company_master...');

    const [cols] = await pool.query('DESCRIBE company_master');
    const colNames = cols.map((c) => c.Field);

    const additions = [
      { name: 'powered_by_name', sql: "ALTER TABLE company_master ADD COLUMN powered_by_name VARCHAR(150) NULL DEFAULT 'RUDS' AFTER smtp_from_name" },
      { name: 'powered_by_logo', sql: "ALTER TABLE company_master ADD COLUMN powered_by_logo VARCHAR(255) NULL AFTER powered_by_name" },
      { name: 'powered_by_url', sql: "ALTER TABLE company_master ADD COLUMN powered_by_url VARCHAR(255) NULL DEFAULT '' AFTER powered_by_logo" },
      { name: 'software_version', sql: "ALTER TABLE company_master ADD COLUMN software_version VARCHAR(50) NULL DEFAULT 'v1.0.0' AFTER powered_by_url" },
      { name: 'copyright_text', sql: "ALTER TABLE company_master ADD COLUMN copyright_text VARCHAR(255) NULL AFTER software_version" },
      { name: 'privacy_policy', sql: "ALTER TABLE company_master ADD COLUMN privacy_policy MEDIUMTEXT NULL AFTER copyright_text" },
      { name: 'terms_and_conditions', sql: "ALTER TABLE company_master ADD COLUMN terms_and_conditions MEDIUMTEXT NULL AFTER privacy_policy" },
    ];

    for (const item of additions) {
      if (!colNames.includes(item.name)) {
        await pool.query(item.sql);
        console.log(`✓ Added column: ${item.name}`);
      } else {
        console.log(`- Column already exists: ${item.name}`);
      }
    }

    // Backfill any active company record that has empty legal fields
    const [rows] = await pool.query("SELECT id, company_name, powered_by_name, privacy_policy, terms_and_conditions, copyright_text FROM company_master WHERE delete_datetime IS NULL");
    for (const row of rows) {
      const updates = [];
      const values = [];

      if (!row.powered_by_name) {
        updates.push("powered_by_name = ?");
        values.push('RUDS');
      }
      if (!row.copyright_text) {
        const yr = new Date().getFullYear();
        updates.push("copyright_text = ?");
        values.push(`© ${yr} ${row.company_name || 'Wall Dec'}. All rights reserved.`);
      }
      if (!row.privacy_policy) {
        updates.push("privacy_policy = ?");
        values.push(DEFAULT_PRIVACY_POLICY);
      }
      if (!row.terms_and_conditions) {
        updates.push("terms_and_conditions = ?");
        values.push(DEFAULT_TERMS);
      }

      if (updates.length > 0) {
        values.push(row.id);
        await pool.query(`UPDATE company_master SET ${updates.join(', ')} WHERE id = ?`, values);
        console.log(`✓ Backfilled default legal fields for company ID ${row.id}`);
      }
    }

    console.log('✅ Migration completed successfully!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Migration failed:', err);
    process.exit(1);
  }
}

runMigration();
