import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  listDesignNames,
  createDesignName,
  updateDesignName,
  deleteDesignName
} from '../../api/designName.js';
import { listProductNames } from '../../api/productName.js';
import ColumnVisibility, { useColumnVisibility } from '../../components/ColumnVisibility.jsx';
import FloatingField from '../../components/FloatingField.jsx';
import SearchableSelect from '../../components/SearchableSelect.jsx';
import { TableContainer } from '../../components/TableLoadingOverlay.jsx';
import usePagePermissions from '../../utils/permissionManager.js';

const DESIGN_COLS = [
  { key: 'sno', label: 'S.No', defaultVisible: true },
  { key: 'design_name', label: 'Design Name', defaultVisible: true },
  { key: 'design_code', label: 'Design Code', defaultVisible: true },
  { key: 'product_name', label: 'Product Category', defaultVisible: true },
  { key: 'color_tone', label: 'Color / Tone', defaultVisible: true },
  { key: 'description', label: 'Description', defaultVisible: true },
  { key: 'is_active', label: 'Status', defaultVisible: true },
  { key: 'created_at', label: 'Date Added', defaultVisible: true },
  { key: 'actions', label: 'Actions', defaultVisible: true }
];

function IconEdit() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="15" height="15">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
    </svg>
  );
}

function IconTrash() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="15" height="15">
      <polyline points="3 6 5 6 21 6"/>
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
      <path d="M10 11v6"/><path d="M14 11v6"/>
      <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
    </svg>
  );
}

export default function DesignNameMaster() {
  const navigate = useNavigate();
  const urlParams = new URLSearchParams(window.location.search);
  const isFromStockInward = urlParams.get('from') === 'stock-inward' ||
    Boolean(window.opener && !window.opener.closed);

  const handleReturnToStockInward = () => {
    if (window.opener && !window.opener.closed) {
      try {
        window.opener.focus();
      } catch (err) {}
      window.close();
    } else {
      navigate('/stock-inward');
    }
  };

  // Form State
  const [productNameUid, setProductNameUid] = useState('');
  const [designName, setDesignName]         = useState('');
  const [designCode, setDesignCode]         = useState('');
  const [colorTone, setColorTone]           = useState('');
  const [description, setDescription]       = useState('');
  const [isActive, setIsActive]             = useState(true);
  const [editingUid, setEditingUid]         = useState(null);

  // Products lookup options
  const [productOptions, setProductOptions] = useState([]);

  // Table & Filter State
  const [designs, setDesigns]               = useState([]);
  const [total, setTotal]                   = useState(0);
  const [page, setPage]                     = useState(1);
  const [pageSize, setPageSize]             = useState(15);
  const [search, setSearch]                 = useState('');
  const [productFilter, setProductFilter]   = useState('');
  const [statusFilter, setStatusFilter]     = useState('');
  const [loading, setLoading]               = useState(false);
  const [saving, setSaving]                 = useState(false);
  const [error, setError]                   = useState(null);
  const [success, setSuccess]               = useState(null);

  // Delete Modal
  const [deleteTarget, setDeleteTarget]     = useState(null);

  const { canEdit, canDelete, checkActionAllowed } = usePagePermissions('design_name_master');

  const { visibleColumns, toggleColumn, resetColumns, isVisible } = useColumnVisibility(
    'design_name_columns',
    DESIGN_COLS
  );

  const loadProductsList = async () => {
    try {
      const res = await listProductNames(1, 100, { all: true, isActive: 1 });
      const opts = (res.data || []).map((p) => ({
        value: p.uid,
        label: p.product_name,
        sublabel: p.product_code ? `Code: ${p.product_code}` : ''
      }));
      setProductOptions(opts);
    } catch (err) {
      console.error('Failed to load products for dropdown:', err);
    }
  };

  const loadDesigns = async (p = page, opts = {}) => {
    setLoading(true);
    try {
      const ps = opts.pageSize ?? pageSize;
      const s  = opts.search !== undefined ? opts.search : search;
      const pf = opts.productFilter !== undefined ? opts.productFilter : productFilter;
      const sf = opts.statusFilter !== undefined ? opts.statusFilter : statusFilter;

      const res = await listDesignNames(p, ps, {
        search: s,
        product_name_uid: pf,
        isActive: sf
      });
      setDesigns(res.data || []);
      setTotal(res.total || 0);
      setPage(res.page || p);
    } catch (err) {
      setError(`Failed to load design names: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProductsList();
    const urlParams = new URLSearchParams(window.location.search);
    const initialProductUid = urlParams.get('product_uid');
    if (initialProductUid) {
      setProductNameUid(initialProductUid);
      setProductFilter(initialProductUid);
      loadDesigns(1, { productFilter: initialProductUid });
    } else {
      loadDesigns(1);
    }
  }, []);

  const resetForm = () => {
    setProductNameUid('');
    setDesignName('');
    setDesignCode('');
    setColorTone('');
    setDescription('');
    setIsActive(true);
    setEditingUid(null);
    setError(null);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!productNameUid) {
      setError('Please select a Product Category.');
      return;
    }

    const trimmedDesignName = designName.trim();
    if (!trimmedDesignName) {
      setError('Design Name is required.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        product_name_uid: productNameUid,
        design_name: trimmedDesignName,
        design_code: designCode.trim(),
        color_tone: colorTone.trim(),
        description: description.trim(),
        is_active: isActive ? 1 : 0
      };

      if (editingUid) {
        await updateDesignName(editingUid, payload);
        setSuccess(`Design "${trimmedDesignName}" updated successfully!`);
        try {
          const bc = new BroadcastChannel('erp_master_updates');
          bc.postMessage({
            type: 'DESIGN_UPDATED',
            uid: editingUid,
            name: trimmedDesignName,
            product_uid: productNameUid
          });
          bc.close();
        } catch (e) {}
        try {
          localStorage.setItem('last_master_update', JSON.stringify({
            type: 'DESIGN_UPDATED',
            uid: editingUid,
            name: trimmedDesignName,
            product_uid: productNameUid,
            ts: Date.now()
          }));
        } catch (e) {}
      } else {
        const res = await createDesignName(payload);
        const newUid = res?.data?.uid;
        setSuccess(`Design "${trimmedDesignName}" created successfully!`);

        try {
          const bc = new BroadcastChannel('erp_master_updates');
          bc.postMessage({
            type: 'DESIGN_CREATED',
            uid: newUid,
            name: trimmedDesignName,
            product_uid: productNameUid
          });
          bc.close();
        } catch (e) {}
        try {
          localStorage.setItem('last_master_update', JSON.stringify({
            type: 'DESIGN_CREATED',
            uid: newUid,
            name: trimmedDesignName,
            product_uid: productNameUid,
            ts: Date.now()
          }));
        } catch (e) {}
      }

      resetForm();
      await loadDesigns(editingUid ? page : 1);

      if (isFromStockInward) {
        setSuccess(`Design "${trimmedDesignName}" saved! Automatically returning to Stock Inward...`);
        if (window.opener && !window.opener.closed) {
          try {
            window.opener.focus();
          } catch (e) {}
        }
        setTimeout(() => {
          handleReturnToStockInward();
        }, 500);
      } else {
        setTimeout(() => setSuccess(null), 4000);
      }
    } catch (err) {
      setError(err.message || 'Failed to save design name');
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (item) => {
    setEditingUid(item.uid);
    setProductNameUid(item.product_name_uid || '');
    setDesignName(item.design_name || '');
    setDesignCode(item.design_code || '');
    setColorTone(item.color_tone || '');
    setDescription(item.description || '');
    setIsActive(Boolean(item.is_active));
    setError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteDesignName(deleteTarget.uid);
      setDeleteTarget(null);
      await loadDesigns(page);
      setSuccess(`Design "${deleteTarget.design_name}" deleted successfully.`);
      setTimeout(() => setSuccess(null), 4000);
    } catch (err) {
      setError(`Failed to delete design: ${err.message}`);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const startRecord = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const endRecord = Math.min(page * pageSize, total);

  return (
    <div className="page-container">
      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', margin: 0 }}>
            <span>🎨</span> Design Name Master
          </h1>
          <p style={{ margin: '0.25rem 0 0 0', color: 'var(--text-secondary, #64748b)', fontSize: '0.88rem' }}>
            Catalog design patterns, textures, wood grains, marble veining, and color styles linked to master products
          </p>
        </div>
      </div>

      {isFromStockInward && (
        <div style={{
          background: 'rgba(56, 189, 248, 0.12)',
          border: '1px solid rgba(56, 189, 248, 0.35)',
          borderRadius: '8px',
          padding: '0.65rem 1rem',
          marginBottom: '1rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.75rem',
          flexWrap: 'wrap'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.88rem' }}>
            <span>📦</span>
            <span>Opened from <strong>Stock Inward</strong>. Saving will automatically return you to Stock Inward with this design selected.</span>
          </div>
          <button
            type="button"
            onClick={handleReturnToStockInward}
            className="btn btn-secondary"
            style={{ padding: '0.35rem 0.8rem', fontSize: '0.82rem', cursor: 'pointer' }}
          >
            ← Return to Stock Inward
          </button>
        </div>
      )}

      {error && <div className="field-error" style={{ marginBottom: '1rem' }}>{error}</div>}
      {success && (
        <div style={{ background: '#dcfce7', border: '1px solid #86efac', color: '#15803d', padding: '0.6rem 1rem', borderRadius: 6, marginBottom: '1rem', fontWeight: 600, fontSize: '0.9rem' }}>
          ✓ {success}
        </div>
      )}

      {/* ── Entry Form Card ── */}
      <form onSubmit={handleSave} className="form-card" style={{ marginBottom: '2rem', background: 'var(--bg-card)', border: '1px solid var(--border-card)', borderRadius: 10, padding: '1.25rem', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
        <h2 style={{ fontSize: '1.05rem', margin: '0 0 1.25rem 0', color: 'var(--text-heading, #1e293b)', borderBottom: '1px solid var(--border-card, #f1f5f9)', paddingBottom: '0.5rem' }}>
          {editingUid ? '✏️ Edit Design Pattern' : '➕ Add New Design Pattern'}
        </h2>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
              Product Category *
            </label>
            <SearchableSelect
              options={productOptions}
              value={productNameUid}
              onChange={(val) => setProductNameUid(val)}
              placeholder="-- Select Product --"
              required
            />
          </div>

          <FloatingField
            label="Design Name *"
            value={designName}
            onChange={(e) => setDesignName(e.target.value)}
            required
            placeholder="e.g. Royal Oak Wood, Statuario White"
            style={{ marginBottom: 0 }}
          />

          <FloatingField
            label="Design Code / Number"
            value={designCode}
            onChange={(e) => setDesignCode(e.target.value)}
            placeholder="e.g. ROW-101, ST-204"
            style={{ marginBottom: 0 }}
          />

          <FloatingField
            label="Color Tone / Finish"
            value={colorTone}
            onChange={(e) => setColorTone(e.target.value)}
            placeholder="e.g. Warm Amber, High Gloss Grey"
            style={{ marginBottom: 0 }}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '1rem', alignItems: 'center', marginBottom: '1.25rem' }}>
          <FloatingField
            label="Design Description / Visual Details"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            isTextarea
            rows={2}
            placeholder="Texture details, grain direction, recommended applications..."
            style={{ marginBottom: 0 }}
          />

          <div style={{ display: 'flex', alignItems: 'center', height: '100%', padding: '0 0.5rem' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', userSelect: 'none', fontWeight: 500, fontSize: '0.92rem', color: 'var(--text-primary)' }}>
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                style={{ width: '18px', height: '18px', cursor: 'pointer', accentColor: 'var(--primary-color, #2563eb)' }}
              />
              Active in Catalog
            </label>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
          {editingUid && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={resetForm}
              disabled={saving}
              style={{ padding: '0.6rem 1.2rem' }}
            >
              Cancel
            </button>
          )}
          {(!editingUid || canEdit) && (
            <button
              type="submit"
              className="btn btn-primary"
              disabled={saving || (editingUid && !canEdit)}
              style={{ padding: '0.6rem 1.5rem', fontWeight: 700 }}
            >
              {saving ? 'Saving…' : editingUid ? '✓ Update Design' : '+ Add Design'}
            </button>
          )}
        </div>
      </form>

      {/* ── Filter Toolbar ── */}
      <h2 style={{ fontSize: '1.1rem', marginBottom: '0.75rem', color: 'var(--text-heading)' }}>
        Registered Design Names ({total})
      </h2>
      <div className={`table-toolbar ${loading ? 'is-loading' : ''}`} style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center', marginBottom: '1rem' }}>
        <input
          type="text"
          placeholder="Search by design, code, color, or product..."
          value={search}
          disabled={loading}
          onChange={(e) => {
            setSearch(e.target.value);
            loadDesigns(1, { search: e.target.value });
          }}
          style={{ minWidth: 260, fontSize: '0.88rem' }}
        />

        <select
          value={productFilter}
          disabled={loading}
          onChange={(e) => {
            const val = e.target.value;
            setProductFilter(val);
            loadDesigns(1, { productFilter: val });
          }}
          style={{ padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px solid var(--border-color, #cbd5e1)', fontSize: '0.88rem', background: 'var(--bg-input, #fff)', color: 'var(--text-primary)', maxWidth: 200 }}
        >
          <option value="">All Products</option>
          {productOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>

        <select
          value={statusFilter}
          disabled={loading}
          onChange={(e) => {
            const val = e.target.value;
            setStatusFilter(val);
            loadDesigns(1, { statusFilter: val });
          }}
          style={{ padding: '0.5rem 0.75rem', borderRadius: '6px', border: '1px solid var(--border-color, #cbd5e1)', fontSize: '0.88rem', background: 'var(--bg-input, #fff)', color: 'var(--text-primary)' }}
        >
          <option value="">All Statuses</option>
          <option value="1">Active Only</option>
          <option value="0">Inactive Only</option>
        </select>

        <label className="records-per-page" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
          Show
          <select
            value={pageSize}
            disabled={loading}
            onChange={(e) => {
              const ps = Number(e.target.value);
              setPageSize(ps);
              loadDesigns(1, { pageSize: ps });
            }}
          >
            <option value={10}>10</option>
            <option value={15}>15</option>
            <option value={30}>30</option>
            <option value={50}>50</option>
          </select>
          records
        </label>

        <div style={{ marginLeft: 'auto' }}>
          <ColumnVisibility
            columns={DESIGN_COLS}
            visibleColumns={visibleColumns}
            onToggle={toggleColumn}
            onReset={resetColumns}
          />
        </div>
      </div>

      {/* ── Table Container ── */}
      <TableContainer loading={loading} text="Loading designs…" subtext="Fetching registered design catalog">
        <table className="data-table">
          <thead>
            <tr>
              {isVisible('sno') && <th style={{ width: 60, textAlign: 'right' }}>S.No</th>}
              {isVisible('design_name') && <th>Design Name</th>}
              {isVisible('design_code') && <th style={{ width: 130 }}>Design Code</th>}
              {isVisible('product_name') && <th>Product Category</th>}
              {isVisible('color_tone') && <th style={{ width: 150 }}>Color / Tone</th>}
              {isVisible('description') && <th>Description</th>}
              {isVisible('is_active') && <th style={{ width: 100, textAlign: 'center' }}>Status</th>}
              {isVisible('created_at') && <th style={{ width: 150 }}>Date Added</th>}
              {isVisible('actions') && <th className="actions-th" style={{ width: 100 }}>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {designs.length === 0 ? (
              <tr>
                <td colSpan={DESIGN_COLS.filter(c => isVisible(c.key)).length || 9} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-secondary)' }}>
                  {search || productFilter || statusFilter ? 'No designs match your search/filter.' : 'No design names registered yet. Add one above!'}
                </td>
              </tr>
            ) : (
              designs.map((item, idx) => (
                <tr key={item.uid}>
                  {isVisible('sno') && (
                    <td style={{ textAlign: 'right', color: 'var(--text-secondary)' }}>
                      {(page - 1) * pageSize + idx + 1}
                    </td>
                  )}
                  {isVisible('design_name') && (
                    <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                      {item.design_name}
                    </td>
                  )}
                  {isVisible('design_code') && (
                    <td>
                      {item.design_code ? (
                        <span style={{ padding: '0.2rem 0.5rem', background: 'var(--bg-tag, #f1f5f9)', borderRadius: '4px', fontFamily: 'monospace', fontWeight: 600, fontSize: '0.85rem' }}>
                          {item.design_code}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-muted, #94a3b8)' }}>—</span>
                      )}
                    </td>
                  )}
                  {isVisible('product_name') && (
                    <td>
                      {item.product_name ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontWeight: 500 }}>
                          <span>🏷️</span> {item.product_name}
                          {item.product_code && (
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', background: 'var(--bg-subtle, #e2e8f0)', padding: '0.1rem 0.4rem', borderRadius: '3px' }}>
                              {item.product_code}
                            </span>
                          )}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-muted, #94a3b8)' }}>Uncategorized</span>
                      )}
                    </td>
                  )}
                  {isVisible('color_tone') && (
                    <td style={{ color: 'var(--text-secondary)' }}>
                      {item.color_tone || '—'}
                    </td>
                  )}
                  {isVisible('description') && (
                    <td style={{ maxWidth: 220, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', color: 'var(--text-secondary)' }} title={item.description || ''}>
                      {item.description || '—'}
                    </td>
                  )}
                  {isVisible('is_active') && (
                    <td style={{ textAlign: 'center' }}>
                      {item.is_active ? (
                        <span style={{ display: 'inline-block', padding: '0.2rem 0.6rem', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 600, background: 'rgba(34,197,94,0.15)', color: 'var(--accent-emerald)' }}>
                          Active
                        </span>
                      ) : (
                        <span style={{ display: 'inline-block', padding: '0.2rem 0.6rem', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 600, background: 'var(--bg-card-subtle)', color: 'var(--text-muted)' }}>
                          Inactive
                        </span>
                      )}
                    </td>
                  )}
                  {isVisible('created_at') && (
                    <td style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                      {item.entry_datetime ? new Date(item.entry_datetime).toLocaleDateString() : '—'}
                    </td>
                  )}
                  {isVisible('actions') && (
                    <td className="actions-td">
                      <div style={{ display: 'flex', gap: '0.4rem', justifyContent: 'center' }}>
                        {checkActionAllowed('edit', item.entry_datetime) && (
                          <button
                            type="button"
                            className="btn-icon"
                            title="Edit design"
                            onClick={() => startEdit(item)}
                            style={{ padding: '0.35rem', borderRadius: '4px', border: '1px solid var(--border-card, #e2e8f0)', background: 'transparent', cursor: 'pointer', color: 'var(--primary-color, #2563eb)' }}
                          >
                            <IconEdit />
                          </button>
                        )}
                        {checkActionAllowed('delete', item.entry_datetime) && (
                          <button
                            type="button"
                            className="btn-icon"
                            title="Delete design"
                            onClick={() => setDeleteTarget(item)}
                            style={{ padding: '0.35rem', borderRadius: '4px', border: '1px solid var(--border-card, #e2e8f0)', background: 'transparent', cursor: 'pointer', color: '#dc2626' }}
                          >
                            <IconTrash />
                          </button>
                        )}
                        {!checkActionAllowed('edit', item.entry_datetime) && !checkActionAllowed('delete', item.entry_datetime) && (
                          <span style={{ color: 'var(--text-light)', fontSize: '0.8rem' }}>—</span>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </TableContainer>

      {/* ── Pagination Footer ── */}
      {total > 0 && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
            Showing {startRecord} to {endRecord} of {total} records
          </div>
          <div style={{ display: 'flex', gap: '0.3rem', alignItems: 'center' }}>
            <button
              className="btn btn-secondary"
              disabled={page <= 1 || loading}
              onClick={() => loadDesigns(page - 1)}
              style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}
            >
              Previous
            </button>
            <span style={{ padding: '0.4rem 0.8rem', fontSize: '0.88rem', fontWeight: 600 }}>
              Page {page} of {totalPages}
            </span>
            <button
              className="btn btn-secondary"
              disabled={page >= totalPages || loading}
              onClick={() => loadDesigns(page + 1)}
              style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* ── Delete Confirmation Modal ── */}
      {deleteTarget && (
        <div className="modal-backdrop" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999 }}>
          <div className="modal-content" style={{ background: 'var(--bg-card, #fff)', borderRadius: '10px', padding: '1.5rem', width: '90%', maxWidth: '450px', boxShadow: '0 10px 25px rgba(0,0,0,0.2)' }}>
            <h3 style={{ margin: '0 0 0.75rem 0', color: '#dc2626', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span>⚠️</span> Delete Design Name
            </h3>
            <p style={{ margin: '0 0 1.25rem 0', color: 'var(--text-primary)', fontSize: '0.95rem' }}>
              Are you sure you want to delete design <strong>"{deleteTarget.design_name}"</strong>
              {deleteTarget.product_name ? ` (${deleteTarget.product_name})` : ''}?
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn"
                onClick={confirmDelete}
                style={{ background: '#dc2626', color: '#fff', fontWeight: 600 }}
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
