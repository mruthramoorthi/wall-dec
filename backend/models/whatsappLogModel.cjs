const pool = require('../config/db.cjs');
const crypto = require('crypto');

const TABLE = 'whatsapp_message_logs';

/**
 * Log a WhatsApp message attempt (success or failure)
 */
async function logMessage({
  source_mobile,
  dest_mobile,
  message_type = 'text',
  message_text = null,
  media_url = null,
  status = 'SENT',
  whatsapp_message_id = null,
  error_message = null,
}) {
  const uid = crypto.randomUUID();
  const sql = `
    INSERT INTO ${TABLE}
      (uid, source_mobile, dest_mobile, message_type, message_text, media_url, status, whatsapp_message_id, error_message, entry_datetime)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
  `;
  const params = [
    uid,
    String(source_mobile || '').trim(),
    String(dest_mobile || '').trim(),
    message_type,
    message_text,
    media_url,
    status,
    whatsapp_message_id,
    error_message,
  ];

  try {
    const [result] = await pool.query(sql, params);
    return { id: result.insertId, uid, status };
  } catch (err) {
    console.error('Failed to insert whatsapp_message_log:', err);
    return null;
  }
}

/**
 * Get paginated message logs with optional search and filters
 */
async function getLogs({
  page = 1,
  limit = 20,
  search = '',
  status = '',
  message_type = '',
} = {}) {
  const offset = Math.max(0, (Number(page) - 1) * Number(limit));
  const conditions = [];
  const params = [];

  if (search && search.trim()) {
    conditions.push('(dest_mobile LIKE ? OR source_mobile LIKE ? OR message_text LIKE ?)');
    const q = `%${search.trim()}%`;
    params.push(q, q, q);
  }

  if (status && status.trim()) {
    const s = status.trim().toUpperCase();
    if (s === 'RETRIED') {
      conditions.push('is_retried = 1');
    } else {
      conditions.push('status = ?');
      params.push(s);
      conditions.push('(is_retried = 0 OR is_retried IS NULL)');
    }
  } else {
    // Default (All Statuses): DO NOT show retried old records!
    conditions.push('(is_retried = 0 OR is_retried IS NULL)');
  }

  if (message_type && message_type.trim()) {
    conditions.push('message_type = ?');
    params.push(message_type.trim());
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  // Get total count
  const [countRows] = await pool.query(
    `SELECT COUNT(*) as total FROM ${TABLE} ${whereClause}`,
    params
  );
  const total = countRows[0]?.total || 0;

  // Get paginated rows
  const [rows] = await pool.query(
    `SELECT id, uid, source_mobile, dest_mobile, message_type, message_text, media_url,
            status, whatsapp_message_id, is_retried, error_message, entry_datetime
     FROM ${TABLE}
     ${whereClause}
     ORDER BY entry_datetime DESC
     LIMIT ? OFFSET ?`,
    [...params, Number(limit), offset]
  );

  return {
    logs: rows,
    total,
    page: Number(page),
    limit: Number(limit),
    totalPages: Math.ceil(total / Number(limit)) || 1,
  };
}

/**
 * Get message statistics (total, sent, failed, today's count)
 */
async function getStats() {
  const [rows] = await pool.query(`
    SELECT 
      COUNT(*) AS total,
      SUM(CASE WHEN status = 'SENT' OR status = 'DELIVERED' THEN 1 ELSE 0 END) AS sent_count,
      SUM(CASE WHEN status = 'FAILED' AND (is_retried = 0 OR is_retried IS NULL) THEN 1 ELSE 0 END) AS failed_count,
      SUM(CASE WHEN DATE(entry_datetime) = CURDATE() THEN 1 ELSE 0 END) AS today_count
    FROM ${TABLE}
    WHERE (is_retried = 0 OR is_retried IS NULL)
  `);

  const stat = rows[0] || {};
  return {
    total: Number(stat.total || 0),
    sent: Number(stat.sent_count || 0),
    failed: Number(stat.failed_count || 0),
    today: Number(stat.today_count || 0),
  };
}

/**
 * Get a single log entry by ID
 */
async function getById(id) {
  const [rows] = await pool.query(`SELECT * FROM ${TABLE} WHERE id = ? LIMIT 1`, [id]);
  return rows[0] || null;
}

async function deleteLog(id) {
  const [result] = await pool.query(`DELETE FROM ${TABLE} WHERE id = ?`, [id]);
  return result.affectedRows > 0;
}

async function clearAllLogs() {
  const [result] = await pool.query(`DELETE FROM ${TABLE}`);
  return result.affectedRows;
}

/**
 * Mark an existing failed log record as retried.
 * Retains the original failure record in the database for auditing without deleting it.
 */
async function markAsRetried(id) {
  const [result] = await pool.query(
    `UPDATE ${TABLE}
     SET is_retried = 1
     WHERE id = ?`,
    [id]
  );
  return result.affectedRows > 0;
}

/**
 * Update an existing failed log row to SENT upon successful retry
 * Updates the flag in-place so it no longer shows as failed, preserving full audit history!
 */
async function updateLogSuccess(id, whatsapp_message_id) {
  const [result] = await pool.query(
    `UPDATE ${TABLE}
     SET status = 'SENT',
         whatsapp_message_id = ?,
         is_retried = 1,
         error_message = NULL,
         entry_datetime = NOW()
     WHERE id = ?`,
    [whatsapp_message_id, id]
  );
  return result.affectedRows > 0;
}

/**
 * Update an existing log row with latest error upon failed retry
 */
async function updateLogFailure(id, error_message) {
  const [result] = await pool.query(
    `UPDATE ${TABLE}
     SET status = 'FAILED',
         error_message = ?,
         entry_datetime = NOW()
     WHERE id = ?`,
    [error_message, id]
  );
  return result.affectedRows > 0;
}

/**
 * Historical transaction preservation - NEVER delete transaction logs!
 */
async function resolveFailedLogs(dest_mobile, message_text = null) {
  // Retain all historical records for auditing. Deletion disabled as per requirement.
  return 0;
}

module.exports = {
  logMessage,
  getLogs,
  getStats,
  getById,
  deleteLog,
  clearAllLogs,
  markAsRetried,
  updateLogSuccess,
  updateLogFailure,
  resolveFailedLogs,
};
