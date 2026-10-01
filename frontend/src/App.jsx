import { useState, useEffect, useCallback, lazy, Suspense, useRef } from 'react';
import { BrowserRouter, Routes, Route, NavLink, Navigate, Link, useLocation } from 'react-router-dom';
import ProtectedRoute, { AccessRestrictedView } from './components/ProtectedRoute.jsx';
import SearchBasisNav from './components/SearchBasisNav.jsx';
import CommandPaletteModal from './components/CommandPaletteModal.jsx';
import TopAppHeader from './components/TopAppHeader.jsx';
import AppDrawerLauncher from './components/AppDrawerLauncher.jsx';
import InternetSpeedBadge from './components/InternetSpeedBadge.jsx';
import { useShortcut } from './hooks/useShortcut.js';
import AppFooter from './components/AppFooter.jsx';
import NetworkStatusNotifier from './components/NetworkStatusNotifier.jsx';
import { getMyScreens } from './api/screen.js';
import { getSettings, updateSettings } from './api/settings.js';
import { logScreenVisit } from './api/launcher.js';
import { applyFontFamily } from './utils/fontManager.js';
import { applyTheme, getActiveTheme } from './utils/themeManager.js';
import { getImageUrl } from './utils/apiConfig.js';
import { setCurrentPageId, resolvePageIdFromPath } from './utils/pageContext';
import './customer.css';

// Public & Customer E-Commerce Pages (Lazy Loaded)
const ProductCatalog = lazy(() => import('./pages/Catalog/ProductCatalog.jsx'));
const Checkout = lazy(() => import('./pages/Orders/Checkout.jsx'));
const OrderTracker = lazy(() => import('./pages/Orders/OrderTracker.jsx'));
const AdvanceTracker = lazy(() => import('./pages/Orders/AdvanceTracker.jsx'));

// Public Auth Pages (Lazy Loaded)
const Login = lazy(() => import('./pages/Auth/Login.jsx'));
const Register = lazy(() => import('./pages/Auth/Register.jsx'));

// Admin & ERP Master Pages (Lazy Loaded)
const Dashboard = lazy(() => import('./pages/Dashboard/Dashboard.jsx'));
const SizeMaster = lazy(() => import('./pages/SizeMaster/SizeMaster.jsx'));
const DealerMaster = lazy(() => import('./pages/DealerMaster/DealerMaster.jsx'));
const CustomerMaster = lazy(() => import('./pages/CustomerMaster/CustomerMaster.jsx'));
const EmployeeMaster = lazy(() => import('./pages/EmployeeMaster/EmployeeMaster.jsx'));
const CompanyRegistration = lazy(() => import('./pages/CompanyRegistration/CompanyRegistration.jsx'));
const StockInward = lazy(() => import('./pages/StockInward/StockInward.jsx'));
const StockCheck = lazy(() => import('./pages/StockCheck/StockCheck.jsx'));
const RateMaster = lazy(() => import('./pages/RateMaster/RateMaster.jsx'));
const Billing = lazy(() => import('./pages/Billing/Billing.jsx'));
const Advance = lazy(() => import('./pages/Advance/Advance.jsx'));
const AmountTransaction = lazy(() => import('./pages/AmountTransaction/AmountTransaction.jsx'));
const CreditReceived = lazy(() => import('./pages/Credit/CreditReceived.jsx'));
const CreditReport = lazy(() => import('./pages/Credit/CreditReport.jsx'));
const BankMaster = lazy(() => import('./pages/BankMaster/BankMaster.jsx'));
const TransactionMaster = lazy(() => import('./pages/TransactionMaster/TransactionMaster.jsx'));
const Expense = lazy(() => import('./pages/Expense/Expense.jsx'));
const ExpenseCategoryMaster = lazy(() => import('./pages/ExpenseCategoryMaster/ExpenseCategoryMaster.jsx'));
const ScreenRightsMaster = lazy(() => import('./pages/ScreenRights/ScreenRightsMaster.jsx'));
const GlobalActiveScreens = lazy(() => import('./pages/GlobalScreens/GlobalActiveScreens.jsx'));
const RoleMaster = lazy(() => import('./pages/RoleMaster/RoleMaster.jsx'));
const Profile = lazy(() => import('./pages/Profile/Profile.jsx'));
const AdminOrders = lazy(() => import('./pages/Orders/AdminOrders.jsx'));
const AccountsReports = lazy(() => import('./pages/AccountsReports/AccountsReports.jsx'));
const DealerPayment = lazy(() => import('./pages/DealerPayment/DealerPayment.jsx'));
const ControlPanel = lazy(() => import('./pages/ControlPanel/ControlPanel.jsx'));
const ProductNameMaster = lazy(() => import('./pages/ProductNameMaster/ProductNameMaster.jsx'));
const DesignNameMaster = lazy(() => import('./pages/DesignNameMaster/DesignNameMaster.jsx'));
const OfferMaster = lazy(() => import('./pages/OfferMaster/OfferMaster.jsx'));
const WhatsAppControl = lazy(() => import('./pages/WhatsAppControl/WhatsAppControl.jsx'));
const SoftwareBrainMaster = lazy(() => import('./pages/SoftwareBrain/SoftwareBrainMaster.jsx'));

function PageLoadingFallback() {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '60vh',
        gap: '0.85rem',
        color: '#64748b'
      }}
    >
      <div
        style={{
          width: 42,
          height: 42,
          border: '3.5px solid #e2e8f0',
          borderTopColor: '#2563eb',
          borderRadius: '50%',
          animation: 'appSpin 0.7s linear infinite'
        }}
      />
      <span style={{ fontSize: '0.88rem', fontWeight: 700, color: '#475569' }}>
        Loading...
      </span>
      <style>{`
        @keyframes appSpin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

function PageTracker({ allowedScreens, currentUser }) {
  const location = useLocation();
  const lastPathRef = useRef(null);

  useEffect(() => {
    const path = location.pathname;
    if (!path) return;

    // Track active page ID for every route (authenticated and public)
    const matched = allowedScreens.find((s) => s.route_path === path);
    const resolvedId = matched ? matched.id : resolvePageIdFromPath(path);
    if (resolvedId) {
      setCurrentPageId(resolvedId);
    }

    if (!currentUser) return;
    if (path === '/' || path === '/login' || path === '/register') return;
    if (lastPathRef.current === path) return;
    lastPathRef.current = path;

    if (matched) {
      logScreenVisit({
        screen_key: matched.screen_key,
        route_path: matched.route_path,
        screen_name: matched.screen_name,
        category: matched.category,
        user_uid: currentUser.uid,
        user_name: currentUser.username || `${currentUser.first_name || ''} ${currentUser.last_name || ''}`.trim()
      })
        .then(() => {
          window.dispatchEvent(
            new CustomEvent('app_screen_visited', { detail: { screen_key: matched.screen_key } })
          );
        })
        .catch((err) => {
          console.warn('Could not log screen visit:', err.message);
        });
    }
  }, [location.pathname, allowedScreens, currentUser]);

  return null;
}

export default function App() {
  const [isNavOpen, setIsNavOpen] = useState(false);
  const [cart, setCart] = useState(() => {
    try {
      const stored = localStorage.getItem('user_cart');
      if (!stored) return [];
      const parsed = JSON.parse(stored);
      if (!Array.isArray(parsed)) return [];
      const deduped = [];
      const seen = new Set();
      for (const it of parsed) {
        if (!it || !it.uid) continue;
        if (seen.has(it.uid)) {
          const existing = deduped.find((d) => d.uid === it.uid);
          if (existing) existing.quantity = (existing.quantity || 1) + (it.quantity || 1);
        } else {
          seen.add(it.uid);
          deduped.push({ ...it });
        }
      }
      return deduped;
    } catch {
      return [];
    }
  });

  const handleAddToCart = (item, quantity = 1) => {
    const qty = Math.max(1, Number(quantity) || 1);
    setCart((prev) => {
      const existing = prev.find((p) => p.uid === item.uid);
      if (existing) {
        // Item is already in the cart; do not add duplicate item
        return prev;
      }
      const updated = [...prev, { ...item, quantity: qty }];
      localStorage.setItem('user_cart', JSON.stringify(updated));
      return updated;
    });
  };

  const handleUpdateQuantity = (stockUid, quantity) => {
    const qty = Math.max(1, Number(quantity) || 1);
    setCart((prev) => {
      const updated = prev.map((p) => (p.uid === stockUid ? { ...p, quantity: qty } : p));
      localStorage.setItem('user_cart', JSON.stringify(updated));
      return updated;
    });
  };

  const handleRemoveFromCart = (stockUid) => {
    setCart((prev) => {
      const updated = prev.filter((p) => p.uid !== stockUid);
      localStorage.setItem('user_cart', JSON.stringify(updated));
      return updated;
    });
  };

  const handleClearCart = () => {
    setCart([]);
    localStorage.removeItem('user_cart');
  };

  const handleOrderComplete = () => {
    setCart([]);
    localStorage.removeItem('user_cart');
  };

  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const stored = localStorage.getItem('auth_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const [allowedScreens, setAllowedScreens] = useState(() => {
    try {
      const stored = localStorage.getItem('cached_screens');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });
  const [loadingScreens, setLoadingScreens] = useState(false);

  const fetchAllowedScreens = useCallback(async () => {
    if (!currentUser) return;
    setLoadingScreens(true);
    try {
      const res = await getMyScreens(currentUser.uid);
      const screens = res.data || [];
      setAllowedScreens(screens);
      localStorage.setItem('cached_screens', JSON.stringify(screens));
    } catch (err) {
      console.warn('Could not load allowed screens from DB:', err.message);
    } finally {
      setLoadingScreens(false);
    }
  }, [currentUser]);

  useEffect(() => {
    if (currentUser) {
      fetchAllowedScreens();
    } else {
      setAllowedScreens([]);
      localStorage.removeItem('cached_screens');
    }

    const handlePermissionsUpdated = () => {
      fetchAllowedScreens();
    };
    window.addEventListener('app_permissions_updated', handlePermissionsUpdated);
    return () => {
      window.removeEventListener('app_permissions_updated', handlePermissionsUpdated);
    };
  }, [currentUser, fetchAllowedScreens]);

  const [theme, setTheme] = useState(() => getActiveTheme());
  const [launcherMode, setLauncherMode] = useState(() => {
    try {
      return localStorage.getItem('app_launcher_mode') || 'default';
    } catch {
      return 'default';
    }
  });
  const [isCmdOpen, setIsCmdOpen] = useState(false);

  useEffect(() => {
    // Listen for launcher mode changes
    const handleLauncherChange = (e) => {
      if (e?.detail?.launcher_mode) {
        setLauncherMode(e.detail.launcher_mode);
        localStorage.setItem('app_launcher_mode', e.detail.launcher_mode);
      }
    };
    window.addEventListener('app_launcher_mode_changed', handleLauncherChange);
    return () => window.removeEventListener('app_launcher_mode_changed', handleLauncherChange);
  }, []);

  // Centralized keyboard shortcut bindings via shortcutManager.js
  useShortcut('TOGGLE_COMMAND_PALETTE', () => {
    setIsCmdOpen((prev) => !prev);
  });

  useShortcut('CLOSE_ALL_DRAWERS', () => {
    setIsCmdOpen(false);
  });

  useEffect(() => {
    // Listen for theme changes from ControlPanel or elsewhere
    const handleThemeChange = (e) => {
      if (e?.detail?.theme) {
        setTheme(e.detail.theme);
      }
    };
    window.addEventListener('app_theme_changed', handleThemeChange);
    return () => window.removeEventListener('app_theme_changed', handleThemeChange);
  }, []);

  useEffect(() => {
    // Sync backend font family, theme, and launcher settings on mount
    getSettings()
      .then((res) => {
        if (res && res.data) {
          if (res.data.font_family) {
            applyFontFamily(res.data.font_family);
          }
          if (res.data.theme_mode) {
            const localTheme = localStorage.getItem('app_theme');
            const targetTheme = localTheme || res.data.theme_mode;
            applyTheme(targetTheme);
            setTheme(targetTheme);
            if (localTheme && localTheme !== res.data.theme_mode) {
              updateSettings({ theme_mode: localTheme }).catch(() => {});
            }
          }
          if (res.data.launcher_mode) {
            setLauncherMode(res.data.launcher_mode);
            localStorage.setItem('app_launcher_mode', res.data.launcher_mode);
          }
        }
      })
      .catch((err) => console.warn('Could not sync app settings:', err.message));
  }, []);

  const handleToggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    applyTheme(next);
    updateSettings({ theme_mode: next }).catch((err) => {
      console.warn('Could not sync theme setting to backend:', err?.message);
    });
  };

  const handleLogout = () => {
    localStorage.removeItem('auth_user');
    localStorage.removeItem('auth_token');
    localStorage.removeItem('cached_screens');
    setCurrentUser(null);
    setAllowedScreens([]);
  };

  const avatarLetter = currentUser?.first_name
    ? currentUser.first_name.charAt(0).toUpperCase()
    : currentUser?.username
    ? currentUser.username.charAt(0).toUpperCase()
    : 'U';

  return (
    <BrowserRouter>
      <NetworkStatusNotifier />
      <PageTracker allowedScreens={allowedScreens} currentUser={currentUser} />
      <CommandPaletteModal
        isOpen={isCmdOpen}
        onClose={() => setIsCmdOpen(false)}
        allowedScreens={allowedScreens}
        currentUser={currentUser}
      />
      <Suspense fallback={<PageLoadingFallback />}>
        <Routes>
        {/* Public Catalog & E-Commerce Routes */}
        <Route
          path="/catalog"
          element={
            <ProductCatalog
              currentUser={currentUser}
              onAddToCart={handleAddToCart}
              cart={cart}
              onUpdateQuantity={handleUpdateQuantity}
              onRemoveFromCart={handleRemoveFromCart}
              onClearCart={handleClearCart}
              cartCount={cart.reduce((s, i) => s + (i.quantity || 1), 0)}
            />
          }
        />
        <Route
          path="/checkout"
          element={
            <Checkout
              cart={cart}
              currentUser={currentUser}
              onOrderComplete={handleOrderComplete}
              onUpdateQuantity={handleUpdateQuantity}
              onRemoveFromCart={handleRemoveFromCart}
              onClearCart={handleClearCart}
            />
          }
        />
        <Route
          path="/track-orders"
          element={<OrderTracker currentUser={currentUser} />}
        />
        <Route
          path="/track-advances"
          element={<AdvanceTracker currentUser={currentUser} />}
        />
        <Route
          path="/my-advances"
          element={<AdvanceTracker currentUser={currentUser} />}
        />

        {/* Public Auth Routes */}
        <Route
          path="/login"
          element={
            currentUser ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <Login
                onLoginSuccess={(u) => {
                  setCurrentUser(u);
                }}
              />
            )
          }
        />
        <Route
          path="/register"
          element={
            currentUser ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <Register />
            )
          }
        />

        {/* Protected App Routes */}
        <Route
          path="/*"
          element={
            !currentUser ? (
              <Navigate to="/login" replace />
            ) : (
              <div className={`app-shell ${launcherMode === 'app_drawer' ? 'app-drawer-layout' : ''}`}>
                {launcherMode === 'app_drawer' ? (
                  <TopAppHeader
                    currentUser={currentUser}
                    theme={theme}
                    onToggleTheme={handleToggleTheme}
                    onLogout={handleLogout}
                    onOpenSearch={() => setIsCmdOpen(true)}
                    allowedScreens={allowedScreens}
                  />
                ) : (
                  <>
                    {/* Mobile Header (Hidden on PC via mobile.css) */}
                    <header className="mobile-header">
                  <div className="mobile-brand">
                    <span style={{ fontSize: '1.25rem' }}>📦</span>
                    <span className="mobile-brand-title">Inventory ERP</span>
                    <InternetSpeedBadge compact />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                    <button
                      type="button"
                      onClick={() => setIsCmdOpen(true)}
                      style={{
                        background: '#334155',
                        border: 'none',
                        color: '#38bdf8',
                        borderRadius: 6,
                        padding: '0.42rem 0.6rem',
                        fontSize: '0.9rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        lineHeight: 1
                      }}
                      title="Quick Search (Ctrl+K)"
                      aria-label="Quick Search Screens"
                    >
                      🔍
                    </button>
                    <Link to="/profile" style={{ textDecoration: 'none' }}>
                      <div style={{
                        width: 32, height: 32, borderRadius: '50%',
                        background: '#2563eb', color: '#fff',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontWeight: 700, fontSize: '0.88rem', overflow: 'hidden'
                      }}>
                        {currentUser.profile_picture ? (
                          <img
                            src={getImageUrl(currentUser.profile_picture)}
                            alt="Avatar"
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            onError={(e) => { e.target.style.display = 'none'; }}
                          />
                        ) : (
                          avatarLetter
                        )}
                      </div>
                    </Link>
                    <button
                      type="button"
                      className="mobile-menu-btn"
                      onClick={() => setIsNavOpen((prev) => !prev)}
                      aria-label="Toggle Navigation"
                    >
                      {isNavOpen ? '✕' : '☰'}
                    </button>
                  </div>
                </header>

                {/* Mobile Backdrop (Hidden on PC) */}
                {isNavOpen && (
                  <div className="mobile-nav-backdrop" onClick={() => setIsNavOpen(false)} />
                )}

                {/* Dynamic Navigation Sidebar (Loaded from DB) */}
                <nav className={`app-nav ${isNavOpen ? 'mobile-nav-open' : ''}`}>
                  <div className="app-title" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span>📦</span>
                      <span>Inventory ERP</span>
                    </div>
                    <InternetSpeedBadge compact alignRight />
                  </div>

                  {/* User Profile Card in Sidebar */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.65rem',
                    background: 'var(--nav-profile-bg)',
                    padding: '0.6rem 0.75rem',
                    borderRadius: 8,
                    marginBottom: '0.5rem',
                    border: '1px solid var(--nav-profile-border)'
                  }}>
                    <Link
                      to="/profile"
                      onClick={() => setIsNavOpen(false)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.65rem',
                        flex: 1,
                        minWidth: 0,
                        textDecoration: 'none'
                      }}
                      title="View & Edit Profile"
                    >
                      <div style={{
                        width: 36,
                        height: 36,
                        borderRadius: '50%',
                        background: '#2563eb',
                        color: '#fff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 800,
                        fontSize: '1rem',
                        flexShrink: 0,
                        overflow: 'hidden'
                      }}>
                        {currentUser.profile_picture ? (
                          <img
                            src={getImageUrl(currentUser.profile_picture)}
                            alt="Avatar"
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            onError={(e) => { e.target.style.display = 'none'; }}
                          />
                        ) : (
                          avatarLetter
                        )}
                      </div>
                      <div style={{ flex: 1, minWidth: 0, overflow: 'hidden' }}>
                        <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--nav-profile-name)', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                          {currentUser.first_name} {currentUser.last_name}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--nav-profile-role)', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                          {currentUser.role_position || 'Admin'}
                        </div>
                      </div>
                    </Link>
                    <button
                      type="button"
                      onClick={handleToggleTheme}
                      title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
                      style={{
                        background: 'var(--nav-icon-btn)',
                        color: 'var(--nav-text)',
                        border: 'none',
                        borderRadius: 6,
                        padding: '0.4rem 0.5rem',
                        fontSize: '0.85rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        lineHeight: 1
                      }}
                    >
                      {theme === 'dark' ? '☀️' : '🌙'}
                    </button>
                    <button
                      type="button"
                      onClick={handleLogout}
                      title="Log Out"
                      style={{
                        background: 'rgba(220,38,38,0.12)',
                        color: '#f87171',
                        border: '1px solid rgba(220,38,38,0.25)',
                        borderRadius: 6,
                        padding: '0.4rem 0.5rem',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        lineHeight: 1
                      }}
                    >
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M18.36 6.64a9 9 0 1 1-12.73 0" />
                        <line x1="12" y1="2" x2="12" y2="12" />
                      </svg>
                    </button>
                  </div>

                  {/* Mode-specific Launcher Rendering */}
                  {launcherMode === 'search_basis' ? (
                    <SearchBasisNav
                      allowedScreens={allowedScreens}
                      currentUser={currentUser}
                      onNavigate={() => setIsNavOpen(false)}
                      onOpenSettings={() => setIsNavOpen(false)}
                    />
                  ) : (
                    <>
                      {/* Default Launcher: Classic all left menus shown */}
                      {allowedScreens.map((s) => (
                        <NavLink
                          key={s.route_path}
                          to={s.route_path}
                          onClick={() => setIsNavOpen(false)}
                          className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
                        >
                          <span style={{ marginRight: '0.45rem' }}>{s.icon}</span>
                          <span>{s.screen_name}</span>
                        </NavLink>
                      ))}

                      {/* Software AI Brain Master Architecture Screen */}
                      <NavLink
                        to="/software-brain"
                        onClick={() => setIsNavOpen(false)}
                        className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
                        style={({ isActive }) => ({
                          marginTop: '0.5rem',
                          borderLeft: '3px solid var(--accent-purple)',
                          background: isActive ? 'rgba(124,58,237,0.18)' : 'rgba(124,58,237,0.08)',
                          color: isActive ? 'var(--accent-purple)' : 'var(--nav-text)',
                          fontWeight: isActive ? 700 : 500
                        })}
                      >
                        <span style={{ marginRight: '0.45rem' }}>🧠</span>
                        <span>Software AI Brain</span>
                      </NavLink>

                      {allowedScreens.length === 0 && !loadingScreens && (
                        <div style={{ padding: '1rem', color: 'var(--text-light)', fontSize: '0.82rem', textAlign: 'center' }}>
                          No active screens assigned.
                        </div>
                      )}
                    </>
                  )}
                </nav>
              </>
            )}

            <main className={`app-main ${launcherMode === 'app_drawer' ? 'app-main-fullwidth' : ''}`}>
                  <Routes>
                    <Route path="/" element={<Navigate to="/dashboard" replace />} />
                    
                    <Route
                      path="/dashboard"
                      element={
                        <ProtectedRoute screenKey="dashboard" allowedScreens={allowedScreens} loading={loadingScreens} currentUser={currentUser}>
                          <Dashboard currentUser={currentUser} />
                        </ProtectedRoute>
                      }
                    />

                    <Route
                      path="/company"
                      element={
                        <ProtectedRoute screenKey="company" allowedScreens={allowedScreens} loading={loadingScreens} currentUser={currentUser}>
                          <CompanyRegistration />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/employee"
                      element={
                        <ProtectedRoute screenKey="employee" allowedScreens={allowedScreens} loading={loadingScreens} currentUser={currentUser}>
                          <EmployeeMaster />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/screen-rights"
                      element={
                        <ProtectedRoute screenKey="screen_rights" allowedScreens={allowedScreens} loading={loadingScreens} currentUser={currentUser}>
                          <ScreenRightsMaster onPermissionsUpdated={fetchAllowedScreens} />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/global-screens"
                      element={
                        <ProtectedRoute screenKey="global_screens" allowedScreens={allowedScreens} loading={loadingScreens} currentUser={currentUser}>
                          <GlobalActiveScreens />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/role-master"
                      element={
                        <ProtectedRoute screenKey="role_master" allowedScreens={allowedScreens} loading={loadingScreens} currentUser={currentUser}>
                          <RoleMaster />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/bank-master"
                      element={
                        <ProtectedRoute screenKey="bank_master" allowedScreens={allowedScreens} loading={loadingScreens} currentUser={currentUser}>
                          <BankMaster />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/transaction-master"
                      element={
                        <ProtectedRoute screenKey="transaction_master" allowedScreens={allowedScreens} loading={loadingScreens} currentUser={currentUser}>
                          <TransactionMaster />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/expense-category"
                      element={
                        <ProtectedRoute screenKey="expense_category" allowedScreens={allowedScreens} loading={loadingScreens} currentUser={currentUser}>
                          <ExpenseCategoryMaster />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/size"
                      element={
                        <ProtectedRoute screenKey="size_master" allowedScreens={allowedScreens} loading={loadingScreens} currentUser={currentUser}>
                          <SizeMaster />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/dealer"
                      element={
                        <ProtectedRoute screenKey="dealer_master" allowedScreens={allowedScreens} loading={loadingScreens} currentUser={currentUser}>
                          <DealerMaster />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/customer"
                      element={
                        <ProtectedRoute screenKey="customer_master" allowedScreens={allowedScreens} loading={loadingScreens} currentUser={currentUser}>
                          <CustomerMaster />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/stock-inward"
                      element={
                        <ProtectedRoute screenKey="stock_inward" allowedScreens={allowedScreens} loading={loadingScreens} currentUser={currentUser}>
                          <StockInward />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/rate-master"
                      element={
                        <ProtectedRoute screenKey="rate_master" allowedScreens={allowedScreens} loading={loadingScreens} currentUser={currentUser}>
                          <RateMaster />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/stock-check"
                      element={
                        <ProtectedRoute screenKey="stock_check" allowedScreens={allowedScreens} loading={loadingScreens} currentUser={currentUser}>
                          <StockCheck />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/billing"
                      element={
                        <ProtectedRoute screenKey="billing" allowedScreens={allowedScreens} loading={loadingScreens} currentUser={currentUser}>
                          <Billing />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/credit-received"
                      element={
                        <ProtectedRoute screenKey="credit_received" allowedScreens={allowedScreens} loading={loadingScreens} currentUser={currentUser}>
                          <CreditReceived />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/credit-report"
                      element={
                        <ProtectedRoute screenKey="credit_report" allowedScreens={allowedScreens} loading={loadingScreens} currentUser={currentUser}>
                          <CreditReport />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/advance"
                      element={
                        <ProtectedRoute screenKey="advance" allowedScreens={allowedScreens} loading={loadingScreens} currentUser={currentUser}>
                          <Advance />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/expense"
                      element={
                        <ProtectedRoute screenKey="expense" allowedScreens={allowedScreens} loading={loadingScreens} currentUser={currentUser}>
                          <Expense />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/amount-transaction"
                      element={
                        <ProtectedRoute screenKey="amount_transaction" allowedScreens={allowedScreens} loading={loadingScreens} currentUser={currentUser}>
                          <AmountTransaction />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/profile"
                      element={
                        <ProtectedRoute screenKey="profile" allowedScreens={allowedScreens} loading={loadingScreens} currentUser={currentUser}>
                          <Profile onUserUpdated={(u) => setCurrentUser(u)} />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin-orders"
                      element={
                        <ProtectedRoute screenKey="orders_admin" allowedScreens={allowedScreens} loading={loadingScreens} currentUser={currentUser}>
                          <AdminOrders />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/accounts-reports"
                      element={
                        <ProtectedRoute screenKey="accounts_reports" allowedScreens={allowedScreens} loading={loadingScreens} currentUser={currentUser}>
                          <AccountsReports />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/dealer-payment"
                      element={
                        <ProtectedRoute screenKey="dealer_payment" allowedScreens={allowedScreens} loading={loadingScreens} currentUser={currentUser}>
                          <DealerPayment />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/control-panel"
                      element={
                        <ProtectedRoute screenKey="control_panel" allowedScreens={allowedScreens} loading={loadingScreens} currentUser={currentUser}>
                          <ControlPanel />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/product-name-master"
                      element={
                        <ProtectedRoute screenKey="product_name_master" allowedScreens={allowedScreens} loading={loadingScreens} currentUser={currentUser}>
                          <ProductNameMaster />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/design-name-master"
                      element={
                        <ProtectedRoute screenKey="design_name_master" allowedScreens={allowedScreens} loading={loadingScreens} currentUser={currentUser}>
                          <DesignNameMaster />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/offer-master"
                      element={
                        <ProtectedRoute screenKey="offer_master" allowedScreens={allowedScreens} loading={loadingScreens} currentUser={currentUser}>
                          <OfferMaster />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/whatsapp-control"
                      element={
                        <ProtectedRoute screenKey="whatsapp_control" allowedScreens={allowedScreens} loading={loadingScreens} currentUser={currentUser}>
                          <WhatsAppControl />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/whatsapp"
                      element={<Navigate to="/whatsapp-control" replace />}
                    />
                    <Route
                      path="/settings"
                      element={<Navigate to="/control-panel" replace />}
                    />

                    {/* Dedicated Software AI Brain Architecture Screen */}
                    <Route
                      path="/software-brain"
                      element={<SoftwareBrainMaster />}
                    />

                    {/* Catch-all for any unmatched/unrelated routes */}
                    <Route path="*" element={<AccessRestrictedView />} />
                  </Routes>
                  <AppFooter />
                </main>

                {/* Bottom 9-Dots App Drawer Launcher */}
                {launcherMode === 'app_drawer' && (
                  <AppDrawerLauncher
                    allowedScreens={allowedScreens}
                    currentUser={currentUser}
                  />
                )}
              </div>
            )
          }
        />
      </Routes>
    </Suspense>
  </BrowserRouter>
  );
}
