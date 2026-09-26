const pool = require('../config/db.cjs');

async function up() {
  console.log('Running migration: add_screen_access_to_role_screen_permissions...');
  const [cols] = await pool.query("SHOW COLUMNS FROM role_screen_permissions LIKE 'screen_access'");
  if (cols.length === 0) {
    await pool.query("ALTER TABLE role_screen_permissions ADD COLUMN screen_access TINYINT(1) NOT NULL DEFAULT 1 AFTER screen_key;");
    await pool.query("UPDATE role_screen_permissions SET screen_access = 1;");
    console.log('✓ Added screen_access column to role_screen_permissions');
  } else {
    console.log('✓ screen_access column already exists');
  }
}

if (require.main === module) {
  up().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
}

module.exports = { up };
