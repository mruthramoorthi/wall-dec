const pool = require('../config/db.cjs');
const { newUid } = require('../utils/audit.cjs');

async function runMigration() {
  console.log('--- Starting Migration: Product Name Master & Design Name Master ---');

  // 1. Create product_name_master table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS product_name_master (
      id BIGINT AUTO_INCREMENT PRIMARY KEY,
      uid CHAR(36) NOT NULL,
      product_name VARCHAR(150) NOT NULL,
      product_code VARCHAR(50) NULL,
      hsn_code VARCHAR(50) NULL,
      description TEXT NULL,
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      entry_datetime DATETIME NOT NULL,
      update_datetime DATETIME NULL,
      delete_datetime DATETIME NULL,
      INDEX idx_product_uid (uid),
      INDEX idx_product_name (product_name),
      INDEX idx_product_deleted (delete_datetime)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);
  console.log('✓ Table product_name_master ready.');

  // 2. Create design_name_master table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS design_name_master (
      id BIGINT AUTO_INCREMENT PRIMARY KEY,
      uid CHAR(36) NOT NULL,
      design_name VARCHAR(150) NOT NULL,
      design_code VARCHAR(100) NULL,
      product_name_uid CHAR(36) NULL,
      color_tone VARCHAR(100) NULL,
      description TEXT NULL,
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      entry_datetime DATETIME NOT NULL,
      update_datetime DATETIME NULL,
      delete_datetime DATETIME NULL,
      INDEX idx_design_uid (uid),
      INDEX idx_design_name (design_name),
      INDEX idx_design_code (design_code),
      INDEX idx_design_product (product_name_uid),
      INDEX idx_design_deleted (delete_datetime)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);
  console.log('✓ Table design_name_master ready.');

  // 3. Register screens in screen_master
  const screensToAdd = [
    {
      screen_key: 'product_name_master',
      screen_name: 'Product Name Master',
      icon: '🏷️',
      route_path: '/product-name-master',
      category: 'Master',
      display_order: 25
    },
    {
      screen_key: 'design_name_master',
      screen_name: 'Design Name Master',
      icon: '🎨',
      route_path: '/design-name-master',
      category: 'Master',
      display_order: 26
    }
  ];

  for (const s of screensToAdd) {
    const [existing] = await pool.query(
      'SELECT id FROM screen_master WHERE screen_key = ? AND delete_datetime IS NULL',
      [s.screen_key]
    );
    if (existing.length === 0) {
      await pool.query(`
        INSERT INTO screen_master (uid, screen_key, screen_name, icon, route_path, category, display_order, is_active, is_admin_only, entry_datetime)
        VALUES (?, ?, ?, ?, ?, ?, ?, 1, 0, NOW())
      `, [newUid(), s.screen_key, s.screen_name, s.icon, s.route_path, s.category, s.display_order]);
      console.log(`✓ Registered screen "${s.screen_name}" (${s.screen_key}) in screen_master.`);
    } else {
      console.log(`- Screen "${s.screen_name}" (${s.screen_key}) already exists in screen_master.`);
    }
  }

  // 4. Assign screen permissions to Admin and Super User roles
  for (const role of ['Admin', 'Super User']) {
    for (const s of screensToAdd) {
      await pool.query(`
        INSERT INTO role_screen_permissions (role_name, screen_key, can_view, entry_datetime)
        VALUES (?, ?, 1, NOW())
        ON DUPLICATE KEY UPDATE can_view = 1
      `, [role, s.screen_key]);
      console.log(`✓ Granted ${role} permission for "${s.screen_key}".`);
    }
  }

  // 5. Seed some sample starter product categories if empty
  const [productCount] = await pool.query('SELECT COUNT(*) AS count FROM product_name_master WHERE delete_datetime IS NULL');
  if (productCount[0].count === 0) {
    const initialProducts = [
      { name: 'Wall Panel', code: 'WP', hsn: '3926', desc: 'Decorative PVC / WPC interior wall panels' },
      { name: 'Wallpaper Roll', code: 'WR', hsn: '4814', desc: 'Premium textured and vinyl wallpaper rolls' },
      { name: 'Charcoal Louver', code: 'CL', hsn: '3920', desc: 'High-density charcoal fluted louvers' },
      { name: 'Acoustic Slat Panel', code: 'ASP', hsn: '4411', desc: 'Sound-absorbing wood veneer acoustic slat panels' },
      { name: 'PVC Marble Sheet', code: 'PMS', hsn: '3921', desc: 'UV coated high-gloss faux marble sheets' }
    ];

    for (const p of initialProducts) {
      await pool.query(`
        INSERT INTO product_name_master (uid, product_name, product_code, hsn_code, description, is_active, entry_datetime)
        VALUES (?, ?, ?, ?, ?, 1, NOW())
      `, [newUid(), p.name, p.code, p.hsn, p.desc]);
    }
    console.log('✓ Seeded initial starter products into product_name_master.');
  }

  console.log('--- Migration Finished Successfully! ---');
  process.exit(0);
}

runMigration().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
