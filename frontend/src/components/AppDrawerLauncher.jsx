import { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { searchScreens } from '../utils/screenSearch.js';
import { getLauncherStats } from '../api/launcher.js';
import { useShortcut } from '../hooks/useShortcut.js';

// Color palettes for squircle app icons by category
const CATEGORY_COLORS = {
  Sales: { bg: 'linear-gradient(135deg, #2563eb, #1d4ed8)', shadow: 'rgba(37, 99, 235, 0.4)' },
  Inventory: { bg: 'linear-gradient(135deg, #059669, #047857)', shadow: 'rgba(5, 150, 105, 0.4)' },
  Finance: { bg: 'linear-gradient(135deg, #d97706, #b45309)', shadow: 'rgba(217, 119, 6, 0.4)' },
  Master: { bg: 'linear-gradient(135deg, #7c3aed, #6d28d9)', shadow: 'rgba(124, 58, 237, 0.4)' },
  Settings: { bg: 'linear-gradient(135deg, #475569, #334155)', shadow: 'rgba(71, 85, 105, 0.4)' },
  System: { bg: 'linear-gradient(135deg, #0284c7, #0369a1)', shadow: 'rgba(2, 132, 199, 0.4)' },
  Main: { bg: 'linear-gradient(135deg, #ea580c, #c2410c)', shadow: 'rgba(234, 88, 12, 0.4)' },
  Management: { bg: 'linear-gradient(135deg, #0891b2, #0e7490)', shadow: 'rgba(8, 145, 178, 0.4)' },
  General: { bg: 'linear-gradient(135deg, #64748b, #475569)', shadow: 'rgba(100, 116, 139, 0.4)' }
};

function getCategoryColor(category) {
  return CATEGORY_COLORS[category] || {
    bg: 'linear-gradient(135deg, #2563eb, #1d4ed8)',
    shadow: 'rgba(37, 99, 235, 0.35)'
  };
}

export default function AppDrawerLauncher({
  allowedScreens = [],
  currentUser
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [stats, setStats] = useState({ recents: [], frequently_used: [] });
  const [activeCategory, setActiveCategory] = useState('ALL');
  const inputRef = useRef(null);
  const navigate = useNavigate();

  // Centralized shortcut bindings (Win + C / Alt + C and ESC)
  useShortcut('TOGGLE_APP_DRAWER', () => {
    setIsOpen((prev) => !prev);
  });

  useShortcut('CLOSE_ALL_DRAWERS', () => {
    setIsOpen(false);
  });

  // Load stats when drawer opens
  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 80);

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

  // Extract unique categories for filtering
  const categories = useMemo(() => {
    const set = new Set();
    for (const s of allowedScreens) {
      if (s.category) set.add(s.category);
    }
    return ['ALL', ...Array.from(set).sort()];
  }, [allowedScreens]);

  // Filtered screens based on search query or category
  const displayedScreens = useMemo(() => {
    let list = allowedScreens;

    if (query.trim()) {
      return searchScreens(query, allowedScreens);
    }

    if (activeCategory !== 'ALL') {
      list = list.filter((s) => s.category === activeCategory);
    }

    // Default alphabetical sort for the grid
    return [...list].sort((a, b) =>
      (a.screen_name || '').localeCompare(b.screen_name || '')
    );
  }, [query, allowedScreens, activeCategory]);

  // Recent/Suggested quick screens (top 5 permitted)
  const suggestedScreens = useMemo(() => {
    const allowedKeys = new Set(allowedScreens.map((s) => s.screen_key));
    const list = [];
    const seen = new Set();

    // Prioritize recents
    for (const r of stats.recents) {
      if (allowedKeys.has(r.screen_key) && !seen.has(r.screen_key)) {
        const full = allowedScreens.find((s) => s.screen_key === r.screen_key);
        if (full) {
          list.push(full);
          seen.add(r.screen_key);
        }
      }
      if (list.length >= 6) break;
    }

    // Fill with frequently used if < 6
    if (list.length < 6) {
      for (const f of stats.frequently_used) {
        if (allowedKeys.has(f.screen_key) && !seen.has(f.screen_key)) {
          const full = allowedScreens.find((s) => s.screen_key === f.screen_key);
          if (full) {
            list.push(full);
            seen.add(f.screen_key);
          }
        }
        if (list.length >= 6) break;
      }
    }

    return list;
  }, [stats, allowedScreens]);

  const handleOpenScreen = (route) => {
    navigate(route);
    setIsOpen(false);
  };

  return (
    <>
      {/* ── Fixed Bottom 9-Dots Floating Action Dock ────────────────────── */}
      <div className="app-drawer-dock">
        <button
          type="button"
          className={`nine-dots-btn ${isOpen ? 'active' : ''}`}
          onClick={() => setIsOpen((prev) => !prev)}
          title="Open App Drawer (Win + C)"
          aria-label="Toggle App Drawer"
        >
          {/* Classic 9 Dots 3x3 Grid SVG */}
          <svg
            className="nine-dots-svg"
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <circle cx="5" cy="5" r="2.4" />
            <circle cx="12" cy="5" r="2.4" />
            <circle cx="19" cy="5" r="2.4" />
            <circle cx="5" cy="12" r="2.4" />
            <circle cx="12" cy="12" r="2.4" />
            <circle cx="19" cy="12" r="2.4" />
            <circle cx="5" cy="19" r="2.4" />
            <circle cx="12" cy="19" r="2.4" />
            <circle cx="19" cy="19" r="2.4" />
          </svg>
          <span className="nine-dots-label">Apps</span>
        </button>
      </div>

      {/* ── Slide-up Android App Drawer Overlay ─────────────────────────── */}
      {isOpen && (
        <div
          className="app-drawer-backdrop"
          onClick={() => setIsOpen(false)}
        >
          <div
            className="app-drawer-sheet"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            {/* Sheet Handle (Mobile Pull-down indicator) */}
            <div className="drawer-handle-bar" onClick={() => setIsOpen(false)}>
              <div className="drawer-handle" />
            </div>

            {/* Android App Drawer Search Bar (at top) */}
            <div className="app-drawer-search-wrap">
              <span className="drawer-search-icon">🔍</span>
              <input
                ref={inputRef}
                type="text"
                className="app-drawer-search-input"
                placeholder="Search apps and screens... (e.g. bill, stock, rate)"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                autoComplete="off"
                spellCheck="false"
              />
              {query ? (
                <button
                  type="button"
                  className="drawer-search-clear"
                  onClick={() => {
                    setQuery('');
                    inputRef.current?.focus();
                  }}
                  title="Clear search"
                >
                  ✕
                </button>
              ) : (
                <span className="drawer-search-hint">Win+C or ESC</span>
              )}
            </div>

            {/* Category Filter Pills (when not actively searching) */}
            {!query.trim() && categories.length > 2 && (
              <div className="drawer-category-pills">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`drawer-cat-pill ${activeCategory === cat ? 'active' : ''}`}
                    onClick={() => setActiveCategory(cat)}
                  >
                    {cat === 'ALL' ? '🌟 All Screens' : cat}
                  </button>
                ))}
              </div>
            )}

            {/* Drawer Body (Scrollable App Grid) */}
            <div className="app-drawer-body">
              {/* Row 1: Suggested / Recent Apps (when not searching and on ALL filter) */}
              {!query.trim() && activeCategory === 'ALL' && suggestedScreens.length > 0 && (
                <div className="drawer-recent-section">
                  <div className="drawer-section-heading">
                    <span>⚡ Recent &amp; Suggested</span>
                    <span className="heading-line" />
                  </div>
                  <div className="drawer-suggested-row">
                    {suggestedScreens.map((screen) => {
                      const color = getCategoryColor(screen.category);
                      return (
                        <div
                          key={`sug-${screen.screen_key}`}
                          className="suggested-app-item"
                          onClick={() => handleOpenScreen(screen.route_path)}
                          title={screen.screen_name}
                        >
                          <div
                            className="suggested-app-squircle"
                            style={{
                              background: color.bg,
                              boxShadow: `0 4px 12px ${color.shadow}`
                            }}
                          >
                            <span className="app-icon">{screen.icon || '📄'}</span>
                          </div>
                          <span className="suggested-app-name">{screen.screen_name}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Row 2: All Apps Grid */}
              <div className="drawer-grid-section">
                {!query.trim() && (
                  <div className="drawer-section-heading">
                    <span>
                      {activeCategory === 'ALL' ? '📱 All Applications' : `${activeCategory} Apps`}
                    </span>
                    <span className="heading-count">{displayedScreens.length}</span>
                    <span className="heading-line" />
                  </div>
                )}

                {query.trim() && (
                  <div className="drawer-section-heading">
                    <span>Results for "{query}"</span>
                    <span className="heading-count">{displayedScreens.length}</span>
                    <span className="heading-line" />
                  </div>
                )}

                {displayedScreens.length === 0 ? (
                  <div className="drawer-empty-state">
                    <span style={{ fontSize: '2.5rem' }}>🔍</span>
                    <p style={{ fontWeight: 700, margin: '0.5rem 0 0.25rem' }}>
                      No matching applications found
                    </p>
                    <span style={{ fontSize: '0.82rem', color: '#94a3b8' }}>
                      Try typing keywords like "pos", "invoice", "deler", or "rolls"
                    </span>
                  </div>
                ) : (
                  <div className="app-drawer-grid">
                    {displayedScreens.map((screen) => {
                      const color = getCategoryColor(screen.category);
                      return (
                        <div
                          key={screen.route_path}
                          className="app-grid-card"
                          onClick={() => handleOpenScreen(screen.route_path)}
                          title={`${screen.screen_name} (${screen.category || 'General'})`}
                        >
                          <div
                            className="app-squircle-icon"
                            style={{
                              background: color.bg,
                              boxShadow: `0 6px 16px ${color.shadow}`
                            }}
                          >
                            <span className="app-main-icon">{screen.icon || '📄'}</span>
                          </div>
                          <span className="app-card-title">{screen.screen_name}</span>
                          <span className="app-card-category">{screen.category || 'General'}</span>
                          {screen._matchType && (
                            <span className="app-match-badge">{screen._matchType}</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Footer Close Bar */}
            <div className="app-drawer-footer">
              <span className="drawer-footer-info">
                Tap any app to open • Swipe down or click backdrop to close
              </span>
              <button
                type="button"
                className="drawer-close-btn"
                onClick={() => setIsOpen(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
