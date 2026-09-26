import { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { searchScreens } from '../utils/screenSearch.js';
import { getLauncherStats } from '../api/launcher.js';

export default function CommandPaletteModal({
  isOpen,
  onClose,
  allowedScreens = [],
  currentUser
}) {
  const [query, setQuery] = useState('');
  const [stats, setStats] = useState({ recents: [], frequently_used: [] });
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const isKeyboardNavRef = useRef(false);
  const navigate = useNavigate();

  // Load stats whenever modal opens
  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      if (listRef.current) {
        listRef.current.scrollTop = 0;
      }
      setTimeout(() => inputRef.current?.focus(), 50);

      getLauncherStats(currentUser?.uid)
        .then((res) => {
          if (res?.data) {
            setStats({
              recents: res.data.recents || [],
              frequently_used: res.data.frequently_used || []
            });
          }
        })
        .catch(() => {});
    }
  }, [isOpen, currentUser]);

  // Results to display:
  // If query is non-empty -> search results with maximum possibility matching
  // If query is empty -> show recents + frequently used + top screens
  const displayItems = useMemo(() => {
    if (query.trim()) {
      return searchScreens(query, allowedScreens);
    }

    // When empty, show recents first, then frequently used
    const allowedKeys = new Set(allowedScreens.map((s) => s.screen_key));
    const items = [];
    const seen = new Set();

    // Add permitted recents
    for (const r of stats.recents) {
      if (allowedKeys.has(r.screen_key) && !seen.has(r.screen_key)) {
        const full = allowedScreens.find((s) => s.screen_key === r.screen_key);
        if (full) {
          items.push({ ...full, _section: 'Recent' });
          seen.add(r.screen_key);
        }
      }
    }

    // Add permitted frequently used
    for (const f of stats.frequently_used) {
      if (allowedKeys.has(f.screen_key) && !seen.has(f.screen_key)) {
        const full = allowedScreens.find((s) => s.screen_key === f.screen_key);
        if (full) {
          items.push({ ...full, _section: 'Frequently Used', _count: f.visit_count });
          seen.add(f.screen_key);
        }
      }
    }

    // Fill remaining with A-Z screens
    const sorted = [...allowedScreens].sort((a, b) =>
      (a.screen_name || '').localeCompare(b.screen_name || '')
    );
    for (const s of sorted) {
      if (!seen.has(s.screen_key)) {
        items.push({ ...s, _section: 'All Screens' });
        seen.add(s.screen_key);
      }
    }

    return items;
  }, [query, allowedScreens, stats]);

  useEffect(() => {
    setSelectedIndex(0);
    if (listRef.current) {
      listRef.current.scrollTop = 0;
    }
  }, [query]);

  // Keep selected item visible in viewport at all times during arrow navigation
  useEffect(() => {
    if (!listRef.current) return;
    const selectedEl = listRef.current.querySelector('.cmd-palette-item.selected');
    if (selectedEl) {
      selectedEl.scrollIntoView({
        block: 'nearest',
        inline: 'nearest'
      });
    }
  }, [selectedIndex, displayItems]);

  const handleSelect = (screen) => {
    if (!screen) return;
    navigate(screen.route_path);
    onClose();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!displayItems.length) return;
      isKeyboardNavRef.current = true;
      setSelectedIndex((prev) => (prev + 1) % displayItems.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!displayItems.length) return;
      isKeyboardNavRef.current = true;
      setSelectedIndex((prev) => (prev - 1 + displayItems.length) % displayItems.length);
    } else if (e.key === 'Home') {
      e.preventDefault();
      if (displayItems.length) {
        isKeyboardNavRef.current = true;
        setSelectedIndex(0);
      }
    } else if (e.key === 'End') {
      e.preventDefault();
      if (displayItems.length) {
        isKeyboardNavRef.current = true;
        setSelectedIndex(displayItems.length - 1);
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (displayItems[selectedIndex]) {
        handleSelect(displayItems[selectedIndex]);
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div className="cmd-palette-backdrop" onClick={onClose}>
      <div
        className="cmd-palette-modal"
        onClick={(e) => {
          e.stopPropagation();
          inputRef.current?.focus();
        }}
        role="dialog"
        aria-modal="true"
      >
        {/* Header Search Input */}
        <div className="cmd-palette-input-wrap">
          <span className="cmd-palette-icon">🔍</span>
          <input
            ref={inputRef}
            type="text"
            className="cmd-palette-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Jump to any screen... (Type name, alias, or keyword)"
            autoComplete="off"
            spellCheck="false"
          />
          {query && (
            <button
              type="button"
              className="cmd-palette-clear"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
            >
              ✕
            </button>
          )}
          <kbd className="cmd-palette-esc-hint" onClick={onClose}>
            ESC
          </kbd>
        </div>

        {/* Results List */}
        <div
          ref={listRef}
          className="cmd-palette-list"
          onMouseMove={() => {
            isKeyboardNavRef.current = false;
          }}
        >
          {displayItems.length === 0 ? (
            <div className="cmd-palette-empty">
              <p>No screens matching "{query}"</p>
              <span>Try synonyms like "bill", "invoice", "rolls", "party", "pos"</span>
            </div>
          ) : (
            displayItems.map((item, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <div
                  key={item.route_path}
                  className={`cmd-palette-item ${isSelected ? 'selected' : ''}`}
                  onClick={() => handleSelect(item)}
                  onMouseEnter={() => {
                    if (!isKeyboardNavRef.current) {
                      setSelectedIndex(idx);
                    }
                  }}
                  role="option"
                  aria-selected={isSelected}
                >
                  <span className="cmd-item-icon">{item.icon || '📄'}</span>
                  <div className="cmd-item-text">
                    <div className="cmd-item-title">
                      {item.screen_name}
                      {item._section && (
                        <span className="cmd-item-section-tag">{item._section}</span>
                      )}
                      {item._count && (
                        <span className="cmd-item-count-tag">{item._count} visits</span>
                      )}
                    </div>
                    <div className="cmd-item-path">{item.route_path}</div>
                  </div>
                  <div className="cmd-item-enter-hint">
                    <span>Select</span>
                    <kbd>↵</kbd>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Navigation Hints */}
        <div className="cmd-palette-footer">
          <div className="cmd-footer-hints">
            <span><kbd>↑</kbd> <kbd>↓</kbd> to navigate</span>
            <span><kbd>↵</kbd> to select</span>
            <span><kbd>ESC</kbd> to close</span>
          </div>
          <span className="cmd-footer-tag">Quick Launcher</span>
        </div>
      </div>
    </div>
  );
}
