const pool = require('../config/db.cjs');
const { ACTIVE_FILTER, activeFilter, newUid, withTransaction, markSuperseded, markDeleted } = require('../utils/audit.cjs');

const TABLE = 'design_name_master';
const PRODUCT_TABLE = 'product_name_master';

const SORT_COLUMNS = {
  design_name: 'd.design_name',
  design_code: 'd.design_code',
  product_name: 'p.product_name',
  color_tone: 'd.color_tone',
  is_active: 'd.is_active',
  entry_datetime: 'd.entry_datetime'
};

async function list({ pageSize = 20, offset = 0, search = '', sortBy = 'design_name', sortDir = 'ASC', productNameUid = null, isActive = null } = {}) {
  const sortCol = SORT_COLUMNS[sortBy] || 'd.design_name';
  const orderDir = String(sortDir).toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

  const whereClauses = [activeFilter('d')];
  const params = [];

  if (search && search.trim()) {
    const term = `%${search.trim()}%`;
    whereClauses.push('(d.design_name LIKE ? OR d.design_code LIKE ? OR d.color_tone LIKE ? OR p.product_name LIKE ? OR d.description LIKE ?)');
    params.push(term, term, term, term, term);
  }

  if (productNameUid && productNameUid.trim()) {
    whereClauses.push('d.product_name_uid = ?');
    params.push(productNameUid.trim());
  }

  if (isActive !== null && isActive !== undefined && isActive !== '') {
    whereClauses.push('d.is_active = ?');
    params.push(isActive === true || isActive === '1' || isActive === 1 ? 1 : 0);
  }

  const whereSql = whereClauses.join(' AND ');

  const [rows] = await pool.query(
    `SELECT 
       d.uid, 
       d.product_name_uid, 
       p.product_name, 
       p.product_code, 
       d.design_name, 
       d.design_code, 
       d.color_tone, 
       d.description, 
       d.is_active, 
       d.entry_datetime
     FROM ${TABLE} d
     LEFT JOIN ${PRODUCT_TABLE} p ON p.uid = d.product_name_uid AND p.update_datetime IS NULL AND p.delete_datetime IS NULL
     WHERE ${whereSql}
     ORDER BY ${sortCol} ${orderDir}
     LIMIT ? OFFSET ?`,
    [...params, Number(pageSize), Number(offset)]
  );

  const [[{ count }]] = await pool.query(
    `SELECT COUNT(*) AS count 
     FROM ${TABLE} d
     LEFT JOIN ${PRODUCT_TABLE} p ON p.uid = d.product_name_uid AND p.update_datetime IS NULL AND p.delete_datetime IS NULL
     WHERE ${whereSql}`,
    params
  );

  return { rows, total: count };
}

async function listAllActive(productNameUid = null) {
  let whereSql = `${activeFilter('d')} AND d.is_active = 1`;
  const params = [];

  if (productNameUid && productNameUid.trim()) {
    whereSql += ' AND d.product_name_uid = ?';
    params.push(productNameUid.trim());
  }

  const [rows] = await pool.query(
    `SELECT 
       d.uid, 
       d.product_name_uid, 
       p.product_name, 
       p.product_code, 
       d.design_name, 
       d.design_code, 
       d.color_tone, 
       d.description, 
       d.is_active
     FROM ${TABLE} d
     LEFT JOIN ${PRODUCT_TABLE} p ON p.uid = d.product_name_uid AND p.update_datetime IS NULL AND p.delete_datetime IS NULL
     WHERE ${whereSql}
     ORDER BY d.design_name ASC`,
    params
  );
  return rows;
}

async function findByUid(uid) {
  const [rows] = await pool.query(
    `SELECT 
       d.uid, 
       d.product_name_uid, 
       p.product_name, 
       p.product_code, 
       d.design_name, 
       d.design_code, 
       d.color_tone, 
       d.description, 
       d.is_active, 
       d.entry_datetime
     FROM ${TABLE} d
     LEFT JOIN ${PRODUCT_TABLE} p ON p.uid = d.product_name_uid AND p.update_datetime IS NULL AND p.delete_datetime IS NULL
     WHERE d.uid = ? AND ${activeFilter('d')}`,
    [uid]
  );
  return rows[0] || null;
}

async function findByNameAndProduct(name, productNameUid, excludeUid = null) {
  const params = [name.trim(), productNameUid];
  let sql = `SELECT uid, design_name FROM ${TABLE} 
             WHERE LOWER(TRIM(design_name)) = LOWER(?) 
               AND product_name_uid = ? 
               AND ${ACTIVE_FILTER}`;
  if (excludeUid) {
    sql += ' AND uid != ?';
    params.push(excludeUid);
  }
  const [rows] = await pool.query(sql, params);
  return rows[0] || null;
}

async function create({ product_name_uid, design_name, design_code = '', color_tone = '', description = '', is_active = 1, page_id = 28 }) {
  const uid = newUid();
  const activeVal = (is_active === 0 || is_active === false || is_active === '0') ? 0 : 1;
  const pageIdVal = page_id ? Number(page_id) : 28;
  await pool.query(
    `INSERT INTO ${TABLE} (uid, product_name_uid, design_name, design_code, color_tone, description, is_active, page_id, entry_datetime)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
    [
      uid, 
      product_name_uid, 
      design_name.trim(), 
      design_code ? design_code.trim() : null, 
      color_tone ? color_tone.trim() : null, 
      description ? description.trim() : null, 
      activeVal,
      pageIdVal
    ]
  );
  return findByUid(uid);
}

async function edit(uid, { product_name_uid, design_name, design_code = '', color_tone = '', description = '', is_active = 1, page_id = 28 }) {
  const activeVal = (is_active === 0 || is_active === false || is_active === '0') ? 0 : 1;
  const pageIdVal = page_id ? Number(page_id) : 28;
  return withTransaction(pool, async (conn) => {
    await markSuperseded(conn, TABLE, uid);
    await conn.query(
      `INSERT INTO ${TABLE} (uid, product_name_uid, design_name, design_code, color_tone, description, is_active, page_id, entry_datetime)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
      [
        uid, 
        product_name_uid, 
        design_name.trim(), 
        design_code ? design_code.trim() : null, 
        color_tone ? color_tone.trim() : null, 
        description ? description.trim() : null, 
        activeVal,
        pageIdVal
      ]
    );
  }).then(() => findByUid(uid));
}

async function softDelete(uid) {
  return markDeleted(pool, TABLE, uid);
}

module.exports = {
  list,
  listAllActive,
  findByUid,
  findByNameAndProduct,
  create,
  edit,
  softDelete,
  SORT_COLUMNS
};
