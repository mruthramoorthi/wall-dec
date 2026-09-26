const pool = require('../config/db.cjs');

async function up() {
  try {
    await pool.query(`
      ALTER TABLE orders_master 
      ADD COLUMN IF NOT EXISTS cancellation_reason VARCHAR(255) NULL AFTER notes,
      ADD COLUMN IF NOT EXISTS cancelled_at DATETIME NULL AFTER cancellation_reason
    `);
    console.log('[Migration] Added cancellation_reason and cancelled_at to orders_master successfully.');
  } catch (err) {
    console.error('[Migration] Failed to alter orders_master:', err.message);
  }
}

if (require.main === module) {
  up().then(() => process.exit(0)).catch(() => process.exit(1));
}

module.exports = { up };
