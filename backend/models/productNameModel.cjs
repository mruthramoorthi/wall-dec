const pool = require('../config/db.cjs');
const { ACTIVE_FILTER, activeFilter, newUid, withTransaction, markSuperseded, markDeleted } = require('../utils/audit.cjs');

const TABLE = 'product_name_master';

const SORT_COLUMNS = {
  product_name: 'product_name',
  product_code: 'product_code',
  hsn_code: 'hsn_code',
  is_active: 'is_active',
  entry_datetime: 'entry_datetime'
};

async function list({ pageSize = 20, offset = 0, search = '', sortBy = 'product_name', sortDir = 'ASC', isActive = null } = {}) {
  const sortCol = SORT_COLUMNS[sortBy] || 'product_name';
  const orderDir = String(sortDir).toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

  const whereClauses = [ACTIVE_FILTER];
  const params = [];

  if (search && search.trim()) {
    const term = `%${search.trim()}%`;
    whereClauses.push('(product_name LIKE ? OR product_code LIKE ? OR hsn_code LIKE ? OR description LIKE ?)');
    params.push(term, term, term, term);
  }

  if (isActive !== null && isActive !== undefined && isActive !== '') {
    whereClauses.push('is_active = ?');
    params.push(isActive === true || isActive === '1' || isActive === 1 ? 1 : 0);
  }

  const whereSql = whereClauses.join(' AND ');

  const [rows] = await pool.query(
    `SELECT uid, product_name, product_code, hsn_code, description, is_active, entry_datetime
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

  return { rows, total: count };
}

async function listAllActive() {
  const [rows] = await pool.query(
    `SELECT uid, product_name, product_code, hsn_code, description, is_active
     FROM ${TABLE}
     WHERE ${ACTIVE_FILTER} AND is_active = 1
     ORDER BY product_name ASC`
  );
  return rows;
}

async function findByUid(uid) {
  const [rows] = await pool.query(
    `SELECT uid, product_name, product_code, hsn_code, description, is_active, entry_datetime
     FROM ${TABLE}
     WHERE uid = ? AND ${ACTIVE_FILTER}`,
    [uid]
  );
  return rows[0] || null;
}

async function findByName(name, excludeUid = null) {
  const params = [name.trim()];
  let sql = `SELECT uid, product_name FROM ${TABLE} WHERE LOWER(TRIM(product_name)) = LOWER(?) AND ${ACTIVE_FILTER}`;
  if (excludeUid) {
    sql += ' AND uid != ?';
    params.push(excludeUid);
  }
  const [rows] = await pool.query(sql, params);
  return rows[0] || null;
}

async function create({ product_name, product_code = '', hsn_code = '', description = '', is_active = 1, page_id = 27 }) {
  const uid = newUid();
  const activeVal = (is_active === 0 || is_active === false || is_active === '0') ? 0 : 1;
  const pageIdVal = page_id ? Number(page_id) : 27;
  await pool.query(
    `INSERT INTO ${TABLE} (uid, product_name, product_code, hsn_code, description, is_active, page_id, entry_datetime)
     VALUES (?, ?, ?, ?, ?, ?, ?, NOW())`,
    [uid, product_name.trim(), product_code ? product_code.trim() : null, hsn_code ? hsn_code.trim() : null, description ? description.trim() : null, activeVal, pageIdVal]
  );
  return findByUid(uid);
}

async function edit(uid, { product_name, product_code = '', hsn_code = '', description = '', is_active = 1, page_id = 27 }) {
  const activeVal = (is_active === 0 || is_active === false || is_active === '0') ? 0 : 1;
  const pageIdVal = page_id ? Number(page_id) : 27;
  return withTransaction(pool, async (conn) => {
    await markSuperseded(conn, TABLE, uid);
    await conn.query(
      `INSERT INTO ${TABLE} (uid, product_name, product_code, hsn_code, description, is_active, page_id, entry_datetime)
       VALUES (?, ?, ?, ?, ?, ?, ?, NOW())`,
      [uid, product_name.trim(), product_code ? product_code.trim() : null, hsn_code ? hsn_code.trim() : null, description ? description.trim() : null, activeVal, pageIdVal]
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
  findByName,
  create,
  edit,
  softDelete,
  SORT_COLUMNS
};
