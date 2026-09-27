import { useState, useEffect, useMemo } from 'react';
import {
  getPermissionsMatrix,
  savePermissionsMatrix
} from '../../api/screen.js';
import FloatingField from '../../components/FloatingField.jsx';
import { TableContainer } from '../../components/TableLoadingOverlay.jsx';

export default function ScreenRightsMaster({ onPermissionsUpdated }) {
  const [activeTab, setActiveTab] = useState('features'); // 'features' | 'matrix'
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [screens, setScreens] = useState([]);
  const [roles, setRoles] = useState([]);
  const [matrix, setMatrix] = useState({});
  const [detailedMatrix, setDetailedMatrix] = useState({});
  const [selectedRole, setSelectedRole] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getPermissionsMatrix();
      const data = res.data || {};
      setScreens(data.screens || []);
      const roleList = data.roles || [];
      setRoles(roleList);
      setMatrix(data.matrix || {});
      setDetailedMatrix(data.detailedMatrix || {});

      // Default selected role to first non-admin role or Admin
      if (!selectedRole && roleList.length > 0) {
        const firstNonAdmin = roleList.find((r) => r !== 'Admin') || roleList[0];
        setSelectedRole(firstNonAdmin);
      }
    } catch (err) {
      setError(err.message || 'Failed to load screen rights data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Categories list
  const categories = useMemo(() => {
    const set = new Set();
    screens.forEach((s) => {
      if (s.category) set.add(s.category);
    });
    return ['ALL', ...Array.from(set)];
  }, [screens]);

  // Filtered screens based on search and category
  const filteredScreens = useMemo(() => {
    return screens
      .filter((s) => s.is_active === undefined || Boolean(s.is_active))
      .filter((s) => {
        if (selectedCategory !== 'ALL' && s.category !== selectedCategory) return false;
        if (!searchTerm.trim()) return true;
        const q = searchTerm.toLowerCase();
        return (
          (s.screen_name || '').toLowerCase().includes(q) ||
          (s.screen_key || '').toLowerCase().includes(q) ||
          (s.route_path || '').toLowerCase().includes(q) ||
          (s.category || '').toLowerCase().includes(q)
        );
      });
  }, [screens, selectedCategory, searchTerm]);

  // ── High-Level Matrix Toggle (Tab 2) ──
  const handleCellToggle = (role, screenKey) => {
    if (role === 'Admin') return; // Admin always full access
    const nextVal = !matrix[role]?.[screenKey];

    setMatrix((prev) => ({
      ...prev,
      [role]: {
        ...(prev[role] || {}),
        [screenKey]: nextVal
      }
    }));

    setDetailedMatrix((prev) => {
      const roleObj = { ...(prev[role] || {}) };
      const currentPerms = roleObj[screenKey] || {};
      roleObj[screenKey] = {
        ...currentPerms,
        can_view: nextVal
      };
      return { ...prev, [role]: roleObj };
    });
  };

  const handleSelectAllRole = (role, selectAll = true) => {
    if (role === 'Admin') return;
    setMatrix((prev) => {
      const rolePerms = { ...(prev[role] || {}) };
      filteredScreens.forEach((s) => {
        rolePerms[s.screen_key] = selectAll;
      });
      return { ...prev, [role]: rolePerms };
    });

    setDetailedMatrix((prev) => {
      const roleObj = { ...(prev[role] || {}) };
      filteredScreens.forEach((s) => {
        const cur = roleObj[s.screen_key] || {};
        roleObj[s.screen_key] = { ...cur, can_view: selectAll };
      });
      return { ...prev, [role]: roleObj };
    });
  };

  // ── Granular Feature Rights Handlers (Tab 1) ──
  const getScreenFeature = (role, screenKey) => {
    if (role === 'Admin') {
      return {
        can_view: true,
        can_edit: true,
        edit_days: 0,
        can_delete: true,
        delete_days: 0,
        can_print: true,
        print_days: 0,
        can_date_change: true,
        date_change_days: 0
      };
    }
    const def = {
      can_view: false,
      can_edit: true,
      edit_days: 0,
      can_delete: true,
      delete_days: 0,
      can_print: true,
      print_days: 0,
      can_date_change: true,
      date_change_days: 0
    };
    return detailedMatrix[role]?.[screenKey] || def;
  };

  const updateFeaturePerm = (screenKey, updates) => {
    if (selectedRole === 'Admin') return;

    setDetailedMatrix((prev) => {
      const rolePerms = { ...(prev[selectedRole] || {}) };
      const current = rolePerms[screenKey] || getScreenFeature(selectedRole, screenKey);
      rolePerms[screenKey] = {
        ...current,
        ...updates
      };
      return {
        ...prev,
        [selectedRole]: rolePerms
      };
    });

    // Also sync can_view with simple matrix
    if (updates.can_view !== undefined) {
      setMatrix((prev) => ({
        ...prev,
        [selectedRole]: {
          ...(prev[selectedRole] || {}),
          [screenKey]: Boolean(updates.can_view)
        }
      }));
    }
  };

  // Row presets (Full Access, 1-Day Provision, Read Only, Disabled)
  const applyRowPreset = (screenKey, preset) => {
    if (selectedRole === 'Admin') return;

    if (preset === 'full') {
      updateFeaturePerm(screenKey, {
        can_view: true,
        can_edit: true,
        edit_days: 0,
        can_delete: true,
        delete_days: 0,
        can_print: true,
        print_days: 0,
        can_date_change: true
      });
    } else if (preset === '1day') {
      updateFeaturePerm(screenKey, {
        can_view: true,
        can_edit: true,
        edit_days: 1, // 1 Day Provision!
        can_delete: true,
        delete_days: 1, // 1 Day Provision!
        can_print: true,
        print_days: 1,
        can_date_change: true
      });
    } else if (preset === 'readonly') {
      updateFeaturePerm(screenKey, {
        can_view: true,
        can_edit: false,
        edit_days: 0,
        can_delete: false,
        delete_days: 0,
        can_print: true,
        print_days: 0,
        can_date_change: false
      });
    } else if (preset === 'off') {
      updateFeaturePerm(screenKey, {
        can_view: false,
        can_edit: false,
        edit_days: 0,
        can_delete: false,
        delete_days: 0,
        can_print: false,
        print_days: 0,
        can_date_change: false
      });
    }
  };

  // Batch presets across all currently filtered screens for the selected role
  const applyBatchPreset = (preset) => {
    if (selectedRole === 'Admin') return;

    setDetailedMatrix((prev) => {
      const rolePerms = { ...(prev[selectedRole] || {}) };
      filteredScreens.forEach((s) => {
        if (preset === 'full') {
          rolePerms[s.screen_key] = {
            ...(rolePerms[s.screen_key] || {}),
            can_view: true,
            can_edit: true,
            edit_days: 0,
            can_delete: true,
            delete_days: 0,
            can_print: true,
            print_days: 0,
            can_date_change: true
          };
        } else if (preset === '1day') {
          rolePerms[s.screen_key] = {
            ...(rolePerms[s.screen_key] || {}),
            can_view: true,
            can_edit: true,
            edit_days: 1,
            can_delete: true,
            delete_days: 1,
            can_print: true,
            print_days: 1,
            can_date_change: true
          };
        } else if (preset === 'readonly') {
          rolePerms[s.screen_key] = {
            ...(rolePerms[s.screen_key] || {}),
            can_view: true,
            can_edit: false,
            edit_days: 0,
            can_delete: false,
            delete_days: 0,
            can_print: true,
            print_days: 0,
            can_date_change: false
          };
        } else if (preset === 'off') {
          rolePerms[s.screen_key] = {
            ...(rolePerms[s.screen_key] || {}),
            can_view: false,
            can_edit: false,
            edit_days: 0,
            can_delete: false,
            delete_days: 0,
            can_print: false,
            print_days: 0,
            can_date_change: false
          };
        }
      });
      return { ...prev, [selectedRole]: rolePerms };
    });

    if (preset === 'off' || preset === 'full' || preset === '1day' || preset === 'readonly') {
      const canView = preset !== 'off';
      setMatrix((prev) => {
        const rolePerms = { ...(prev[selectedRole] || {}) };
        filteredScreens.forEach((s) => {
          rolePerms[s.screen_key] = canView;
        });
        return { ...prev, [selectedRole]: rolePerms };
      });
    }
  };

  // ── Save Permissions Matrix & Detailed Rights ──
  const handleSaveMatrix = async () => {
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await savePermissionsMatrix(matrix, detailedMatrix);
      if (res?.data) {
        setMatrix(res.data.matrix || matrix);
        setDetailedMatrix(res.data.detailedMatrix || detailedMatrix);
      }
      setSuccess('✓ Page basic settings & feature rights saved successfully!');

      // Dispatch real-time event for immediate update across pages
      window.dispatchEvent(new CustomEvent('app_permissions_updated'));

      if (onPermissionsUpdated) {
        onPermissionsUpdated();
      }
      setTimeout(() => setSuccess(null), 4000);
    } catch (err) {
      setError(err.message || 'Failed to save permissions');
    } finally {
      setSaving(false);
    }
  };

  const isAdminRole = selectedRole === 'Admin';

  return (
    <div className="page" style={{ maxWidth: '1440px', margin: '0 auto', paddingBottom: '3rem' }}>
      {/* ── Page Header ── */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          marginBottom: '1.25rem'
        }}
      >
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', margin: 0 }}>
            <span>🛡️</span> Screen Rights & Page Basic Settings
          </h1>
          <p style={{ margin: '0.25rem 0 0 0', color: '#64748b', fontSize: '0.88rem' }}>
            Configure database-driven page visibility, role permissions (View, Edit, Delete, Date Change, Print), and 1-day entry date provisions
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.6rem' }}>
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            style={{
              padding: '0.55rem 0.95rem',
              background: '#f1f5f9',
              color: '#334155',
              border: '1px solid #cbd5e1',
              borderRadius: 7,
              fontSize: '0.88rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            ↻ Refresh
          </button>
          <button
            type="button"
            onClick={handleSaveMatrix}
            disabled={saving || loading}
            style={{
              padding: '0.6rem 1.4rem',
              background: '#16a34a',
              color: '#fff',
              border: 'none',
              borderRadius: 7,
              fontSize: '0.92rem',
              fontWeight: 700,
              cursor: saving || loading ? 'not-allowed' : 'pointer',
              boxShadow: '0 2px 6px rgba(22, 163, 74, 0.25)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem'
            }}
          >
            {saving ? 'Saving…' : '💾 Save Page Rights'}
          </button>
        </div>
      </div>

      {error && <div className="field-error" style={{ marginBottom: '1rem' }}>{error}</div>}
      {success && (
        <div
          style={{
            background: '#dcfce7',
            border: '1px solid #86efac',
            color: '#15803d',
            padding: '0.75rem 1rem',
            borderRadius: 8,
            marginBottom: '1rem',
            fontWeight: 600,
            fontSize: '0.92rem',
            boxShadow: '0 2px 4px rgba(21, 128, 61, 0.08)'
          }}
        >
          {success}
        </div>
      )}

      {/* ── Tabs Navigation ── */}
      <div
        style={{
          display: 'flex',
          gap: '0.5rem',
          borderBottom: '2px solid #e2e8f0',
          marginBottom: '1.25rem'
        }}
      >
        <button
          type="button"
          onClick={() => setActiveTab('features')}
          style={{
            padding: '0.7rem 1.3rem',
            border: 'none',
            background: 'none',
            borderBottom: activeTab === 'features' ? '3px solid #2563eb' : '3px solid transparent',
            color: activeTab === 'features' ? '#2563eb' : '#64748b',
            fontWeight: 700,
            fontSize: '0.95rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            marginBottom: -2
          }}
        >
          <span>⚙️</span> Page Basic Settings (View, Edit, Delete, Print, Date)
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('matrix')}
          style={{
            padding: '0.7rem 1.3rem',
            border: 'none',
            background: 'none',
            borderBottom: activeTab === 'matrix' ? '3px solid #2563eb' : '3px solid transparent',
            color: activeTab === 'matrix' ? '#2563eb' : '#64748b',
            fontWeight: 700,
            fontSize: '0.95rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            marginBottom: -2
          }}
        >
          <span>📊</span> Screen Access Matrix (Role Grid)
        </button>
      </div>

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* ── TAB 1: PAGE BASIC SETTINGS (FEATURE RIGHTS) ─────────────── */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {activeTab === 'features' && (
        <div>
          {/* Controls Bar: Role Selector, Search & Presets */}
          <div
            style={{
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: 10,
              padding: '1.1rem 1.25rem',
              marginBottom: '1.25rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
              {/* Role Dropdown */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <label style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--text-main, #1e293b)' }}>
                  Select Employee Role:
                </label>
                <select
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value)}
                  style={{
                    padding: '0.55rem 1rem',
                    borderRadius: 7,
                    border: '1.5px solid #cbd5e1',
                    fontSize: '0.95rem',
                    fontWeight: 700,
                    color: '#0f172a',
                    background: '#fff',
                    cursor: 'pointer'
                  }}
                >
                  {roles.map((r) => (
                    <option key={r} value={r}>
                      {r === 'Admin' ? '👑 Admin (Full Access)' : r}
                    </option>
                  ))}
                </select>
                {isAdminRole && (
                  <span style={{ fontSize: '0.82rem', color: '#0284c7', background: '#e0f2fe', padding: '0.2rem 0.6rem', borderRadius: 5, fontWeight: 600 }}>
                    ℹ️ Admin role has full unrestricted rights across all features.
                  </span>
                )}
              </div>

              {/* Search Bar */}
              <div style={{ width: '320px' }}>
                <FloatingField
                  label="Search screen name, path, category…"
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>

            {/* Quick Presets Bar */}
            {!isAdminRole && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', paddingTop: '0.5rem', borderTop: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#64748b' }}>
                    QUICK PRESETS FOR {selectedRole.toUpperCase()}:
                  </span>
                  <button
                    type="button"
                    onClick={() => applyBatchPreset('full')}
                    style={{ background: '#eff6ff', border: '1px solid #bfdbfe', color: '#1d4ed8', padding: '0.3rem 0.7rem', borderRadius: 5, fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}
                    title="Allow View, Edit, Delete, Print, Date on all filtered screens"
                  >
                    🌟 Full Access
                  </button>
                  <button
                    type="button"
                    onClick={() => applyBatchPreset('1day')}
                    style={{ background: '#fefce8', border: '1px solid #fef08a', color: '#a16207', padding: '0.3rem 0.7rem', borderRadius: 5, fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}
                    title="Set View=On, Edit=1 Day, Delete=1 Day, Print=1 Day Provision"
                  >
                    ⏱️ 1-Day Edit & Delete Provision
                  </button>
                  <button
                    type="button"
                    onClick={() => applyBatchPreset('readonly')}
                    style={{ background: '#f8fafc', border: '1px solid #cbd5e1', color: '#475569', padding: '0.3rem 0.7rem', borderRadius: 5, fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}
                    title="Allow View and Print only (Edit and Delete disabled)"
                  >
                    👁️ Read Only (No Edit/Delete)
                  </button>
                  <button
                    type="button"
                    onClick={() => applyBatchPreset('off')}
                    style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', padding: '0.3rem 0.7rem', borderRadius: 5, fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}
                    title="Disable access completely"
                  >
                    🚫 Disable All
                  </button>
                </div>

                {/* Category Pills */}
                <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                  {categories.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setSelectedCategory(c)}
                      style={{
                        padding: '0.25rem 0.6rem',
                        borderRadius: 4,
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        border: '1px solid',
                        borderColor: selectedCategory === c ? '#2563eb' : '#cbd5e1',
                        background: selectedCategory === c ? '#2563eb' : '#fff',
                        color: selectedCategory === c ? '#fff' : '#475569',
                        cursor: 'pointer'
                      }}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Granular Feature Table */}
          <TableContainer loading={loading} text="Loading page basic settings…" subtext="Fetching role permissions">
            <table className="data-table" style={{ borderCollapse: 'collapse', width: '100%', fontSize: '0.88rem' }}>
              <thead>
                <tr style={{ background: 'var(--table-head-bg, #f1f5f9)', color: 'var(--text-heading, #0f172a)' }}>
                  <th style={{ padding: '0.75rem 0.8rem', textAlign: 'left', width: '220px' }}>Screen Name & Route</th>
                  <th style={{ padding: '0.75rem 0.8rem', textAlign: 'center', width: '90px' }}>Category</th>
                  <th style={{ padding: '0.75rem 0.8rem', textAlign: 'center', width: '110px' }}>View Access</th>
                  <th style={{ padding: '0.75rem 0.8rem', textAlign: 'center', width: '170px' }}>Edit Option</th>
                  <th style={{ padding: '0.75rem 0.8rem', textAlign: 'center', width: '170px' }}>Delete Option</th>
                  <th style={{ padding: '0.75rem 0.8rem', textAlign: 'center', width: '150px' }}>Print Option</th>
                  <th style={{ padding: '0.75rem 0.8rem', textAlign: 'center', width: '120px' }}>Date Change</th>
                  {!isAdminRole && (
                    <th style={{ padding: '0.75rem 0.8rem', textAlign: 'center', width: '150px' }}>Presets</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {filteredScreens.map((s, idx) => {
                  const feat = getScreenFeature(selectedRole, s.screen_key);
                  const isViewOn = feat.can_view;
                  const isEditOn = feat.can_edit;
                  const editDays = feat.edit_days || 0;
                  const isDeleteOn = feat.can_delete;
                  const deleteDays = feat.delete_days || 0;
                  const isPrintOn = feat.can_print;
                  const printDays = feat.print_days || 0;
                  const isDateOn = feat.can_date_change;

                  return (
                    <tr
                      key={s.screen_key}
                      style={{
                        background: !isViewOn && !isAdminRole ? 'rgba(241, 245, 249, 0.45)' : 'transparent',
                        opacity: !isViewOn && !isAdminRole ? 0.75 : 1
                      }}
                    >
                      {/* Screen Name */}
                      <td style={{ padding: '0.65rem 0.8rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span style={{ fontSize: '1.2rem' }}>{s.icon}</span>
                          <div>
                            <span style={{ fontWeight: 700, color: 'var(--text-heading, #0f172a)' }}>
                              {s.screen_name}
                            </span>
                            <div style={{ fontSize: '0.75rem', color: '#64748b', fontFamily: 'monospace' }}>
                              {s.route_path}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Category */}
                      <td style={{ padding: '0.65rem 0.6rem', textAlign: 'center' }}>
                        <span
                          style={{
                            background: '#f1f5f9',
                            color: '#475569',
                            padding: '0.15rem 0.5rem',
                            borderRadius: 4,
                            fontSize: '0.75rem',
                            fontWeight: 600
                          }}
                        >
                          {s.category}
                        </span>
                      </td>

                      {/* VIEW RIGHT */}
                      <td style={{ padding: '0.65rem 0.6rem', textAlign: 'center' }}>
                        <label
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            cursor: isAdminRole ? 'default' : 'pointer'
                          }}
                        >
                          <input
                            type="checkbox"
                            disabled={isAdminRole}
                            checked={isAdminRole ? true : isViewOn}
                            onChange={(e) => updateFeaturePerm(s.screen_key, { can_view: e.target.checked })}
                            style={{ width: 17, height: 17, accentColor: '#16a34a' }}
                          />
                          <span
                            style={{
                              fontSize: '0.8rem',
                              fontWeight: 700,
                              color: isViewOn || isAdminRole ? '#16a34a' : '#94a3b8'
                            }}
                          >
                            {isViewOn || isAdminRole ? 'Allowed' : 'Disabled'}
                          </span>
                        </label>
                      </td>

                      {/* EDIT RIGHT + 1-DAY PROVISION */}
                      <td style={{ padding: '0.65rem 0.6rem' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                          <label
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              cursor: isAdminRole ? 'default' : 'pointer'
                            }}
                          >
                            <input
                              type="checkbox"
                              disabled={isAdminRole}
                              checked={isAdminRole ? true : isEditOn}
                              onChange={(e) => updateFeaturePerm(s.screen_key, { can_edit: e.target.checked })}
                              style={{ width: 16, height: 16, accentColor: '#2563eb' }}
                            />
                            <span style={{ fontSize: '0.82rem', fontWeight: 600, color: isEditOn || isAdminRole ? 'var(--text-main, #1e293b)' : 'var(--text-light, #94a3b8)' }}>
                              {isEditOn || isAdminRole ? 'Edit On' : 'Edit Off'}
                            </span>
                          </label>

                          {!isAdminRole && isEditOn && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                              <button
                                type="button"
                                onClick={() => updateFeaturePerm(s.screen_key, { edit_days: editDays === 1 ? 0 : 1 })}
                                style={{
                                  padding: '1px 6px',
                                  fontSize: '0.72rem',
                                  borderRadius: 4,
                                  border: '1px solid',
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                  borderColor: editDays === 1 ? '#eab308' : 'var(--border-card, #cbd5e1)',
                                  background: editDays === 1 ? 'rgba(234, 179, 8, 0.15)' : 'var(--bg-card-subtle, #f8fafc)',
                                  color: editDays === 1 ? '#eab308' : 'var(--text-muted, #64748b)'
                                }}
                                title="Toggle 1-Day Provision (Only records entered within 1 day can be edited)"
                              >
                                {editDays === 1 ? '⏱️ 1-Day Only' : '∞ Unlimited'}
                              </button>
                            </div>
                          )}
                        </div>
                      </td>

                      {/* DELETE RIGHT + 1-DAY PROVISION */}
                      <td style={{ padding: '0.65rem 0.6rem' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                          <label
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              cursor: isAdminRole ? 'default' : 'pointer'
                            }}
                          >
                            <input
                              type="checkbox"
                              disabled={isAdminRole}
                              checked={isAdminRole ? true : isDeleteOn}
                              onChange={(e) => updateFeaturePerm(s.screen_key, { can_delete: e.target.checked })}
                              style={{ width: 16, height: 16, accentColor: '#dc2626' }}
                            />
                            <span style={{ fontSize: '0.82rem', fontWeight: 600, color: isDeleteOn || isAdminRole ? 'var(--text-main, #1e293b)' : 'var(--text-light, #94a3b8)' }}>
                              {isDeleteOn || isAdminRole ? 'Delete On' : 'Delete Off'}
                            </span>
                          </label>

                          {!isAdminRole && isDeleteOn && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                              <button
                                type="button"
                                onClick={() => updateFeaturePerm(s.screen_key, { delete_days: deleteDays === 1 ? 0 : 1 })}
                                style={{
                                  padding: '1px 6px',
                                  fontSize: '0.72rem',
                                  borderRadius: 4,
                                  border: '1px solid',
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                  borderColor: deleteDays === 1 ? '#eab308' : '#cbd5e1',
                                  background: deleteDays === 1 ? '#fefce8' : '#f8fafc',
                                  color: deleteDays === 1 ? '#a16207' : '#64748b'
                                }}
                                title="Toggle 1-Day Provision (Only records entered within 1 day can be deleted)"
                              >
                                {deleteDays === 1 ? '⏱️ 1-Day Only' : '∞ Unlimited'}
                              </button>
                            </div>
                          )}
                        </div>
                      </td>

                      {/* PRINT RIGHT */}
                      <td style={{ padding: '0.65rem 0.6rem' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                          <label
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              cursor: isAdminRole ? 'default' : 'pointer'
                            }}
                          >
                            <input
                              type="checkbox"
                              disabled={isAdminRole}
                              checked={isAdminRole ? true : isPrintOn}
                              onChange={(e) => updateFeaturePerm(s.screen_key, { can_print: e.target.checked })}
                              style={{ width: 16, height: 16, accentColor: '#0284c7' }}
                            />
                            <span style={{ fontSize: '0.82rem', fontWeight: 600, color: isPrintOn || isAdminRole ? '#1e293b' : '#94a3b8' }}>
                              {isPrintOn || isAdminRole ? 'Print On' : 'Print Off'}
                            </span>
                          </label>

                          {!isAdminRole && isPrintOn && (
                            <button
                              type="button"
                              onClick={() => updateFeaturePerm(s.screen_key, { print_days: printDays === 1 ? 0 : 1 })}
                              style={{
                                padding: '1px 6px',
                                fontSize: '0.72rem',
                                borderRadius: 4,
                                border: '1px solid',
                                fontWeight: 700,
                                cursor: 'pointer',
                                borderColor: printDays === 1 ? '#eab308' : '#cbd5e1',
                                background: printDays === 1 ? '#fefce8' : '#f8fafc',
                                color: printDays === 1 ? '#a16207' : '#64748b'
                              }}
                              title="Toggle 1-Day Print Limit"
                            >
                              {printDays === 1 ? '⏱️ 1-Day Limit' : '∞ Unlimited'}
                            </button>
                          )}
                        </div>
                      </td>

                      {/* DATE CHANGE RIGHT */}
                      <td style={{ padding: '0.65rem 0.6rem', textAlign: 'center' }}>
                        <label
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            cursor: isAdminRole ? 'default' : 'pointer'
                          }}
                        >
                          <input
                            type="checkbox"
                            disabled={isAdminRole}
                            checked={isAdminRole ? true : isDateOn}
                            onChange={(e) => updateFeaturePerm(s.screen_key, { can_date_change: e.target.checked })}
                            style={{ width: 16, height: 16, accentColor: '#7c3aed' }}
                          />
                          <span style={{ fontSize: '0.82rem', fontWeight: 600, color: isDateOn || isAdminRole ? '#1e293b' : '#94a3b8' }}>
                            {isDateOn || isAdminRole ? 'Allowed' : 'Disabled'}
                          </span>
                        </label>
                      </td>

                      {/* Quick Row Presets */}
                      {!isAdminRole && (
                        <td style={{ padding: '0.65rem 0.6rem', textAlign: 'center' }}>
                          <div style={{ display: 'flex', gap: '3px', justifyContent: 'center' }}>
                            <button
                              type="button"
                              onClick={() => applyRowPreset(s.screen_key, 'full')}
                              style={{ background: '#eff6ff', border: '1px solid #bfdbfe', color: '#1e40af', padding: '1px 5px', borderRadius: 3, fontSize: '0.7rem', fontWeight: 700, cursor: 'pointer' }}
                              title="Allow All Actions"
                            >
                              All
                            </button>
                            <button
                              type="button"
                              onClick={() => applyRowPreset(s.screen_key, '1day')}
                              style={{ background: '#fefce8', border: '1px solid #fef08a', color: '#854d0e', padding: '1px 5px', borderRadius: 3, fontSize: '0.7rem', fontWeight: 700, cursor: 'pointer' }}
                              title="1-Day Edit & Delete Provision"
                            >
                              1-Day
                            </button>
                            <button
                              type="button"
                              onClick={() => applyRowPreset(s.screen_key, 'readonly')}
                              style={{ background: '#f1f5f9', border: '1px solid #cbd5e1', color: '#334155', padding: '1px 5px', borderRadius: 3, fontSize: '0.7rem', fontWeight: 700, cursor: 'pointer' }}
                              title="View & Print Only"
                            >
                              View
                            </button>
                            <button
                              type="button"
                              onClick={() => applyRowPreset(s.screen_key, 'off')}
                              style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', padding: '1px 5px', borderRadius: 3, fontSize: '0.7rem', fontWeight: 700, cursor: 'pointer' }}
                              title="Disable Screen"
                            >
                              Off
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
                {filteredScreens.length === 0 && (
                  <tr>
                    <td colSpan={isAdminRole ? 7 : 8} style={{ textAlign: 'center', color: '#94a3b8', padding: '2.5rem' }}>
                      No screens found matching the search filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </TableContainer>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* ── TAB 2: SCREEN ACCESS MATRIX (OVERVIEW GRID) ─────────────── */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {activeTab === 'matrix' && (
        <div>
          {/* Search Bar */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '1rem' }}>
            <div style={{ width: '320px' }}>
              <FloatingField
                label="Search screens by name / category…"
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          <TableContainer loading={loading} text="Loading permissions matrix…" subtext="Fetching role screen rights">
            <table className="data-table" style={{ borderCollapse: 'collapse', width: '100%' }}>
              <thead>
                <tr style={{ background: 'var(--table-head-bg, #f1f5f9)', color: 'var(--text-heading, #0f172a)' }}>
                  <th style={{ padding: '0.65rem 0.8rem', textAlign: 'left', minWidth: '180px' }}>Screen Name</th>
                  <th style={{ padding: '0.65rem 0.6rem', textAlign: 'left', width: '100px' }}>Category</th>
                  <th style={{ padding: '0.65rem 0.6rem', textAlign: 'center', width: '85px' }}>Active</th>
                  {roles.map((role) => (
                    <th key={role} style={{ padding: '0.65rem 0.6rem', textAlign: 'center', minWidth: '110px' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.2rem' }}>
                        <span style={{ fontWeight: 700 }}>{role}</span>
                        {role !== 'Admin' && (
                          <div style={{ display: 'flex', gap: '4px', fontSize: '0.68rem' }}>
                            <button
                              type="button"
                              onClick={() => handleSelectAllRole(role, true)}
                              style={{ background: 'var(--bg-card-hover, #e2e8f0)', color: 'var(--accent-sky, #2563eb)', border: '1px solid var(--border-card, #cbd5e1)', padding: '1px 5px', borderRadius: 3, cursor: 'pointer' }}
                              title="Select all screens for this role"
                            >
                              All
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSelectAllRole(role, false)}
                              style={{ background: 'var(--bg-card-hover, #e2e8f0)', color: '#ef4444', border: '1px solid var(--border-card, #cbd5e1)', padding: '1px 5px', borderRadius: 3, cursor: 'pointer' }}
                              title="Clear all screens for this role"
                            >
                              None
                            </button>
                          </div>
                        )}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredScreens.map((s) => {
                  return (
                    <tr key={s.screen_key}>
                      <td style={{ padding: '0.55rem 0.8rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span style={{ fontSize: '1.15rem' }}>{s.icon}</span>
                          <div>
                            <span style={{ fontWeight: 600, color: 'var(--text-heading, #0f172a)' }}>{s.screen_name}</span>
                            <div style={{ fontSize: '0.72rem', color: '#94a3b8', fontFamily: 'monospace' }}>{s.route_path}</div>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: '0.55rem 0.6rem' }}>
                        <span
                          style={{
                            background: 'var(--bg-card-subtle, #f1f5f9)',
                            color: 'var(--text-secondary, #475569)',
                            padding: '0.15rem 0.45rem',
                            borderRadius: 4,
                            fontSize: '0.75rem',
                            fontWeight: 600
                          }}
                        >
                          {s.category}
                        </span>
                      </td>
                      <td style={{ padding: '0.55rem 0.6rem', textAlign: 'center' }}>
                        <span style={{ color: '#16a34a', fontSize: '0.78rem', fontWeight: 700 }}>● Active</span>
                      </td>

                      {roles.map((role) => {
                        const isAdmin = role === 'Admin';
                        const isChecked = isAdmin ? true : Boolean(matrix[role]?.[s.screen_key]);

                        return (
                          <td
                            key={`${role}-${s.screen_key}`}
                            style={{
                              padding: '0.55rem 0.6rem',
                              textAlign: 'center',
                              background: isAdmin
                                ? 'var(--bg-card-subtle, rgba(255, 255, 255, 0.03))'
                                : isChecked
                                ? 'var(--cell-checked-bg, rgba(34, 197, 94, 0.15))'
                                : 'transparent',
                              cursor: isAdmin ? 'default' : 'pointer'
                            }}
                            onClick={() => !isAdmin && handleCellToggle(role, s.screen_key)}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              disabled={isAdmin}
                              onChange={() => handleCellToggle(role, s.screen_key)}
                              style={{
                                width: 17,
                                height: 17,
                                cursor: isAdmin ? 'default' : 'pointer',
                                accentColor: '#16a34a'
                              }}
                            />
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
                {filteredScreens.length === 0 && (
                  <tr>
                    <td colSpan={roles.length + 3} style={{ textAlign: 'center', color: '#94a3b8', padding: '2rem' }}>
                      No screens matching filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </TableContainer>
        </div>
      )}
    </div>
  );
}
