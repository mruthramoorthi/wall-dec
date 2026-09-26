const pool = require('../config/db.cjs');

async function migrate() {
  console.log('--- Starting migration: create_screen_visit_logs ---');

  // 1. Create screen_visit_logs table to track every page/screen visit
  await pool.query(`
    CREATE TABLE IF NOT EXISTS screen_visit_logs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_uid VARCHAR(64) NULL,
      user_name VARCHAR(100) NULL,
      screen_key VARCHAR(100) NOT NULL,
      route_path VARCHAR(150) NOT NULL,
      screen_name VARCHAR(150) NOT NULL,
      category VARCHAR(100) NULL,
      visit_datetime DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_user_screen (user_uid, screen_key),
      INDEX idx_user_visit (user_uid, visit_datetime DESC),
      INDEX idx_screen_key (screen_key)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);
  console.log('✓ screen_visit_logs table ready.');

  // 2. Seed default launcher_mode in app_settings if not present
  await pool.query(`
    INSERT INTO app_settings (setting_key, setting_value, description)
    VALUES ('launcher_mode', 'default', 'Active launcher mode: default (all left menu) or search_basis (search-first with recents/frequently used & alphabetical)')
    ON DUPLICATE KEY UPDATE setting_key = setting_key;
  `);
  console.log('✓ Seeded launcher_mode in app_settings.');

  console.log('--- Migration completed successfully! ---');
  process.exit(0);
}

migrate().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
