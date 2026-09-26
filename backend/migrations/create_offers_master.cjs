const pool = require('../config/db.cjs');
const { newUid } = require('../utils/audit.cjs');

async function runMigration() {
  console.log('--- Starting Migration: Offers & Promotions Master ---');

  // 1. Create offers_master table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS offers_master (
      id BIGINT AUTO_INCREMENT PRIMARY KEY,
      uid CHAR(36) NOT NULL,
      title VARCHAR(150) NOT NULL,
      badge_text VARCHAR(50) NOT NULL DEFAULT 'OFFER',
      description TEXT NULL,
      target_type VARCHAR(30) NOT NULL DEFAULT 'all',
      target_uids JSON NULL,
      discount_type VARCHAR(30) NOT NULL DEFAULT 'percentage',
      discount_value DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
      min_qty INT NOT NULL DEFAULT 1,
      tier_rules JSON NULL,
      start_date DATE NOT NULL,
      end_date DATE NOT NULL,
      show_in_catalog TINYINT(1) NOT NULL DEFAULT 1,
      banner_position VARCHAR(30) NOT NULL DEFAULT 'both',
      media_type VARCHAR(30) NOT NULL DEFAULT 'dynamic_slideshow',
      media_filename VARCHAR(255) NULL,
      banner_headline VARCHAR(200) NULL,
      banner_tagline VARCHAR(255) NULL,
      accent_color VARCHAR(50) NOT NULL DEFAULT '#f59e0b',
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      entry_datetime DATETIME NOT NULL,
      update_datetime DATETIME NULL,
      delete_datetime DATETIME NULL,
      INDEX idx_offer_uid (uid),
      INDEX idx_offer_dates (start_date, end_date),
      INDEX idx_offer_active (is_active),
      INDEX idx_offer_deleted (delete_datetime)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
  `);
  console.log('✓ Table offers_master ready.');

  // 2. Register screen in screen_master
  const screensToAdd = [
    {
      screen_key: 'offer_master',
      screen_name: 'Offers & Promotions',
      icon: '🔥',
      route_path: '/offer-master',
      category: 'Marketing',
      display_order: 27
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

  // 3. Assign screen permissions to Admin and Super User roles
  for (const role of ['Admin', 'Super User']) {
    for (const s of screensToAdd) {
      await pool.query(`
        INSERT INTO role_screen_permissions (role_name, screen_key, can_view, entry_datetime)
        VALUES (?, ?, 1, NOW())
        ON DUPLICATE KEY UPDATE can_view = 1, update_datetime = NOW()
      `, [role, s.screen_key]);
      console.log(`✓ Granted ${role} permission to "${s.screen_key}".`);
    }
  }

  // 4. Seed an initial starter offer if none exist
  const [existingOffers] = await pool.query(
    'SELECT id FROM offers_master WHERE delete_datetime IS NULL LIMIT 1'
  );
  if (existingOffers.length === 0) {
    const today = new Date();
    const startDate = today.toISOString().slice(0, 10);
    const endFuture = new Date(today.getTime() + 60 * 24 * 60 * 60 * 1000); // 60 days
    const endDate = endFuture.toISOString().slice(0, 10);

    await pool.query(`
      INSERT INTO offers_master (
        uid, title, badge_text, description, target_type, target_uids,
        discount_type, discount_value, min_qty, tier_rules,
        start_date, end_date, show_in_catalog, banner_position,
        media_type, media_filename, banner_headline, banner_tagline,
        accent_color, is_active, entry_datetime
      ) VALUES (
        ?, 'Storewide Flat 10% Festive Offer', '10% OFF',
        'Enjoy flat 10% instant discount across all catalog panels and decorative sheets for a limited time!',
        'all', NULL,
        'percentage', 10.00, 1, NULL,
        ?, ?, 1, 'both',
        'dynamic_slideshow', NULL, '✨ Grand Festive Sale: Flat 10% Off!', 'Transform your walls with premium luxury panels at discounted festive rates.',
        '#f59e0b', 1, NOW()
      )
    `, [newUid(), startDate, endDate]);
    console.log('✓ Seeded starter offer: Storewide Flat 10% Festive Offer');
  }

  console.log('--- Migration completed successfully ---');
  process.exit(0);
}

runMigration().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
