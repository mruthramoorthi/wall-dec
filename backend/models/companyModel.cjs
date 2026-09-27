const pool = require('../config/db.cjs');
const { ACTIVE_FILTER, newUid, withTransaction, markSuperseded } = require('../utils/audit.cjs');

const TABLE = 'company_master';

async function get() {
  const [rows] = await pool.query(
    `SELECT uid, company_name, mobile_number, email, website, address, pincode, state, city, area,
            logo_filename, is_gst_registered, gstin, cgst_percent, sgst_percent, igst_percent,
            smtp_host, smtp_port, smtp_user, smtp_pass, smtp_from_name,
            whatsapp_source_mobile, whatsapp_dest_mobile,
            is_whatsapp_enabled, whatsapp_alert_last_sent, whatsapp_disconnect_email_sent,
            powered_by_name, powered_by_logo, powered_by_url, software_version, copyright_text, privacy_policy, terms_and_conditions,
            entry_datetime
     FROM ${TABLE}
     WHERE ${ACTIVE_FILTER}
     ORDER BY entry_datetime ASC LIMIT 1`
  );
  return rows[0] || null;
}

async function upsert(data) {
  const existing = await get();

  const isEnabled = data.is_whatsapp_enabled !== undefined
    ? (data.is_whatsapp_enabled ? 1 : 0)
    : (existing?.is_whatsapp_enabled !== undefined ? existing.is_whatsapp_enabled : 1);

  const fields = {
    company_name: data.company_name?.trim() || '',
    mobile_number: (data.mobile_number || '').trim(),
    email: data.email ? data.email.trim() : null,
    website: data.website ? data.website.trim() : null,
    address: (data.address || '').trim(),
    pincode: (data.pincode || '').trim(),
    state: (data.state || '').trim(),
    city: (data.city || '').trim(),
    area: (data.area || '').trim(),
    logo_filename: data.logo_filename || (existing?.logo_filename || null),
    is_gst_registered: data.is_gst_registered ? 1 : 0,
    gstin: data.is_gst_registered && data.gstin ? data.gstin.trim().toUpperCase() : null,
    cgst_percent: data.is_gst_registered ? Math.min(100, Math.max(0, Number(data.cgst_percent || 0))) : 0,
    sgst_percent: data.is_gst_registered ? Math.min(100, Math.max(0, Number(data.sgst_percent || 0))) : 0,
    igst_percent: data.is_gst_registered ? Math.min(100, Math.max(0, Number(data.igst_percent || 0))) : 0,
    smtp_host: data.smtp_host ? data.smtp_host.trim() : null,
    smtp_port: data.smtp_port ? Number(data.smtp_port) : 587,
    smtp_user: data.smtp_user ? data.smtp_user.trim() : null,
    smtp_pass: data.smtp_pass ? data.smtp_pass.trim() : (existing?.smtp_pass || null),
    smtp_from_name: data.smtp_from_name ? data.smtp_from_name.trim() : null,
    whatsapp_source_mobile: data.whatsapp_source_mobile ? data.whatsapp_source_mobile.trim() : null,
    whatsapp_dest_mobile: data.whatsapp_dest_mobile ? data.whatsapp_dest_mobile.trim() : null,
    is_whatsapp_enabled: isEnabled,
    powered_by_name: data.powered_by_name ? data.powered_by_name.trim() : (existing?.powered_by_name || 'RUDS'),
    powered_by_logo: data.powered_by_logo || (existing?.powered_by_logo || null),
    powered_by_url: data.powered_by_url != null ? data.powered_by_url.trim() : (existing?.powered_by_url || ''),
    software_version: data.software_version ? data.software_version.trim() : (existing?.software_version || 'v1.0.0'),
    copyright_text: data.copyright_text != null ? data.copyright_text.trim() : (existing?.copyright_text || ''),
    privacy_policy: data.privacy_policy != null ? data.privacy_policy : (existing?.privacy_policy || null),
    terms_and_conditions: data.terms_and_conditions != null ? data.terms_and_conditions : (existing?.terms_and_conditions || null),
  };

  const pageIdVal = data.page_id ? Number(data.page_id) : 1;

  if (existing) {
    await withTransaction(pool, async (conn) => {
      await markSuperseded(conn, TABLE, existing.uid);
      await conn.query(
        `INSERT INTO ${TABLE}
         (uid, company_name, mobile_number, email, website, address, pincode, state, city, area,
          logo_filename, is_gst_registered, gstin, cgst_percent, sgst_percent, igst_percent,
          smtp_host, smtp_port, smtp_user, smtp_pass, smtp_from_name,
          whatsapp_source_mobile, whatsapp_dest_mobile, is_whatsapp_enabled,
          powered_by_name, powered_by_logo, powered_by_url, software_version, copyright_text, privacy_policy, terms_and_conditions,
          whatsapp_alert_last_sent, whatsapp_disconnect_email_sent, page_id, entry_datetime)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,NOW())`,
        [
          existing.uid,
          ...Object.values(fields),
          existing.whatsapp_alert_last_sent || null,
          existing.whatsapp_disconnect_email_sent || 0,
          pageIdVal
        ]
      );
    });
  } else {
    const uid = newUid();
    await pool.query(
      `INSERT INTO ${TABLE}
       (uid, company_name, mobile_number, email, website, address, pincode, state, city, area,
        logo_filename, is_gst_registered, gstin, cgst_percent, sgst_percent, igst_percent,
        smtp_host, smtp_port, smtp_user, smtp_pass, smtp_from_name,
        whatsapp_source_mobile, whatsapp_dest_mobile, is_whatsapp_enabled,
        powered_by_name, powered_by_logo, powered_by_url, software_version, copyright_text, privacy_policy, terms_and_conditions,
        page_id, entry_datetime)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,NOW())`,
      [uid, ...Object.values(fields), pageIdVal]
    );
  }
  return get();
}

async function updateWhatsappToggle(enabled) {
  const existing = await get();
  if (!existing) return null;

  const flagVal = enabled ? 1 : 0;
  await pool.query(
    `UPDATE ${TABLE} SET is_whatsapp_enabled = ? WHERE uid = ? AND ${ACTIVE_FILTER}`,
    [flagVal, existing.uid]
  );
  return get();
}

async function updateWhatsappAlertTimestamps({ lastSent, disconnectSent }) {
  const existing = await get();
  if (!existing) return null;

  const updates = [];
  const params = [];

  if (lastSent !== undefined) {
    updates.push('whatsapp_alert_last_sent = ?');
    params.push(lastSent);
  }
  if (disconnectSent !== undefined) {
    updates.push('whatsapp_disconnect_email_sent = ?');
    params.push(disconnectSent ? 1 : 0);
  }

  if (updates.length > 0) {
    await pool.query(
      `UPDATE ${TABLE} SET ${updates.join(', ')} WHERE uid = ? AND ${ACTIVE_FILTER}`,
      [...params, existing.uid]
    );
  }
  return get();
}

module.exports = {
  get,
  upsert,
  updateWhatsappToggle,
  updateWhatsappAlertTimestamps
};
