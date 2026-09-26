import { useState, useMemo, useEffect, useRef } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { searchScreens, groupScreensAlphabetically } from '../utils/screenSearch.js';
import { getLauncherStats } from '../api/launcher.js';

// Format relative time (e.g. 'Just now', '5m ago', '2h ago')
function formatTimeAgo(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  const now = new Date();
  const diffSec = Math.floor((now - date) / 1000);

  if (diffSec < 45) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}

export default function SearchBasisNav({
  allowedScreens = [],
  currentUser,
  onNavigate,
  onOpenSettings
}) {
  const [query, setQuery] = useState('');
  const [stats, setStats] = useState({ recents: [], frequently_used: [] });
  const [loadingStats, setLoadingStats] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  // Fetch recents and frequently used screens from DB
  const loadStats = async () => {
    try {
      setLoadingStats(true);
      const res = await getLauncherStats(currentUser?.uid);
      if (res && res.data) {
        setStats({
          recents: res.data.recents || [],
          frequently_used: res.data.frequently_used || []
        })
      }
    } catch (err) {
      console.warn('Could not load launcher stats:', err.message);
    } finally {
      setLoadingStats(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, [currentUser]);

  // Listen for page visit logged events to refresh recents/frequent immediately
  useEffect(() => {
    const handleVisitLogged = () => {
      loadStats();
    };
    window.addEventListener('app_screen_visited', handleVisitLogged);
    return () => window.removeEventListener('app_screen_visited', handleVisitLogged);
  }, [currentUser]);

  // Maximum Possibility Search Results
  const searchResults = useMemo(() => {
    if (!query.trim()) return [];
    return searchScreens(query, allowedScreens);
  }, [query, allowedScreens]);

  // Alphabetical Grouping (when not searching)
  const alphabetGroups = useMemo(() => {
    return groupScreensAlphabetically(allowedScreens);
  }, [allowedScreens]);

  // Reset keyboard selected index when query changes
  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  // Keyboard navigation for search results
  const handleKeyDown = (e) => {
    if (!query.trim() || searchResults.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % searchResults.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + searchResults.length) % searchResults.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = searchResults[selectedIndex];
      if (target) {
        navigate(target.route_path);
        if (onNavigate) onNavigate();
        setQuery('');
      }
    } else if (e.key === 'Escape') {
      setQuery('');
    }
  };

  const handleSelectScreen = (route) => {
    navigate(route);
    if (onNavigate) onNavigate();
    setQuery('');
  };

  // Filter recents to only show permitted screens
  const permittedRecents = useMemo(() => {
    const allowedKeys = new Set(allowedScreens.map((s) => s.screen_key));
    return stats.recents.filter((r) => allowedKeys.has(r.screen_key));
  }, [stats.recents, allowedScreens]);

  // Filter frequently used to only show permitted screens
  const permittedFrequentlyUsed = useMemo(() => {
    const allowedKeys = new Set(allowedScreens.map((s) => s.screen_key));
    return stats.frequently_used.filter((f) => allowedKeys.has(f.screen_key));
  }, [stats.frequently_used, allowedScreens]);

  return (
    <div className="search-launcher-nav">
      {/* Search Input Bar */}
      <div className="launcher-search-box">
        <span className="launcher-search-icon">🔍</span>
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Search screens... (e.g. bill, stock, rate)"
          className="launcher-search-input"
          autoComplete="off"
          spellCheck="false"
        />
        {query ? (
          <button
            type="button"
            className="launcher-clear-btn"
            onClick={() => {
              setQuery('');
              inputRef.current?.focus();
            }}
            title="Clear Search"
          >
            ✕
          </button>
        ) : (
          <span className="launcher-shortcut-hint" title="Press Ctrl+K anywhere">
            ⌘K
          </span>
        )}
      </div>

      {/* Mode Switcher Indicator */}
      <div className="launcher-badge-bar">
        <span className="launcher-active-tag">
          ⚡ Search Basis Launcher
        </span>
        {onOpenSettings && (
          <button
            type="button"
            className="launcher-settings-link"
            onClick={onOpenSettings}
            title="Configure Launcher in Settings"
          >
            ⚙️
          </button>
        )}
      </div>

      {/* Main Content Area */}
      <div className="launcher-scroll-content">
        {/* CASE 1: ACTIVE SEARCH QUERY */}
        {query.trim() ? (
          <div className="launcher-search-results">
            <div className="launcher-section-title">
              <span>Results for "{query}"</span>
              <span className="launcher-count-badge">{searchResults.length}</span>
            </div>

            {searchResults.length === 0 ? (
              <div className="launcher-empty-results">
                <p>No screens matching "{query}"</p>
                <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                  Try keywords like "bill", "rolls", "deler", or "inv"
                </span>
              </div>
            ) : (
              searchResults.map((screen, idx) => {
                const isSelected = idx === selectedIndex;
                return (
                  <NavLink
                    key={screen.route_path}
                    to={screen.route_path}
                    onClick={() => handleSelectScreen(screen.route_path)}
                    className={({ isActive }) =>
                      `launcher-result-item ${isActive ? 'active' : ''} ${
                        isSelected ? 'keyboard-selected' : ''
                      }`
                    }
                  >
                    <span className="launcher-item-icon">{screen.icon || '📄'}</span>
                    <div className="launcher-item-info">
                      <div className="launcher-item-name">{screen.screen_name}</div>
                      <div className="launcher-item-sub">
                        <span className="launcher-category-tag">{screen.category || 'General'}</span>
                        {screen._matchType && (
                          <span className="launcher-match-pill">{screen._matchType}</span>
                        )}
                      </div>
                    </div>
                  </NavLink>
                );
              })
            )}
          </div>
        ) : (
          /* CASE 2: DEFAULT VIEW (RECENTS, FREQUENT, & ALPHABETICAL A-Z) */
          <>
            {/* Section 1: Recent Pages */}
            {permittedRecents.length > 0 && (
              <div className="launcher-section">
                <div className="launcher-section-title">
                  <span>🕒 Recent Pages</span>
                  <span className="launcher-count-badge">{permittedRecents.length}</span>
                </div>
                <div className="launcher-chips-container">
                  {permittedRecents.map((recent) => {
                    const matchedScreen = allowedScreens.find(
                      (s) => s.screen_key === recent.screen_key
                    );
                    const icon = matchedScreen?.icon || '📄';

                    return (
                      <button
                        key={recent.screen_key}
                        type="button"
                        className="launcher-chip recent-chip"
                        onClick={() => handleSelectScreen(recent.route_path)}
                        title={`Last visited: ${new Date(recent.last_visited).toLocaleString()}`}
                      >
                        <span className="chip-icon">{icon}</span>
                        <span className="chip-label">{recent.screen_name}</span>
                        <span className="chip-time">{formatTimeAgo(recent.last_visited)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Section 2: Frequently Used Pages */}
            {permittedFrequentlyUsed.length > 0 && (
              <div className="launcher-section">
                <div className="launcher-section-title">
                  <span>⭐ Frequently Used</span>
                  <span className="launcher-count-badge">{permittedFrequentlyUsed.length}</span>
                </div>
                <div className="launcher-chips-container">
                  {permittedFrequentlyUsed.map((freq) => {
                    const matchedScreen = allowedScreens.find(
                      (s) => s.screen_key === freq.screen_key
                    );
                    const icon = matchedScreen?.icon || '📄';

                    return (
                      <button
                        key={freq.screen_key}
                        type="button"
                        className="launcher-chip frequent-chip"
                        onClick={() => handleSelectScreen(freq.route_path)}
                        title={`Visited ${freq.visit_count} times`}
                      >
                        <span className="chip-icon">{icon}</span>
                        <span className="chip-label">{freq.screen_name}</span>
                        <span className="chip-count-pill">{freq.visit_count}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Section 3: Alphabetical Order (A-Z) Screens */}
            <div className="launcher-section">
              <div className="launcher-section-title">
                <span>🔤 All Screens (A-Z)</span>
                <span className="launcher-count-badge">{allowedScreens.length}</span>
              </div>

              <div className="launcher-alphabet-list">
                {Object.keys(alphabetGroups)
                  .sort()
                  .map((letter) => (
                    <div key={letter} className="launcher-alphabet-group">
                      <div className="launcher-letter-divider">
                        <span>{letter}</span>
                      </div>
                      <div className="launcher-letter-screens">
                        {alphabetGroups[letter].map((s) => (
                          <NavLink
                            key={s.route_path}
                            to={s.route_path}
                            onClick={() => handleSelectScreen(s.route_path)}
                            className={({ isActive }) =>
                              `nav-link launcher-screen-link ${isActive ? 'active' : ''}`
                            }
                          >
                            <span className="launcher-item-icon">{s.icon || '📄'}</span>
                            <span className="launcher-screen-title">{s.screen_name}</span>
                            {s.category && (
                              <span className="launcher-cat-mini">{s.category}</span>
                            )}
                          </NavLink>
                        ))}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
