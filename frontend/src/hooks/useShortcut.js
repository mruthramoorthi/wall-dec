import { useEffect } from 'react';
import { subscribeShortcut } from '../utils/shortcutManager.js';

/**
 * Custom React hook to bind a callback to a registered shortcut
 * @param {string} shortcutId - e.g. 'TOGGLE_APP_DRAWER', 'TOGGLE_COMMAND_PALETTE'
 * @param {Function} callback - function to invoke when shortcut triggers
 */
export function useShortcut(shortcutId, callback) {
  useEffect(() => {
    if (!shortcutId || typeof callback !== 'function') return;
    const unsubscribe = subscribeShortcut(shortcutId, callback);
    return () => unsubscribe();
  }, [shortcutId, callback]);
}
