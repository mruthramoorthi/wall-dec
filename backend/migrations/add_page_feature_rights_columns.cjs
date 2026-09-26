const pool = require('../config/db.cjs');

async function migrate() {
  console.log('🔄 Starting page feature rights migration...');
  const conn = await pool.getConnection();
  try {
    const [cols] = await conn.query('DESCRIBE role_screen_permissions');
    const existingColNames = cols.map(c => c.Field);

    const columnsToAdd = [
      { name: 'view_condition', def: 'TINYINT(1) NOT NULL DEFAULT 0 AFTER can_view' },
      { name: 'view_days', def: 'INT NOT NULL DEFAULT 0 AFTER view_condition' },
      { name: 'view_time', def: "VARCHAR(10) NOT NULL DEFAULT '00:00:00' AFTER view_days" },

      { name: 'can_edit', def: 'TINYINT(1) NOT NULL DEFAULT 1 AFTER view_time' },
      { name: 'edit_condition', def: 'TINYINT(1) NOT NULL DEFAULT 0 AFTER can_edit' },
      { name: 'edit_days', def: 'INT NOT NULL DEFAULT 0 AFTER edit_condition' },
      { name: 'edit_time', def: "VARCHAR(10) NOT NULL DEFAULT '00:00:00' AFTER edit_days" },

      { name: 'can_delete', def: 'TINYINT(1) NOT NULL DEFAULT 1 AFTER edit_time' },
      { name: 'delete_condition', def: 'TINYINT(1) NOT NULL DEFAULT 0 AFTER can_delete' },
      { name: 'delete_days', def: 'INT NOT NULL DEFAULT 0 AFTER delete_condition' },
      { name: 'delete_time', def: "VARCHAR(10) NOT NULL DEFAULT '00:00:00' AFTER delete_days" },

      { name: 'can_print', def: 'TINYINT(1) NOT NULL DEFAULT 1 AFTER delete_time' },
      { name: 'print_condition', def: 'TINYINT(1) NOT NULL DEFAULT 0 AFTER can_print' },
      { name: 'print_days', def: 'INT NOT NULL DEFAULT 0 AFTER print_condition' },
      { name: 'print_time', def: "VARCHAR(10) NOT NULL DEFAULT '00:00:00' AFTER print_days" },

      { name: 'can_date_change', def: 'TINYINT(1) NOT NULL DEFAULT 1 AFTER print_time' },
      { name: 'date_change_condition', def: 'TINYINT(1) NOT NULL DEFAULT 0 AFTER can_date_change' },
      { name: 'date_change_days', def: 'INT NOT NULL DEFAULT 0 AFTER date_change_condition' },
      { name: 'date_change_time', def: "VARCHAR(10) NOT NULL DEFAULT '00:00:00' AFTER date_change_days" }
    ];

    for (const col of columnsToAdd) {
      if (!existingColNames.includes(col.name)) {
        await conn.query(`ALTER TABLE role_screen_permissions ADD COLUMN ${col.name} ${col.def}`);
        console.log(`✓ Added column: ${col.name}`);
      } else {
        console.log(`- Column already exists: ${col.name}`);
      }
    }

    // Ensure Admin has full access to all existing rows
    await conn.query(`
      UPDATE role_screen_permissions 
      SET can_view = 1, can_edit = 1, can_delete = 1, can_print = 1, can_date_change = 1,
          view_days = 0, edit_days = 0, delete_days = 0, print_days = 0, date_change_days = 0
      WHERE role_name = 'Admin'
    `);

    console.log('✅ Page feature rights columns successfully migrated!');
  } catch (err) {
    console.error('❌ Migration failed:', err);
    throw err;
  } finally {
    conn.release();
  }
}

if (require.main === module) {
  migrate()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = migrate;
