const pool = require('../config/db.cjs');
const crypto = require('crypto');

async function migrate() {
  console.log('--- Starting migration: create_whatsapp_message_logs ---');

  // 1. Create whatsapp_message_logs table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS whatsapp_message_logs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      uid VARCHAR(36) NOT NULL UNIQUE,
      source_mobile VARCHAR(25) NOT NULL,
      dest_mobile VARCHAR(25) NOT NULL,
      message_type VARCHAR(50) NOT NULL DEFAULT 'text',
      message_text TEXT NULL,
      media_url VARCHAR(255) NULL,
      status ENUM('SENT', 'FAILED', 'DELIVERED', 'PENDING') NOT NULL DEFAULT 'SENT',
      whatsapp_message_id VARCHAR(100) NULL,
      error_message TEXT NULL,
      entry_datetime DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_source (source_mobile),
      INDEX idx_dest (dest_mobile),
      INDEX idx_status (status),
      INDEX idx_entry (entry_datetime DESC)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);
  console.log('✓ whatsapp_message_logs table created or verified.');

  // 2. Register WhatsApp Control Panel in screen_master
  const screenUid = crypto.randomUUID();
  await pool.query(`
    INSERT INTO screen_master (uid, screen_key, screen_name, icon, route_path, category, display_order, is_active, is_admin_only, entry_datetime)
    VALUES (?, 'whatsapp_control', 'WhatsApp Control & Logs', '💬', '/whatsapp-control', 'System', 95, 1, 0, NOW())
    ON DUPLICATE KEY UPDATE 
      screen_name = VALUES(screen_name),
      icon = VALUES(icon),
      route_path = VALUES(route_path),
      category = VALUES(category),
      is_active = 1;
  `, [screenUid]);
  console.log('✓ whatsapp_control registered in screen_master.');

  // 3. Grant screen access to key roles
  const roles = ['Admin', 'Super User', 'Manager'];
  for (const role of roles) {
    await pool.query(`
      INSERT INTO role_screen_permissions 
        (role_name, screen_key, screen_access, can_view, view_condition, view_days, view_time,
         can_edit, edit_condition, edit_days, edit_time,
         can_delete, delete_condition, delete_days, delete_time,
         can_print, print_condition, print_days, print_time,
         can_date_change, date_change_condition, date_change_days, date_change_time,
         entry_datetime, update_datetime)
      VALUES 
        (?, 'whatsapp_control', 1, 1, 0, 0, '00:00:00',
         1, 0, 0, '00:00:00',
         1, 0, 0, '00:00:00',
         1, 0, 0, '00:00:00',
         1, 0, 0, '00:00:00',
         NOW(), NOW())
      ON DUPLICATE KEY UPDATE 
        screen_access = 1,
        can_view = 1,
        can_edit = 1;
    `, [role]);
  }
  console.log('✓ Permissions granted to Admin, Super User, and Manager.');

  console.log('--- Migration completed successfully! ---');
  process.exit(0);
}

migrate().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
