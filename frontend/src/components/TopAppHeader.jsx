import { Link, useLocation } from 'react-router-dom';
import { getImageUrl } from '../utils/apiConfig.js';
import InternetSpeedBadge from './InternetSpeedBadge.jsx';

export default function TopAppHeader({
  currentUser,
  theme,
  onToggleTheme,
  onLogout,
  onOpenSearch,
  allowedScreens = []
}) {
  const location = useLocation();

  const currentScreen = allowedScreens.find(
    (s) => s.route_path === location.pathname
  );

  const avatarLetter = currentUser?.first_name
    ? currentUser.first_name.charAt(0).toUpperCase()
    : currentUser?.username
    ? currentUser.username.charAt(0).toUpperCase()
    : 'U';

  return (
    <header className="top-app-header">
      {/* Left: Brand Logo & Current Active Screen */}
      <div className="top-header-left">
        <Link to="/dashboard" className="top-header-brand">
          <span className="brand-icon">📦</span>
          <span className="brand-text">Inventory ERP</span>
        </Link>
        <InternetSpeedBadge />

        {currentScreen && (
          <div className="top-header-active-screen">
            <span className="screen-indicator-dot" />
            <span className="screen-icon">{currentScreen.icon || '📄'}</span>
            <span className="screen-name">{currentScreen.screen_name}</span>
            {currentScreen.category && (
              <span className="screen-category">{currentScreen.category}</span>
            )}
          </div>
        )}
      </div>

      {/* Right: Quick Search, Theme Toggle, Profile & Logout */}
      <div className="top-header-right">
        {/* Quick Search Shortcut */}
        <button
          type="button"
          onClick={onOpenSearch}
          className="top-header-search-btn"
          title="Search Screens (Ctrl+K)"
        >
          <span className="search-icon">🔍</span>
          <span className="search-text">Search...</span>
          <kbd className="search-kbd">⌘K</kbd>
        </button>

        {/* Theme Toggle (Light / Dark) */}
        <button
          type="button"
          onClick={onToggleTheme}
          className="top-header-theme-btn"
          title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
        >
          {theme === 'dark' ? '☀️' : '🌙'}
        </button>

        {/* User Profile Card */}
        {currentUser && (
          <div className="top-header-user-wrapper">
            <Link to="/profile" className="top-header-user-link" title="My Profile">
              <div className="top-user-avatar">
                {currentUser.profile_picture ? (
                  <img
                    src={getImageUrl(currentUser.profile_picture)}
                    alt="Avatar"
                    onError={(e) => {
                      e.target.style.display = 'none';
                    }}
                  />
                ) : (
                  avatarLetter
                )}
              </div>
              <div className="top-user-details">
                <span className="top-user-name">
                  {currentUser.first_name || currentUser.username} {currentUser.last_name || ''}
                </span>
                <span className="top-user-role">
                  {currentUser.role_position || 'Admin'}
                </span>
              </div>
            </Link>

            {/* Logout Button */}
            <button
              type="button"
              onClick={onLogout}
              className="top-header-logout-btn"
              title="Log Out"
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M18.36 6.64a9 9 0 1 1-12.73 0" />
                <line x1="12" y1="2" x2="12" y2="12" />
              </svg>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
