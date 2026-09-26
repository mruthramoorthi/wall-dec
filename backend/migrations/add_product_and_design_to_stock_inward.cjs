const pool = require('../config/db.cjs');

async function runMigration() {
  console.log('--- Starting Migration: Add product_name_uid and design_name_uid to stock_inward and stock_master ---');

  // Check and add columns to stock_inward
  const [inwardCols] = await pool.query('SHOW COLUMNS FROM stock_inward');
  const inwardColNames = inwardCols.map(c => c.Field);

  if (!inwardColNames.includes('product_name_uid')) {
    await pool.query('ALTER TABLE stock_inward ADD COLUMN product_name_uid CHAR(36) NULL AFTER stock_uid, ADD INDEX idx_si_product_name_uid (product_name_uid)');
    console.log('✓ Added product_name_uid to stock_inward');
  } else {
    console.log('- product_name_uid already exists in stock_inward');
  }

  if (!inwardColNames.includes('design_name_uid')) {
    await pool.query('ALTER TABLE stock_inward ADD COLUMN design_name_uid CHAR(36) NULL AFTER product_name_uid, ADD INDEX idx_si_design_name_uid (design_name_uid)');
    console.log('✓ Added design_name_uid to stock_inward');
  } else {
    console.log('- design_name_uid already exists in stock_inward');
  }

  // Check and add columns to stock_master
  const [stockCols] = await pool.query('SHOW COLUMNS FROM stock_master');
  const stockColNames = stockCols.map(c => c.Field);

  if (!stockColNames.includes('product_name_uid')) {
    await pool.query('ALTER TABLE stock_master ADD COLUMN product_name_uid CHAR(36) NULL AFTER size_uid, ADD INDEX idx_sm_product_name_uid (product_name_uid)');
    console.log('✓ Added product_name_uid to stock_master');
  } else {
    console.log('- product_name_uid already exists in stock_master');
  }

  if (!stockColNames.includes('design_name_uid')) {
    await pool.query('ALTER TABLE stock_master ADD COLUMN design_name_uid CHAR(36) NULL AFTER product_name_uid, ADD INDEX idx_sm_design_name_uid (design_name_uid)');
    console.log('✓ Added design_name_uid to stock_master');
  } else {
    console.log('- design_name_uid already exists in stock_master');
  }

  console.log('--- Migration Finished Successfully! ---');
  process.exit(0);
}

runMigration().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});
