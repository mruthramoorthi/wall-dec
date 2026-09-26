const pool = require('../config/db.cjs');
const { ACTIVE_FILTER, activeFilter, newUid } = require('../utils/audit.cjs');

const SCREEN_TABLE = 'screen_master';
const PERMISSION_TABLE = 'role_screen_permissions';

const DEFAULT_ROLES = ['Admin', 'Manager', 'Billing Staff', 'Store Keeper', 'Accountant'];

/**
 * Get all screens (for management UI)
 */
/**
 * Get all screens (for management UI)
 */
async function getAllScreens(includeHidden = true) {
  let where = 'delete_datetime IS NULL';
  if (!includeHidden) {
    where += " AND screen_key != 'global_screens'";
  }
  const [screens] = await pool.query(
    `SELECT id, uid, screen_key, screen_name, icon, route_path, category, display_order, is_active, is_admin_only, entry_datetime
     FROM ${SCREEN_TABLE}
     WHERE ${where}
     ORDER BY display_order ASC, id ASC`
  );
  return screens;
}

/**
 * Get active screens only (excluding super-user exclusive screens for normal active listings)
 */
async function getActiveScreens() {
  const [screens] = await pool.query(
    `SELECT id, uid, screen_key, screen_name, icon, route_path, category, display_order, is_active, is_admin_only
     FROM ${SCREEN_TABLE}
     WHERE is_active = 1 AND screen_key != 'global_screens' AND delete_datetime IS NULL
     ORDER BY display_order ASC, id ASC`
  );
  return screens;
}

/**
 * Toggle screen active state
 */
async function toggleScreenActive(screenKey, isActive) {
  await pool.query(
    `UPDATE ${SCREEN_TABLE}
     SET is_active = ?, update_datetime = NOW()
     WHERE screen_key = ? AND delete_datetime IS NULL`,
    [isActive ? 1 : 0, screenKey]
  );
  return { screen_key: screenKey, is_active: Boolean(isActive) };
}

/**
 * Get all available roles in the system (excluding hidden Super User role)
 */
async function getAvailableRoles() {
  const [roleMasterRows] = await pool.query(
    `SELECT role_name FROM role_master 
     WHERE delete_datetime IS NULL AND role_name != 'Super User'
     ORDER BY is_system DESC, role_name ASC`
  );

  const set = new Set([
    'Admin',
    ...roleMasterRows.map(r => r.role_name)
  ]);

  return Array.from(set).filter(Boolean);
}

/**
 * Default feature permissions for a screen
 */
function getDefaultPermissions(isAdmin = false) {
  return {
    screen_access: true,
    can_view: true,
    view_condition: false,
    view_days: 0,
    view_time: '00:00:00',
    can_edit: true,
    edit_condition: false,
    edit_days: 0,
    edit_time: '00:00:00',
    can_delete: true,
    delete_condition: false,
    delete_days: 0,
    delete_time: '00:00:00',
    can_print: true,
    print_condition: false,
    print_days: 0,
    print_time: '00:00:00',
    can_date_change: true,
    date_change_condition: false,
    date_change_days: 0,
    date_change_time: '00:00:00'
  };
}

/**
 * Get complete permissions matrix (Roles x Screens)
 */
async function getPermissionsMatrix() {
  const screens = await getActiveScreens(); // Only allowed / active screens
  const roles = await getAvailableRoles();
  const [perms] = await pool.query(
    `SELECT role_name, screen_key, 
            COALESCE(screen_access, 1) AS screen_access,
            can_view, view_condition, view_days, view_time,
            can_edit, edit_condition, edit_days, edit_time,
            can_delete, delete_condition, delete_days, delete_time,
            can_print, print_condition, print_days, print_time,
            can_date_change, date_change_condition, date_change_days, date_change_time
     FROM ${PERMISSION_TABLE}`
  );

  const permMap = {};
  const detailedMap = {};

  // Initialize for all roles
  for (const role of roles) {
    permMap[role] = {};
    detailedMap[role] = {};
    const isAdmin = role === 'Admin';

    for (const s of screens) {
      permMap[role][s.screen_key] = isAdmin ? true : false;
      detailedMap[role][s.screen_key] = getDefaultPermissions(isAdmin);
      if (!isAdmin) {
        detailedMap[role][s.screen_key].can_view = false;
      }
    }
  }

  // Populate from DB rows
  for (const p of perms) {
    if (!permMap[p.role_name]) permMap[p.role_name] = {};
    if (!detailedMap[p.role_name]) detailedMap[p.role_name] = {};

    const isAdmin = p.role_name === 'Admin';
    permMap[p.role_name][p.screen_key] = isAdmin ? true : Boolean(p.screen_access);

    detailedMap[p.role_name][p.screen_key] = {
      screen_access: isAdmin ? true : Boolean(p.screen_access),
      can_view: isAdmin ? true : Boolean(p.can_view),
      view_condition: isAdmin ? false : Boolean(p.view_condition),
      view_days: isAdmin ? 0 : (Number(p.view_days) || 0),
      view_time: isAdmin ? '00:00:00' : (p.view_time || '00:00:00'),

      can_edit: isAdmin ? true : Boolean(p.can_edit),
      edit_condition: isAdmin ? false : Boolean(p.edit_condition),
      edit_days: isAdmin ? 0 : (Number(p.edit_days) || 0),
      edit_time: isAdmin ? '00:00:00' : (p.edit_time || '00:00:00'),

      can_delete: isAdmin ? true : Boolean(p.can_delete),
      delete_condition: isAdmin ? false : Boolean(p.delete_condition),
      delete_days: isAdmin ? 0 : (Number(p.delete_days) || 0),
      delete_time: isAdmin ? '00:00:00' : (p.delete_time || '00:00:00'),

      can_print: isAdmin ? true : Boolean(p.can_print),
      print_condition: isAdmin ? false : Boolean(p.print_condition),
      print_days: isAdmin ? 0 : (Number(p.print_days) || 0),
      print_time: isAdmin ? '00:00:00' : (p.print_time || '00:00:00'),

      can_date_change: isAdmin ? true : Boolean(p.can_date_change),
      date_change_condition: isAdmin ? false : Boolean(p.date_change_condition),
      date_change_days: isAdmin ? 0 : (Number(p.date_change_days) || 0),
      date_change_time: isAdmin ? '00:00:00' : (p.date_change_time || '00:00:00')
    };
  }

  // Ensure Admin always has full access
  if (!permMap['Admin']) permMap['Admin'] = {};
  if (!detailedMap['Admin']) detailedMap['Admin'] = {};
  for (const s of screens) {
    permMap['Admin'][s.screen_key] = true;
    detailedMap['Admin'][s.screen_key] = getDefaultPermissions(true);
  }

  return {
    screens,
    roles,
    matrix: permMap,
    detailedMatrix: detailedMap
  };
}

/**
 * Save updated permissions matrix (supports both simple matrix and granular detailed matrix)
 */
async function savePermissionsMatrix(matrix, detailedMatrix = null) {
  // If detailedMatrix provided, use it. Otherwise inspect matrix values.
  const payload = detailedMatrix || matrix;

  for (const [role, screenPerms] of Object.entries(payload)) {
    if (!role || role === 'Super User') continue; // Never tamper with Super User
    const isAdmin = role === 'Admin';

    for (const [screenKey, permVal] of Object.entries(screenPerms)) {
      if (screenKey === 'global_screens') continue; // Never assign global_screens via role matrix

      let screen_access = 1;
      let can_view = 1;
      let view_condition = 0;
      let view_days = 0;
      let view_time = '00:00:00';

      let can_edit = 1;
      let edit_condition = 0;
      let edit_days = 0;
      let edit_time = '00:00:00';

      let can_delete = 1;
      let delete_condition = 0;
      let delete_days = 0;
      let delete_time = '00:00:00';

      let can_print = 1;
      let print_condition = 0;
      let print_days = 0;
      let print_time = '00:00:00';

      let can_date_change = 1;
      let date_change_condition = 0;
      let date_change_days = 0;
      let date_change_time = '00:00:00';

      if (!isAdmin) {
        if (typeof permVal === 'boolean') {
          screen_access = permVal ? 1 : 0;
          can_view = permVal ? 1 : 0;
        } else if (typeof permVal === 'object' && permVal !== null) {
          if (permVal.screen_access !== undefined) {
            screen_access = permVal.screen_access ? 1 : 0;
          } else if (matrix && matrix[role] && matrix[role][screenKey] !== undefined) {
            screen_access = matrix[role][screenKey] ? 1 : 0;
          } else {
            screen_access = 1;
          }

          can_view = permVal.can_view !== undefined ? (permVal.can_view ? 1 : 0) : 1;
          view_condition = permVal.view_condition ? 1 : 0;
          view_days = Number(permVal.view_days) || 0;
          view_time = permVal.view_time || '00:00:00';

          can_edit = permVal.can_edit !== undefined ? (permVal.can_edit ? 1 : 0) : 1;
          edit_condition = permVal.edit_condition ? 1 : 0;
          edit_days = Number(permVal.edit_days) || 0;
          edit_time = permVal.edit_time || '00:00:00';

          can_delete = permVal.can_delete !== undefined ? (permVal.can_delete ? 1 : 0) : 1;
          delete_condition = permVal.delete_condition ? 1 : 0;
          delete_days = Number(permVal.delete_days) || 0;
          delete_time = permVal.delete_time || '00:00:00';

          can_print = permVal.can_print !== undefined ? (permVal.can_print ? 1 : 0) : 1;
          print_condition = permVal.print_condition ? 1 : 0;
          print_days = Number(permVal.print_days) || 0;
          print_time = permVal.print_time || '00:00:00';

          can_date_change = permVal.can_date_change !== undefined ? (permVal.can_date_change ? 1 : 0) : 1;
          date_change_condition = permVal.date_change_condition ? 1 : 0;
          date_change_days = Number(permVal.date_change_days) || 0;
          date_change_time = permVal.date_change_time || '00:00:00';
        }
      }

      await pool.query(
        `INSERT INTO ${PERMISSION_TABLE} (
           role_name, screen_key, screen_access,
           can_view, view_condition, view_days, view_time,
           can_edit, edit_condition, edit_days, edit_time,
           can_delete, delete_condition, delete_days, delete_time,
           can_print, print_condition, print_days, print_time,
           can_date_change, date_change_condition, date_change_days, date_change_time,
           entry_datetime
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
         ON DUPLICATE KEY UPDATE 
           screen_access = VALUES(screen_access),
           can_view = VALUES(can_view),
           view_condition = VALUES(view_condition),
           view_days = VALUES(view_days),
           view_time = VALUES(view_time),
           can_edit = VALUES(can_edit),
           edit_condition = VALUES(edit_condition),
           edit_days = VALUES(edit_days),
           edit_time = VALUES(edit_time),
           can_delete = VALUES(can_delete),
           delete_condition = VALUES(delete_condition),
           delete_days = VALUES(delete_days),
           delete_time = VALUES(delete_time),
           can_print = VALUES(can_print),
           print_condition = VALUES(print_condition),
           print_days = VALUES(print_days),
           print_time = VALUES(print_time),
           can_date_change = VALUES(can_date_change),
           date_change_condition = VALUES(date_change_condition),
           date_change_days = VALUES(date_change_days),
           date_change_time = VALUES(date_change_time),
           update_datetime = NOW()`,
        [
          role, screenKey, screen_access,
          can_view, view_condition, view_days, view_time,
          can_edit, edit_condition, edit_days, edit_time,
          can_delete, delete_condition, delete_days, delete_time,
          can_print, print_condition, print_days, print_time,
          can_date_change, date_change_condition, date_change_days, date_change_time
        ]
      );
    }
  }
  return getPermissionsMatrix();
}

/**
 * Get permitted active screens for a specific user with detailed action permissions
 */
async function getUserAllowedScreens(userUid) {
  let role = 'Admin';
  if (userUid) {
    const [[user]] = await pool.query(
      `SELECT role_position FROM user_master WHERE uid = ? AND delete_datetime IS NULL`,
      [userUid]
    );
    if (user && user.role_position) {
      role = user.role_position;
    }
  }

  // 1. Super User has unrestricted access to ALL screens (including global_screens)
  if (role === 'Super User') {
    const [allScreens] = await pool.query(
      `SELECT id, uid, screen_key, screen_name, icon, route_path, category, display_order, is_admin_only
       FROM ${SCREEN_TABLE}
       WHERE delete_datetime IS NULL
       ORDER BY display_order ASC, id ASC`
    );
    return allScreens.map(s => {
      const perms = getDefaultPermissions(true);
      return {
        ...s,
        ...perms,
        permissions: perms
      };
    });
  }

  // 2. If Admin, return all active screens except global_screens with full rights
  if (role === 'Admin') {
    const screens = await getActiveScreens();
    return screens.map(s => {
      const perms = getDefaultPermissions(true);
      return {
        ...s,
        ...perms,
        permissions: perms
      };
    });
  }

  // 3. Otherwise, return screens that are BOTH globally active AND permitted for this role (excluding global_screens)
  const [screens] = await pool.query(
    `SELECT sm.id, sm.uid, sm.screen_key, sm.screen_name, sm.icon, sm.route_path, sm.category, sm.display_order, sm.is_admin_only,
            rsp.screen_access,
            rsp.can_view, rsp.view_condition, rsp.view_days, rsp.view_time,
            rsp.can_edit, rsp.edit_condition, rsp.edit_days, rsp.edit_time,
            rsp.can_delete, rsp.delete_condition, rsp.delete_days, rsp.delete_time,
            rsp.can_print, rsp.print_condition, rsp.print_days, rsp.print_time,
            rsp.can_date_change, rsp.date_change_condition, rsp.date_change_days, rsp.date_change_time
     FROM ${SCREEN_TABLE} sm
     JOIN ${PERMISSION_TABLE} rsp ON rsp.screen_key = sm.screen_key AND rsp.role_name = ? AND COALESCE(rsp.screen_access, 1) = 1
     WHERE sm.is_active = 1 AND sm.screen_key != 'global_screens' AND sm.delete_datetime IS NULL
     ORDER BY sm.display_order ASC, sm.id ASC`,
    [role]
  );

  return screens.map(s => {
    const perms = {
      can_view: Boolean(s.can_view),
      view_condition: Boolean(s.view_condition),
      view_days: Number(s.view_days) || 0,
      view_time: s.view_time || '00:00:00',

      can_edit: Boolean(s.can_edit),
      edit_condition: Boolean(s.edit_condition),
      edit_days: Number(s.edit_days) || 0,
      edit_time: s.edit_time || '00:00:00',

      can_delete: Boolean(s.can_delete),
      delete_condition: Boolean(s.delete_condition),
      delete_days: Number(s.delete_days) || 0,
      delete_time: s.delete_time || '00:00:00',

      can_print: Boolean(s.can_print),
      print_condition: Boolean(s.print_condition),
      print_days: Number(s.print_days) || 0,
      print_time: s.print_time || '00:00:00',

      can_date_change: Boolean(s.can_date_change),
      date_change_condition: Boolean(s.date_change_condition),
      date_change_days: Number(s.date_change_days) || 0,
      date_change_time: s.date_change_time || '00:00:00'
    };

    return {
      id: s.id,
      uid: s.uid,
      screen_key: s.screen_key,
      screen_name: s.screen_name,
      icon: s.icon,
      route_path: s.route_path,
      category: s.category,
      display_order: s.display_order,
      is_admin_only: s.is_admin_only,
      ...perms,
      permissions: perms
    };
  });
}

module.exports = {
  getAllScreens,
  getActiveScreens,
  toggleScreenActive,
  getAvailableRoles,
  getPermissionsMatrix,
  savePermissionsMatrix,
  getUserAllowedScreens
};
