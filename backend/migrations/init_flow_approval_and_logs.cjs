const brainPool = require('../config/brainDb.cjs');

async function migrate() {
  console.log('--- Migrating Flow Description Approval & Audit Logs ---');

  // 1. Add approval and tracking columns to flows
  const [cols] = await brainPool.query(`SHOW COLUMNS FROM flows LIKE 'approval_status'`);
  if (cols.length === 0) {
    await brainPool.query(`
      ALTER TABLE flows
      ADD COLUMN approval_status ENUM('DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED') DEFAULT 'PENDING_APPROVAL' AFTER description,
      ADD COLUMN approved_by VARCHAR(100) NULL AFTER approval_status,
      ADD COLUMN approved_at DATETIME NULL AFTER approved_by,
      ADD COLUMN updated_by VARCHAR(100) NULL AFTER approved_at,
      ADD COLUMN updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP AFTER updated_by,
      ADD COLUMN created_at DATETIME DEFAULT CURRENT_TIMESTAMP AFTER updated_at;
    `);
    console.log('✓ flows approval columns added');
  } else {
    console.log('✓ flows approval columns already exist');
  }

  // 2. Create flow_logs table
  await brainPool.query(`
    CREATE TABLE IF NOT EXISTS flow_logs (
      log_id INT AUTO_INCREMENT PRIMARY KEY,
      flow_id VARCHAR(20) NOT NULL,
      page_code VARCHAR(20) NULL,
      action_type VARCHAR(50) NOT NULL,
      previous_description TEXT NULL,
      new_description TEXT NULL,
      action_by VARCHAR(100) NOT NULL,
      notes TEXT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      KEY idx_flow (flow_id),
      KEY idx_page (page_code),
      KEY idx_action (action_type)
    );
  `);
  console.log('✓ flow_logs table ready');

  // 3. Seed initial logs for flows if none exist
  const [[{ count }]] = await brainPool.query(`SELECT COUNT(*) as count FROM flow_logs`);
  if (count === 0) {
    const [existingFlows] = await brainPool.query(`SELECT flow_id, page_code, description FROM flows`);
    for (const f of existingFlows) {
      await brainPool.query(`
        INSERT INTO flow_logs (flow_id, page_code, action_type, previous_description, new_description, action_by, notes, created_at)
        VALUES (?, ?, 'CREATED', NULL, ?, 'System Seeder', 'Initial baseline flow specification', NOW())
      `, [f.flow_id, f.page_code, f.description]);
    }
    console.log(`✓ Seeded baseline flow logs for ${existingFlows.length} flows`);
  }

  console.log('--- Flow Migration Completed Successfully ---');
  process.exit(0);
}

migrate().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});
