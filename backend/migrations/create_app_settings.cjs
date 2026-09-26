const pool = require('../config/db.cjs');
const { v4: uuidv4 } = require('uuid');

async function migrate() {
  console.log('--- Starting migration: create_app_settings ---');

  // 1. Create app_settings table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS app_settings (
      id INT AUTO_INCREMENT PRIMARY KEY,
      setting_key VARCHAR(100) NOT NULL UNIQUE,
      setting_value TEXT NULL,
      description VARCHAR(255) NULL,
      entry_datetime DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      update_datetime DATETIME NULL ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);
  console.log('✓ app_settings table ready.');

  // 2. Seed default bill_prefix
  await pool.query(`
    INSERT INTO app_settings (setting_key, setting_value, description)
    VALUES ('bill_prefix', 'BILL-', 'Prefix prepended to bill numbers on invoice copies')
    ON DUPLICATE KEY UPDATE setting_key = setting_key;
  `);
  console.log('✓ Seeded default bill_prefix.');

  // 3. Register 'control_panel' in screen_master
  const [existingScreen] = await pool.query(
    `SELECT id FROM screen_master WHERE screen_key = 'control_panel'`
  );

  if (existingScreen.length === 0) {
    const screenUid = uuidv4();
    await pool.query(`
      INSERT INTO screen_master 
        (uid, screen_key, screen_name, icon, route_path, category, display_order, is_active, is_admin_only, entry_datetime)
      VALUES 
        (?, 'control_panel', 'Control Panel', '🎛️', '/control-panel', 'Settings', 26, 1, 1, NOW())
    `, [screenUid]);
    console.log('✓ Registered control_panel in screen_master.');
  } else {
    console.log('✓ control_panel already exists in screen_master.');
  }

  // 4. Grant role_screen_permissions for Admin and Super User
  const roles = ['Admin', 'Manager', 'Billing Staff'];
  for (const role of roles) {
    await pool.query(`
      INSERT INTO role_screen_permissions (role_name, screen_key, can_view, entry_datetime)
      VALUES (?, 'control_panel', 1, NOW())
      ON DUPLICATE KEY UPDATE can_view = 1;
    `, [role]);
  }
  console.log('✓ Permissions granted for control_panel.');

  console.log('--- Migration completed successfully! ---');
  process.exit(0);
}

migrate().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
