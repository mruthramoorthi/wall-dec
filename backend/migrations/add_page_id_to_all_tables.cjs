const pool = require('../config/db.cjs');
const { randomUUID } = require('crypto');

async function migrate() {
  console.log('🔄 Starting migration: Add page_id to all master & transaction tables...');
  const conn = await pool.getConnection();

  try {
    // 1. Ensure public catalog/checkout screens are registered in screen_master
    const publicScreens = [
      { key: 'catalog', name: 'Product Catalog', icon: '🛍️', route: '/catalog', cat: 'Public', order: 50 },
      { key: 'checkout', name: 'Checkout', icon: '🛒', route: '/checkout', cat: 'Public', order: 51 },
      { key: 'track_orders', name: 'Track Orders', icon: '🚚', route: '/track-orders', cat: 'Public', order: 52 },
    ];

    for (const sc of publicScreens) {
      const [[exists]] = await conn.query('SELECT id FROM screen_master WHERE screen_key = ?', [sc.key]);
      if (!exists) {
        await conn.query(`
          INSERT INTO screen_master (uid, screen_key, screen_name, icon, route_path, category, display_order, is_active, is_admin_only, entry_datetime)
          VALUES (?, ?, ?, ?, ?, ?, ?, 1, 0, NOW())
        `, [randomUUID(), sc.key, sc.name, sc.icon, sc.route, sc.cat, sc.order]);
        console.log(`✓ Registered screen "${sc.name}" (${sc.key}) in screen_master`);
      }
    }

    // 2. Fetch full screen_master mapping
    const [allScreens] = await conn.query('SELECT id, screen_key, route_path FROM screen_master');
    const screenMap = {};
    for (const s of allScreens) {
      screenMap[s.screen_key] = s.id;
    }

    // 3. Define target tables and their default screen_key
    const tableConfigs = [
      { table: 'customer_master', defaultKey: 'customer_master' },
      { table: 'dealer_master', defaultKey: 'dealer_master' },
      { table: 'company_master', defaultKey: 'company' },
      { table: 'employee_master', defaultKey: 'employee' },
      { table: 'user_master', defaultKey: 'employee' },
      { table: 'bank_master', defaultKey: 'bank_master' },
      { table: 'payment_mode_master', defaultKey: 'transaction_master' },
      { table: 'expense_category_master', defaultKey: 'expense_category' },
      { table: 'expense_master', defaultKey: 'expense' },
      { table: 'size_master', defaultKey: 'size_master' },
      { table: 'product_name_master', defaultKey: 'product_name_master' },
      { table: 'design_name_master', defaultKey: 'design_name_master' },
      { table: 'stock_master', defaultKey: 'stock_inward' },
      { table: 'stock_inward', defaultKey: 'stock_inward' },
      { table: 'bill_master', defaultKey: 'billing' },
      { table: 'bill_items', defaultKey: 'billing' },
      { table: 'bill_payments', defaultKey: 'billing' },
      { table: 'credit_receipts', defaultKey: 'credit_received' },
      { table: 'customer_advance', defaultKey: 'advance' },
      { table: 'advance_prebook_items', defaultKey: 'advance' },
      { table: 'dealer_payments', defaultKey: 'dealer_payment' },
      { table: 'orders_master', defaultKey: 'orders_admin' },
      { table: 'order_items', defaultKey: 'orders_admin' },
      { table: 'offers_master', defaultKey: 'offer_master' },
      { table: 'role_master', defaultKey: 'role_master' },
      { table: 'journal_entries', defaultKey: 'amount_transaction' },
      { table: 'journal_items', defaultKey: 'amount_transaction' },
      { table: 'chart_of_accounts', defaultKey: 'amount_transaction' },
      { table: 'account_transactions', defaultKey: 'amount_transaction' },
      { table: 'account_groups', defaultKey: 'amount_transaction' },
      { table: 'account_type_master', defaultKey: 'amount_transaction' },
      { table: 'ar_allocations', defaultKey: 'credit_received' },
      { table: 'ar_subledger', defaultKey: 'credit_received' },
      { table: 'app_settings', defaultKey: 'control_panel' },
      { table: 'product_feedback', defaultKey: 'catalog' },
      { table: 'whatsapp_message_logs', defaultKey: 'whatsapp_control' }
    ];

    for (const cfg of tableConfigs) {
      // Check if table exists
      const [[tableExists]] = await conn.query(
        `SELECT COUNT(*) AS cnt FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = ?`,
        [cfg.table]
      );
      if (!tableExists || tableExists.cnt === 0) {
        console.log(`- Table ${cfg.table} does not exist, skipping.`);
        continue;
      }

      // Check if page_id column exists
      const [columns] = await conn.query(`DESCRIBE ${cfg.table}`);
      const colNames = columns.map(c => c.Field);

      if (!colNames.includes('page_id')) {
        // Add column
        const afterClause = colNames.includes('entry_datetime') ? 'AFTER entry_datetime' : '';
        await conn.query(`ALTER TABLE ${cfg.table} ADD COLUMN page_id INT NULL ${afterClause}`);
        await conn.query(`ALTER TABLE ${cfg.table} ADD INDEX idx_${cfg.table}_page_id (page_id)`);
        console.log(`✓ Added column page_id to ${cfg.table}`);
      } else {
        console.log(`- Column page_id already exists in ${cfg.table}`);
      }

      // Backfill existing NULLs with default screen ID
      const defaultId = screenMap[cfg.defaultKey];
      if (defaultId) {
        const [res] = await conn.query(
          `UPDATE ${cfg.table} SET page_id = ? WHERE page_id IS NULL`,
          [defaultId]
        );
        if (res.affectedRows > 0) {
          console.log(`  ↳ Backfilled ${res.affectedRows} rows in ${cfg.table} with page_id = ${defaultId} (${cfg.defaultKey})`);
        }
      }
    }

    console.log('✅ Migration completed successfully!');
  } catch (err) {
    console.error('❌ Migration failed:', err);
    throw err;
  } finally {
    conn.release();
  }
}

if (require.main === module) {
  migrate().then(() => process.exit(0)).catch(() => process.exit(1));
}

module.exports = migrate;
