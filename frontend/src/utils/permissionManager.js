import { useMemo, useState, useEffect, useCallback } from 'react';

/**
 * Get current authenticated user from local storage
 */
export function getCurrentUser() {
  try {
    const raw = localStorage.getItem('auth_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/**
 * Get cached permitted screens from local storage
 */
export function getCachedScreens() {
  try {
    const raw = localStorage.getItem('cached_screens');
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/**
 * Parse time string 'HH:mm:ss' or 'HH:mm' or number of minutes into total minutes
 */
export function parseTimeToMinutes(timeStr) {
  if (!timeStr || timeStr === '00:00:00' || timeStr === '00:00') return 0;
  if (typeof timeStr === 'number') return timeStr;
  const parts = String(timeStr).split(':');
  const h = parseInt(parts[0], 10) || 0;
  const m = parseInt(parts[1], 10) || 0;
  const s = parseInt(parts[2], 10) || 0;
  return h * 60 + m + Math.round(s / 60);
}

/**
 * Check if a record is within allowed days and time limits.
 * 
 * @param {string|Date} recordDate - Entry date or datetime of the record
 * @param {number} daysLimit - Allowed days (0 = unlimited, 1 = 1 day)
 * @param {string|number} timeLimit - Allowed time string e.g. '01:00:00' (0 or '00:00:00' = no time limit)
 * @param {number} [currentTimeMs] - Current timestamp (defaults to Date.now())
 * @returns {boolean} - True if within limits, false if expired
 */
export function isWithinDuration(recordDate, daysLimit = 0, timeLimit = '00:00:00', currentTimeMs = Date.now()) {
  if (!recordDate) return true;

  const recTime = new Date(recordDate).getTime();
  if (isNaN(recTime)) return true;

  const elapsedMs = currentTimeMs - recTime;
  if (elapsedMs < 0) return true; // Date slightly ahead due to clock skew

  const timeMinutes = parseTimeToMinutes(timeLimit);
  // 1. Check time limit if configured (e.g. 1 hour = 60 minutes)
  if (timeMinutes > 0) {
    const allowedTimeMs = timeMinutes * 60 * 1000;
    if (elapsedMs > allowedTimeMs) {
      return false; // Expired! More than allowed time elapsed
    }
  }

  // 2. Check days limit if configured (e.g. 1 day)
  const days = Number(daysLimit) || 0;
  if (days > 0) {
    const allowedDaysMs = days * 24 * 60 * 60 * 1000;
    if (elapsedMs > allowedDaysMs) {
      return false; // Expired! More than allowed days elapsed
    }

    const rec = new Date(recordDate);
    const now = new Date(currentTimeMs);
    const recCal = new Date(rec.getFullYear(), rec.getMonth(), rec.getDate());
    const nowCal = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const calDays = Math.round((nowCal.getTime() - recCal.getTime()) / (1000 * 60 * 60 * 24));
    if (calDays > days) {
      return false;
    }
  }

  return true;
}

/**
 * Backwards compatibility helper for isWithinDays
 */
export function isWithinDays(recordDate, daysLimit, currentTimeMs = Date.now()) {
  return isWithinDuration(recordDate, daysLimit, '00:00:00', currentTimeMs);
}

/**
 * Check whether a specific action (view, edit, delete, print, date_change) is allowed.
 *
 * @param {Object} permissions - The screen's permissions object
 * @param {string} action - 'view' | 'edit' | 'delete' | 'print' | 'date_change'
 * @param {string|Date} [recordDate] - The entry_datetime or creation date of the record
 * @param {Object} [user] - The current user object
 * @param {number} [currentTimeMs] - Current timestamp
 * @returns {boolean}
 */
export function checkActionAllowed(permissions, action, recordDate = null, user = null, currentTimeMs = Date.now()) {
  const currentUser = user || getCurrentUser();
  const role = currentUser?.role_position;

  // Admin and Super User always have full, unrestricted access
  if (role === 'Admin' || role === 'Super User') {
    return true;
  }

  // If no permissions configuration passed, fallback to allowed
  if (!permissions) {
    return true;
  }

  const act = (action || '').toLowerCase().trim();

  // ── VIEW ──
  if (act === 'view') {
    if (permissions.can_view === false) return false;
    if ((permissions.view_days > 0 || (permissions.view_time && permissions.view_time !== '00:00:00')) && recordDate) {
      return isWithinDuration(recordDate, permissions.view_days, permissions.view_time, currentTimeMs);
    }
    return true;
  }

  // ── EDIT ──
  if (act === 'edit') {
    if (permissions.can_edit === false) return false;
    if ((permissions.edit_days > 0 || (permissions.edit_time && permissions.edit_time !== '00:00:00')) && recordDate) {
      return isWithinDuration(recordDate, permissions.edit_days, permissions.edit_time, currentTimeMs);
    }
    return true;
  }

  // ── DELETE ──
  if (act === 'delete') {
    if (permissions.can_delete === false) return false;
    if ((permissions.delete_days > 0 || (permissions.delete_time && permissions.delete_time !== '00:00:00')) && recordDate) {
      return isWithinDuration(recordDate, permissions.delete_days, permissions.delete_time, currentTimeMs);
    }
    return true;
  }

  // ── PRINT ──
  if (act === 'print') {
    if (permissions.can_print === false) return false;
    if ((permissions.print_days > 0 || (permissions.print_time && permissions.print_time !== '00:00:00')) && recordDate) {
      return isWithinDuration(recordDate, permissions.print_days, permissions.print_time, currentTimeMs);
    }
    return true;
  }

  // ── DATE CHANGE ──
  if (act === 'date_change' || act === 'datechange') {
    if (permissions.can_date_change === false) return false;
    return true;
  }

  return true;
}

/**
 * Custom React Hook to get current screen permissions and reactive action checkers.
 * Re-evaluates every 10 seconds so expired records hide dynamically in real-time
 * without requiring the user to refresh the page.
 *
 * @param {string} screenKey - e.g., 'size_master', 'billing', 'advance', 'accounts_reports'
 * @returns {Object} permissions, helper methods, and reactive filterViewableRows
 */
export function usePagePermissions(screenKey) {
  const [currentUser, setCurrentUser] = useState(getCurrentUser);
  const [cachedScreens, setCachedScreens] = useState(getCachedScreens);
  const [clockTick, setClockTick] = useState(() => Date.now());

  // Real-time interval timer: ticks every 10 seconds to auto-hide expired records without refresh
  useEffect(() => {
    const interval = setInterval(() => {
      setClockTick(Date.now());
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleStorageChange = () => {
      setCurrentUser(getCurrentUser());
      setCachedScreens(getCachedScreens());
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('app_permissions_updated', handleStorageChange);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('app_permissions_updated', handleStorageChange);
    };
  }, []);

  const screenPerms = useMemo(() => {
    const isAdmin = currentUser?.role_position === 'Admin' || currentUser?.role_position === 'Super User';
    if (isAdmin) {
      return {
        screen_access: true,
        can_view: true,
        view_days: 0,
        view_time: '00:00:00',
        can_edit: true,
        edit_days: 0,
        edit_time: '00:00:00',
        can_delete: true,
        delete_days: 0,
        delete_time: '00:00:00',
        can_print: true,
        print_days: 0,
        print_time: '00:00:00',
        can_date_change: true,
        date_change_days: 0,
        date_change_time: '00:00:00'
      };
    }

    const matched = cachedScreens.find(
      (s) => s.screen_key === screenKey || s.route_path === window.location.pathname
    );

    if (matched && matched.permissions) {
      return matched.permissions;
    }

    if (matched) {
      return {
        screen_access: matched.screen_access !== undefined ? Boolean(matched.screen_access) : true,
        can_view: matched.can_view !== undefined ? Boolean(matched.can_view) : true,
        view_condition: Boolean(matched.view_condition),
        view_days: Number(matched.view_days) || 0,
        view_time: matched.view_time || '00:00:00',
        can_edit: matched.can_edit !== undefined ? Boolean(matched.can_edit) : true,
        edit_condition: Boolean(matched.edit_condition),
        edit_days: Number(matched.edit_days) || 0,
        edit_time: matched.edit_time || '00:00:00',
        can_delete: matched.can_delete !== undefined ? Boolean(matched.can_delete) : true,
        delete_condition: Boolean(matched.delete_condition),
        delete_days: Number(matched.delete_days) || 0,
        delete_time: matched.delete_time || '00:00:00',
        can_print: matched.can_print !== undefined ? Boolean(matched.can_print) : true,
        print_condition: Boolean(matched.print_condition),
        print_days: Number(matched.print_days) || 0,
        print_time: matched.print_time || '00:00:00',
        can_date_change: matched.can_date_change !== undefined ? Boolean(matched.can_date_change) : true,
        date_change_condition: Boolean(matched.date_change_condition),
        date_change_days: Number(matched.date_change_days) || 0,
        date_change_time: matched.date_change_time || '00:00:00'
      };
    }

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
  }, [screenKey, currentUser, cachedScreens]);

  const isAdmin = currentUser?.role_position === 'Admin' || currentUser?.role_position === 'Super User';

  const checkAllowed = useMemo(() => {
    return (action, recordDate = null) => {
      return checkActionAllowed(screenPerms, action, recordDate, currentUser, clockTick);
    };
  }, [screenPerms, currentUser, clockTick]);

  /**
   * Filter rows based on view permissions (can_view, view_days, view_time).
   * Dynamically filters out records exceeding duration in real-time.
   */
  const filterViewableRows = useCallback((rows, dateField = 'entry_datetime') => {
    if (!Array.isArray(rows)) return [];
    if (isAdmin) return rows;
    if (screenPerms.can_view === false) return [];

    const hasDays = screenPerms.view_days > 0;
    const hasTime = screenPerms.view_time && screenPerms.view_time !== '00:00:00';
    if (!hasDays && !hasTime) return rows;

    return rows.filter((row) => {
      if (!row) return false;
      const d = row[dateField] || row.entry_datetime || row.created_at || row.bill_date || row.inward_datetime || row.entry_date || row.date;
      return isWithinDuration(d, screenPerms.view_days, screenPerms.view_time, clockTick);
    });
  }, [isAdmin, screenPerms, clockTick]);

  return {
    permissions: screenPerms,
    screenAccess: screenPerms.screen_access,
    canView: screenPerms.can_view,
    canEdit: screenPerms.can_edit,
    canDelete: screenPerms.can_delete,
    canPrint: screenPerms.can_print,
    canDateChange: screenPerms.can_date_change,
    viewDays: screenPerms.view_days,
    viewTime: screenPerms.view_time,
    editDays: screenPerms.edit_days,
    editTime: screenPerms.edit_time,
    deleteDays: screenPerms.delete_days,
    deleteTime: screenPerms.delete_time,
    printDays: screenPerms.print_days,
    printTime: screenPerms.print_time,
    checkActionAllowed: checkAllowed,
    filterViewableRows,
    clockTick,
    isAdmin
  };
}

export default usePagePermissions;
