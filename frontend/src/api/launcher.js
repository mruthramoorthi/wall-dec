import request from './client.js';

/**
 * Record a page visit in the screen_visit_logs table
 */
export async function logScreenVisit(visitData) {
  return request('/launcher/visit', {
    method: 'POST',
    body: visitData
  });
}

/**
 * Retrieve launcher statistics (recents and frequently used screens) for a user
 */
export async function getLauncherStats(userUid = null) {
  const query = userUid ? `?user_uid=${encodeURIComponent(userUid)}` : '';
  return request(`/launcher/stats${query}`);
}

/**
 * Clear launcher history for a user
 */
export async function clearLauncherHistory(userUid = null) {
  return request('/launcher/clear', {
    method: 'POST',
    body: { user_uid: userUid }
  });
}
