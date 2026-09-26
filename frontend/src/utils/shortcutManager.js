/**
 * Centralized Keyboard Shortcut Manager
 * Manages all application-wide keyboard shortcuts, event bindings, and actions.
 */

export const SHORTCUT_DEFINITIONS = [
  {
    id: 'TOGGLE_APP_DRAWER',
    label: 'Open / Close App Drawer',
    shortcutText: 'Win + C',
    altShortcutText: 'Alt + C',
    description: 'Opens or closes the 9-dots Android app drawer grid',
    eventName: 'app_toggle_app_drawer',
    match: (e) => {
      const isKeyC = e.key?.toLowerCase() === 'c' || e.code === 'KeyC';
      // Match Windows / Meta key + C, or Alt + C as fallback
      const isWinOrMeta = e.metaKey;
      const isAlt = e.altKey && !e.ctrlKey;
      return isKeyC && (isWinOrMeta || isAlt);
    }
  },
  {
    id: 'TOGGLE_COMMAND_PALETTE',
    label: 'Quick Search / Command Palette',
    shortcutText: 'Ctrl + K',
    altShortcutText: 'Cmd + K',
    description: 'Opens global search and screen jump command palette',
    eventName: 'app_toggle_command_palette',
    match: (e) => {
      const isKeyK = e.key?.toLowerCase() === 'k' || e.code === 'KeyK';
      return isKeyK && (e.ctrlKey || e.metaKey);
    }
  },
  {
    id: 'CLOSE_ALL_DRAWERS',
    label: 'Close Active Drawer / Modal',
    shortcutText: 'Escape',
    altShortcutText: 'ESC',
    description: 'Closes any open drawer, modal, or command palette',
    eventName: 'app_close_modals',
    match: (e) => e.key === 'Escape' || e.code === 'Escape'
  }
];

/**
 * Registry of active shortcut listeners
 */
const listeners = new Map();

/**
 * Subscribe to a specific shortcut action
 * @param {string} shortcutId - e.g. 'TOGGLE_APP_DRAWER'
 * @param {Function} handler - callback invoked when shortcut fires
 * @returns {Function} unsubscribe function
 */
export function subscribeShortcut(shortcutId, handler) {
  if (!listeners.has(shortcutId)) {
    listeners.set(shortcutId, new Set());
  }
  listeners.get(shortcutId).add(handler);

  return () => {
    const set = listeners.get(shortcutId);
    if (set) {
      set.delete(handler);
      if (set.size === 0) listeners.delete(shortcutId);
    }
  };
}

/**
 * Trigger a shortcut action programmatically
 * @param {string} shortcutId
 */
export function triggerShortcut(shortcutId) {
  const def = SHORTCUT_DEFINITIONS.find((s) => s.id === shortcutId);
  if (!def) return;

  // 1. Invoke direct subscribers
  const subs = listeners.get(shortcutId);
  if (subs) {
    subs.forEach((fn) => {
      try {
        fn();
      } catch (err) {
        console.error(`Error in shortcut handler for ${shortcutId}:`, err);
      }
    });
  }

  // 2. Dispatch custom DOM event
  if (def.eventName) {
    window.dispatchEvent(new CustomEvent(def.eventName));
  }
}

/**
 * Global keydown dispatcher
 */
let isInitialized = false;

export function initGlobalShortcutListener() {
  if (isInitialized || typeof window === 'undefined') return;
  isInitialized = true;

  window.addEventListener('keydown', (e) => {
    // Avoid intercepting typing inside text inputs/textareas for single-key shortcuts
    const isTyping =
      e.target &&
      (e.target.tagName === 'INPUT' ||
        e.target.tagName === 'TEXTAREA' ||
        e.target.isContentEditable);

    for (const def of SHORTCUT_DEFINITIONS) {
      if (def.match(e)) {
        // Allow Escape even if typing in input
        if (def.id === 'CLOSE_ALL_DRAWERS' && isTyping) {
          // Blur input if Escape pressed
          e.target.blur();
        }

        e.preventDefault();
        e.stopPropagation();
        triggerShortcut(def.id);
        break;
      }
    }
  }, { capture: true });
}

// Auto-initialize on import in browser environment
if (typeof window !== 'undefined') {
  initGlobalShortcutListener();
}
