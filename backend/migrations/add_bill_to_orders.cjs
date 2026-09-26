const pool = require('../config/db.cjs');

async function migrate() {
  const conn = await pool.getConnection();
  try {
    console.log('--- Starting Migration: add_bill_to_orders ---');

    // 1. Add bill_uid to orders_master
    const [orderCols] = await conn.query('SHOW COLUMNS FROM orders_master LIKE "bill_uid"');
    if (!orderCols.length) {
      await conn.query('ALTER TABLE orders_master ADD COLUMN bill_uid VARCHAR(36) NULL AFTER net_amount');
      await conn.query('ALTER TABLE orders_master ADD INDEX idx_orders_bill_uid (bill_uid)');
      console.log('✓ Added bill_uid column to orders_master');
    } else {
      console.log('✓ bill_uid already exists in orders_master');
    }

    // 2. Add order_uid to bill_master
    const [billCols] = await conn.query('SHOW COLUMNS FROM bill_master LIKE "order_uid"');
    if (!billCols.length) {
      await conn.query('ALTER TABLE bill_master ADD COLUMN order_uid VARCHAR(36) NULL AFTER advance_amount');
      await conn.query('ALTER TABLE bill_master ADD INDEX idx_bill_order_uid (order_uid)');
      console.log('✓ Added order_uid column to bill_master');
    } else {
      console.log('✓ order_uid already exists in bill_master');
    }

    console.log('--- Migration completed successfully ---');
    process.exit(0);
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  } finally {
    conn.release();
  }
}

migrate();
