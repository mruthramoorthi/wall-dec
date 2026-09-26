const pool = require('../config/db.cjs');

const TABLE = 'screen_visit_logs';

/**
 * Log a user's entrance to a screen/page
 */
async function logVisit({ userUid = null, userName = null, screenKey, routePath, screenName, category = null }) {
  if (!screenKey || !routePath || !screenName) {
    throw new Error('screenKey, routePath, and screenName are required to log visit');
  }

  const [res] = await pool.query(
    `INSERT INTO ${TABLE} (user_uid, user_name, screen_key, route_path, screen_name, category, visit_datetime)
     VALUES (?, ?, ?, ?, ?, ?, NOW())`,
    [userUid, userName, screenKey, routePath, screenName, category]
  );

  return { id: res.insertId, screenKey, visit_datetime: new Date() };
}

/**
 * Get launcher statistics (Recents and Frequently Used pages) for a user
 */
async function getLauncherStats(userUid = null) {
  const uid = userUid || null;

  // 1. Recents: Most recent distinct screens visited by the user
  const [recents] = await pool.query(
    `SELECT screen_key, route_path, screen_name, category,
            MAX(visit_datetime) AS last_visited,
            COUNT(*) AS visit_count
     FROM ${TABLE}
     WHERE (? IS NULL OR user_uid = ?)
     GROUP BY screen_key, route_path, screen_name, category
     ORDER BY last_visited DESC
     LIMIT 8`,
    [uid, uid]
  );

  // 2. Frequently Used: Screens with highest visit count
  const [frequentlyUsed] = await pool.query(
    `SELECT screen_key, route_path, screen_name, category,
            COUNT(*) AS visit_count,
            MAX(visit_datetime) AS last_visited
     FROM ${TABLE}
     WHERE (? IS NULL OR user_uid = ?)
     GROUP BY screen_key, route_path, screen_name, category
     ORDER BY visit_count DESC, last_visited DESC
     LIMIT 8`,
    [uid, uid]
  );

  return {
    recents: recents.map(r => ({
      ...r,
      visit_count: Number(r.visit_count)
    })),
    frequently_used: frequentlyUsed.map(r => ({
      ...r,
      visit_count: Number(r.visit_count)
    }))
  };
}

/**
 * Clear history for a user (optional utility)
 */
async function clearUserHistory(userUid) {
  if (!userUid) return { cleared: 0 };
  const [res] = await pool.query(
    `DELETE FROM ${TABLE} WHERE user_uid = ?`,
    [userUid]
  );
  return { cleared: res.affectedRows };
}

module.exports = {
  logVisit,
  getLauncherStats,
  clearUserHistory
};
