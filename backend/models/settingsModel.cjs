const pool = require('../config/db.cjs');

const TABLE = 'app_settings';

/**
 * Fetch all application settings as a key-value object
 */
async function getSettings() {
  const [rows] = await pool.query(`SELECT setting_key, setting_value FROM ${TABLE}`);
  const settings = {};
  for (const r of rows) {
    settings[r.setting_key] = r.setting_value;
  }
  return settings;
}

/**
 * Fetch a single setting value
 */
async function getSetting(key, defaultValue = null) {
  const [rows] = await pool.query(
    `SELECT setting_value FROM ${TABLE} WHERE setting_key = ? LIMIT 1`,
    [key]
  );
  if (rows.length > 0 && rows[0].setting_value !== null) {
    return rows[0].setting_value;
  }
  return defaultValue;
}

/**
 * Save or update a single setting
 */
async function updateSetting(key, value, description = null) {
  await pool.query(
    `INSERT INTO ${TABLE} (setting_key, setting_value, description)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE 
       setting_value = VALUES(setting_value),
       description = COALESCE(VALUES(description), description),
       update_datetime = NOW()`,
    [key, value, description]
  );
  return { [key]: value };
}

/**
 * Update multiple settings at once
 */
async function updateSettings(settingsMap) {
  for (const [key, val] of Object.entries(settingsMap)) {
    await updateSetting(key, val);
  }
  return getSettings();
}

/**
 * Format a bill number according to current prefix setting.
 * If prefix is non-empty: `${prefix}${billNumber}` (e.g. `BILL-0037`)
 * If prefix is empty: `${billNumber}` (e.g. `0037`)
 */
async function formatBillNumber(billId, customPrefix = null) {
  const prefixVal = customPrefix !== null ? customPrefix : await getSetting('bill_prefix', 'BILL-');
  const prefix = (prefixVal ?? '').trim();
  const billNum = String(billId || 1).padStart(4, '0');
  return prefix ? `${prefix}${billNum}` : billNum;
}

module.exports = {
  getSettings,
  getSetting,
  updateSetting,
  updateSettings,
  formatBillNumber
};
