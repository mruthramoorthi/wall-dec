const pool = require('../config/db.cjs');
const { ACTIVE_FILTER, newUid, withTransaction, markSuperseded, markDeleted } = require('../utils/audit.cjs');

const TABLE = 'offers_master';

const SORT_COLUMNS = {
  title: 'title',
  discount_type: 'discount_type',
  discount_value: 'discount_value',
  start_date: 'start_date',
  end_date: 'end_date',
  is_active: 'is_active',
  entry_datetime: 'entry_datetime'
};

function parseJsonFields(row) {
  if (!row) return null;
  return {
    ...row,
    target_uids: typeof row.target_uids === 'string' ? JSON.parse(row.target_uids) : (row.target_uids || []),
    tier_rules: typeof row.tier_rules === 'string' ? JSON.parse(row.tier_rules) : (row.tier_rules || [])
  };
}

async function list({
  pageSize = 20,
  offset = 0,
  search = '',
  sortBy = 'entry_datetime',
  sortDir = 'DESC',
  isActive = null,
  targetType = null
} = {}) {
  const sortCol = SORT_COLUMNS[sortBy] || 'entry_datetime';
  const orderDir = String(sortDir).toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

  const whereClauses = [ACTIVE_FILTER];
  const params = [];

  if (search && search.trim()) {
    const term = `%${search.trim()}%`;
    whereClauses.push('(title LIKE ? OR badge_text LIKE ? OR description LIKE ? OR banner_headline LIKE ?)');
    params.push(term, term, term, term);
  }

  if (isActive !== null && isActive !== undefined && isActive !== '') {
    whereClauses.push('is_active = ?');
    params.push(isActive === true || isActive === '1' || isActive === 1 ? 1 : 0);
  }

  if (targetType && targetType.trim() && targetType !== 'all_types') {
    whereClauses.push('target_type = ?');
    params.push(targetType.trim());
  }

  const whereSql = whereClauses.join(' AND ');

  const [rows] = await pool.query(
    `SELECT 
       uid, title, badge_text, description, target_type, target_uids,
       discount_type, discount_value, min_qty, tier_rules,
       start_date, end_date, show_in_catalog, banner_position,
       media_type, media_filename, banner_headline, banner_tagline,
       accent_color, is_active, entry_datetime
     FROM ${TABLE}
     WHERE ${whereSql}
     ORDER BY ${sortCol} ${orderDir}
     LIMIT ? OFFSET ?`,
    [...params, Number(pageSize), Number(offset)]
  );

  const [[{ count }]] = await pool.query(
    `SELECT COUNT(*) AS count FROM ${TABLE} WHERE ${whereSql}`,
    params
  );

  return {
    rows: rows.map(parseJsonFields),
    total: count
  };
}

async function findByUid(uid) {
  const [rows] = await pool.query(
    `SELECT 
       uid, title, badge_text, description, target_type, target_uids,
       discount_type, discount_value, min_qty, tier_rules,
       start_date, end_date, show_in_catalog, banner_position,
       media_type, media_filename, banner_headline, banner_tagline,
       accent_color, is_active, entry_datetime
     FROM ${TABLE}
     WHERE uid = ? AND ${ACTIVE_FILTER}`,
    [uid]
  );
  return rows[0] ? parseJsonFields(rows[0]) : null;
}

async function getActiveOffers() {
  const [rows] = await pool.query(
    `SELECT 
       uid, title, badge_text, description, target_type, target_uids,
       discount_type, discount_value, min_qty, tier_rules,
       start_date, end_date, show_in_catalog, banner_position,
       media_type, media_filename, banner_headline, banner_tagline,
       accent_color, is_active, entry_datetime
     FROM ${TABLE}
     WHERE ${ACTIVE_FILTER}
       AND is_active = 1
       AND CURDATE() >= start_date 
       AND CURDATE() <= end_date
     ORDER BY entry_datetime DESC`
  );
  return rows.map(parseJsonFields);
}

async function create(data) {
  const uid = newUid();
  const targetUidsJson = data.target_uids ? JSON.stringify(data.target_uids) : null;
  const tierRulesJson = data.tier_rules ? JSON.stringify(data.tier_rules) : null;
  const activeVal = (data.is_active === 0 || data.is_active === false || data.is_active === '0') ? 0 : 1;
  const showCatalogVal = (data.show_in_catalog === 0 || data.show_in_catalog === false || data.show_in_catalog === '0') ? 0 : 1;

  const pageIdVal = data.page_id ? Number(data.page_id) : 29;

  await pool.query(
    `INSERT INTO ${TABLE} (
       uid, title, badge_text, description, target_type, target_uids,
       discount_type, discount_value, min_qty, tier_rules,
       start_date, end_date, show_in_catalog, banner_position,
       media_type, media_filename, banner_headline, banner_tagline,
       accent_color, is_active, page_id, entry_datetime
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
    [
      uid,
      data.title.trim(),
      data.badge_text ? data.badge_text.trim() : 'OFFER',
      data.description ? data.description.trim() : null,
      data.target_type || 'all',
      targetUidsJson,
      data.discount_type || 'percentage',
      Number(data.discount_value || 0),
      Number(data.min_qty || 1),
      tierRulesJson,
      data.start_date,
      data.end_date,
      showCatalogVal,
      data.banner_position || 'both',
      data.media_type || 'dynamic_slideshow',
      data.media_filename || null,
      data.banner_headline ? data.banner_headline.trim() : null,
      data.banner_tagline ? data.banner_tagline.trim() : null,
      data.accent_color || '#f59e0b',
      activeVal,
      pageIdVal
    ]
  );
  return findByUid(uid);
}

async function edit(uid, data) {
  const targetUidsJson = data.target_uids ? JSON.stringify(data.target_uids) : null;
  const tierRulesJson = data.tier_rules ? JSON.stringify(data.tier_rules) : null;
  const activeVal = (data.is_active === 0 || data.is_active === false || data.is_active === '0') ? 0 : 1;
  const showCatalogVal = (data.show_in_catalog === 0 || data.show_in_catalog === false || data.show_in_catalog === '0') ? 0 : 1;
  const pageIdVal = data.page_id ? Number(data.page_id) : 29;

  return withTransaction(pool, async (conn) => {
    await markSuperseded(conn, TABLE, uid);
    await conn.query(
      `INSERT INTO ${TABLE} (
         uid, title, badge_text, description, target_type, target_uids,
         discount_type, discount_value, min_qty, tier_rules,
         start_date, end_date, show_in_catalog, banner_position,
         media_type, media_filename, banner_headline, banner_tagline,
         accent_color, is_active, page_id, entry_datetime
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
      [
        uid,
        data.title.trim(),
        data.badge_text ? data.badge_text.trim() : 'OFFER',
        data.description ? data.description.trim() : null,
        data.target_type || 'all',
        targetUidsJson,
        data.discount_type || 'percentage',
        Number(data.discount_value || 0),
        Number(data.min_qty || 1),
        tierRulesJson,
        data.start_date,
        data.end_date,
        showCatalogVal,
        data.banner_position || 'both',
        data.media_type || 'dynamic_slideshow',
        data.media_filename || null,
        data.banner_headline ? data.banner_headline.trim() : null,
        data.banner_tagline ? data.banner_tagline.trim() : null,
        data.accent_color || '#f59e0b',
        activeVal,
        pageIdVal
      ]
    );
    return findByUid(uid);
  });
}

async function softDelete(uid) {
  return markDeleted(pool, TABLE, uid);
}

async function toggleActive(uid, isActive) {
  const val = isActive ? 1 : 0;
  await pool.query(
    `UPDATE ${TABLE} SET is_active = ?, update_datetime = NOW() WHERE uid = ? AND ${ACTIVE_FILTER}`,
    [val, uid]
  );
  return findByUid(uid);
}

module.exports = {
  SORT_COLUMNS,
  list,
  findByUid,
  getActiveOffers,
  create,
  edit,
  softDelete,
  toggleActive
};
