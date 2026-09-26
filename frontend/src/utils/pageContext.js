/**
 * Utility to track and supply the current active Screen / Page ID.
 * Automatically aligns with screen_master.id.
 */

const STATIC_PATH_MAP = {
  '/company': 1,
  '/employee': 2,
  '/screen-rights': 3,
  '/bank-master': 4,
  '/transaction-master': 5,
  '/expense-category': 6,
  '/size': 7,
  '/dealer': 8,
  '/customer': 9,
  '/stock-inward': 10,
  '/rate-master': 11,
  '/stock-check': 12,
  '/billing': 13,
  '/credit-received': 14,
  '/credit-report': 15,
  '/advance': 16,
  '/expense': 17,
  '/amount-transaction': 18,
  '/profile': 19,
  '/role-master': 20,
  '/global-screens': 21,
  '/admin-orders': 22,
  '/accounts-reports': 23,
  '/dealer-payment': 24,
  '/dashboard': 25,
  '/control-panel': 26,
  '/product-name-master': 27,
  '/design-name-master': 28,
  '/offer-master': 29,
  '/whatsapp-control': 30,
  '/catalog': 31,
  '/checkout': 32,
  '/track-orders': 33,
  '/track-advances': 16,
  '/my-advances': 16
};

let activePageId = null;

export function setCurrentPageId(id) {
  if (id && !isNaN(id)) {
    activePageId = Number(id);
    try {
      sessionStorage.setItem('current_page_id', String(activePageId));
    } catch (_) {}
  }
}

export function resolvePageIdFromPath(pathname) {
  if (!pathname) return null;

  // 1. Try matching cached screens in localStorage
  try {
    const cached = localStorage.getItem('cached_screens');
    if (cached) {
      const screens = JSON.parse(cached);
      if (Array.isArray(screens)) {
        const found = screens.find((s) => s.route_path === pathname);
        if (found && found.id) {
          return Number(found.id);
        }
      }
    }
  } catch (_) {}

  // 2. Try static mapping
  if (STATIC_PATH_MAP[pathname]) {
    return STATIC_PATH_MAP[pathname];
  }

  // 3. Prefix matching for subpaths
  for (const [route, id] of Object.entries(STATIC_PATH_MAP)) {
    if (route !== '/' && pathname.startsWith(route)) {
      return id;
    }
  }

  return null;
}

export function getCurrentPageId() {
  if (activePageId) return activePageId;

  // Try reading from sessionStorage
  try {
    const stored = sessionStorage.getItem('current_page_id');
    if (stored) {
      const parsed = parseInt(stored, 10);
      if (!isNaN(parsed) && parsed > 0) {
        activePageId = parsed;
        return activePageId;
      }
    }
  } catch (_) {}

  // Fallback: resolve from current window.location.pathname
  if (typeof window !== 'undefined' && window.location && window.location.pathname) {
    const resolved = resolvePageIdFromPath(window.location.pathname);
    if (resolved) {
      setCurrentPageId(resolved);
      return resolved;
    }
  }

  return null;
}
