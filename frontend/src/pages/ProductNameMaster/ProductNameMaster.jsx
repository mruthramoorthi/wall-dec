import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  listProductNames,
  createProductName,
  updateProductName,
  deleteProductName
} from '../../api/productName.js';
import ColumnVisibility, { useColumnVisibility } from '../../components/ColumnVisibility.jsx';
import FloatingField from '../../components/FloatingField.jsx';
import { TableContainer } from '../../components/TableLoadingOverlay.jsx';
import usePagePermissions from '../../utils/permissionManager.js';

const PRODUCT_COLS = [
  { key: 'sno', label: 'S.No', defaultVisible: true },
  { key: 'product_name', label: 'Product Name', defaultVisible: true },
  { key: 'product_code', label: 'Product Code', defaultVisible: true },
  { key: 'hsn_code', label: 'HSN / SAC Code', defaultVisible: true },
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

export default function ProductNameMaster() {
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
  const [productName, setProductName] = useState('');
  const [productCode, setProductCode] = useState('');
  const [hsnCode, setHsnCode]         = useState('');
  const [description, setDescription] = useState('');
  const [isActive, setIsActive]       = useState(true);
  const [editingUid, setEditingUid]   = useState(null);

  // Table & Filter State
  const [products, setProducts]       = useState([]);
  const [total, setTotal]             = useState(0);
  const [page, setPage]               = useState(1);
  const [pageSize, setPageSize]       = useState(15);
  const [search, setSearch]           = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading]         = useState(false);
  const [saving, setSaving]           = useState(false);
  const [error, setError]             = useState(null);
  const [success, setSuccess]         = useState(null);

  // Delete Modal
  const [deleteTarget, setDeleteTarget] = useState(null);

  const { canEdit, canDelete, checkActionAllowed } = usePagePermissions('product_name_master');

  const { visibleColumns, toggleColumn, resetColumns, isVisible } = useColumnVisibility(
    'product_name_columns',
    PRODUCT_COLS
  );

  const loadProducts = async (p = page, opts = {}) => {
    setLoading(true);
    try {
      const ps = opts.pageSize ?? pageSize;
      const s  = opts.search !== undefined ? opts.search : search;
      const sf = opts.statusFilter !== undefined ? opts.statusFilter : statusFilter;
      const res = await listProductNames(p, ps, {
        search: s,
        isActive: sf
      });
      setProducts(res.data || []);
      setTotal(res.total || 0);
      setPage(res.page || p);
    } catch (err) {
      setError(`Failed to load product names: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts(1);
  }, []);

  const resetForm = () => {
    setProductName('');
    setProductCode('');
    setHsnCode('');
    setDescription('');
    setIsActive(true);
    setEditingUid(null);
    setError(null);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const trimmedName = productName.trim();
    if (!trimmedName) {
      setError('Product Name is required.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        product_name: trimmedName,
        product_code: productCode.trim(),
        hsn_code: hsnCode.trim(),
        description: description.trim(),
        is_active: isActive ? 1 : 0
      };

      if (editingUid) {
        await updateProductName(editingUid, payload);
        setSuccess(`Product "${trimmedName}" updated successfully!`);
        try {
          const bc = new BroadcastChannel('erp_master_updates');
          bc.postMessage({ type: 'PRODUCT_UPDATED', uid: editingUid, name: trimmedName });
          bc.close();
        } catch (e) {}
        try {
          localStorage.setItem('last_master_update', JSON.stringify({
            type: 'PRODUCT_UPDATED',
            uid: editingUid,
            name: trimmedName,
            ts: Date.now()
          }));
        } catch (e) {}
      } else {
        const res = await createProductName(payload);
        const newUid = res?.data?.uid;
        setSuccess(`Product "${trimmedName}" created successfully!`);

        try {
          const bc = new BroadcastChannel('erp_master_updates');
          bc.postMessage({ type: 'PRODUCT_CREATED', uid: newUid, name: trimmedName });
          bc.close();
        } catch (e) {}
        try {
          localStorage.setItem('last_master_update', JSON.stringify({
            type: 'PRODUCT_CREATED',
            uid: newUid,
            name: trimmedName,
            ts: Date.now()
          }));
        } catch (e) {}
      }

      resetForm();
      await loadProducts(editingUid ? page : 1);

      if (isFromStockInward) {
        setSuccess(`Product "${trimmedName}" saved! Automatically returning to Stock Inward...`);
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
      setError(err.message || 'Failed to save product name');
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (item) => {
    setEditingUid(item.uid);
    setProductName(item.product_name || '');
    setProductCode(item.product_code || '');
    setHsnCode(item.hsn_code || '');
    setDescription(item.description || '');
    setIsActive(Boolean(item.is_active));
    setError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteProductName(deleteTarget.uid);
      setDeleteTarget(null);
      await loadProducts(page);
      setSuccess(`Product "${deleteTarget.product_name}" deleted successfully.`);
      setTimeout(() => setSuccess(null), 4000);
    } catch (err) {
      setError(`Failed to delete product: ${err.message}`);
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
            <span>🏷️</span> Product Name Master
          </h1>
          <p style={{ margin: '0.25rem 0 0 0', color: 'var(--text-secondary, #64748b)', fontSize: '0.88rem' }}>
            Define master product categories, lines, and types (e.g. Wall Panels, Wallpaper Rolls, Louvers) with codes and HSN mappings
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
            <span>Opened from <strong>Stock Inward</strong>. Saving will automatically return you to Stock Inward with this product selected.</span>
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
          {editingUid ? '✏️ Edit Product Name' : '➕ Add New Product Name'}
        </h2>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
          <FloatingField
            label="Product Name *"
            value={productName}
            onChange={(e) => setProductName(e.target.value)}
            required
            autoFocus
            placeholder="e.g. Wall Panel, Wallpaper Roll"
            style={{ marginBottom: 0 }}
          />

          <FloatingField
            label="Product Code"
            value={productCode}
            onChange={(e) => setProductCode(e.target.value)}
            placeholder="e.g. WP, WR, CL"
            style={{ marginBottom: 0 }}
          />

          <FloatingField
            label="HSN / SAC Code"
            value={hsnCode}
            onChange={(e) => setHsnCode(e.target.value)}
            placeholder="e.g. 3926, 4814"
            style={{ marginBottom: 0 }}
          />

          <div style={{ display: 'flex', alignItems: 'center', height: '48px', padding: '0 0.5rem' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', userSelect: 'none', fontWeight: 500, fontSize: '0.92rem', color: 'var(--text-primary)' }}>
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                style={{ width: '18px', height: '18px', cursor: 'pointer', accentColor: 'var(--primary-color, #2563eb)' }}
              />
              Active in Product Catalog
            </label>
          </div>
        </div>

        <div style={{ marginBottom: '1.25rem' }}>
          <FloatingField
            label="Description / Specifications"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            isTextarea
            rows={2}
            placeholder="Material notes, usage guidelines, or category specifics..."
            style={{ marginBottom: 0 }}
          />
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
              {saving ? 'Saving…' : editingUid ? '✓ Update Product' : '+ Add Product'}
            </button>
          )}
        </div>
      </form>

      {/* ── Filter Toolbar ── */}
      <h2 style={{ fontSize: '1.1rem', marginBottom: '0.75rem', color: 'var(--text-heading)' }}>
        Registered Product Names ({total})
      </h2>
      <div className={`table-toolbar ${loading ? 'is-loading' : ''}`} style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center', marginBottom: '1rem' }}>
        <input
          type="text"
          placeholder="Search by name, code, HSN..."
          value={search}
          disabled={loading}
          onChange={(e) => {
            setSearch(e.target.value);
            loadProducts(1, { search: e.target.value });
          }}
          style={{ minWidth: 260, fontSize: '0.88rem' }}
        />

        <select
          value={statusFilter}
          disabled={loading}
          onChange={(e) => {
            const val = e.target.value;
            setStatusFilter(val);
            loadProducts(1, { statusFilter: val });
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
              loadProducts(1, { pageSize: ps });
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
            columns={PRODUCT_COLS}
            visibleColumns={visibleColumns}
            onToggle={toggleColumn}
            onReset={resetColumns}
          />
        </div>
      </div>

      {/* ── Table Container ── */}
      <TableContainer loading={loading} text="Loading products…" subtext="Fetching registered product names">
        <table className="data-table">
          <thead>
            <tr>
              {isVisible('sno') && <th style={{ width: 60, textAlign: 'right' }}>S.No</th>}
              {isVisible('product_name') && <th>Product Name</th>}
              {isVisible('product_code') && <th style={{ width: 130 }}>Product Code</th>}
              {isVisible('hsn_code') && <th style={{ width: 130 }}>HSN / SAC</th>}
              {isVisible('description') && <th>Description</th>}
              {isVisible('is_active') && <th style={{ width: 100, textAlign: 'center' }}>Status</th>}
              {isVisible('created_at') && <th style={{ width: 150 }}>Date Added</th>}
              {isVisible('actions') && <th className="actions-th" style={{ width: 100 }}>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {products.length === 0 ? (
              <tr>
                <td colSpan={PRODUCT_COLS.filter(c => isVisible(c.key)).length || 8} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-secondary)' }}>
                  {search || statusFilter ? 'No products match your search/filter.' : 'No product names registered yet. Add one above!'}
                </td>
              </tr>
            ) : (
              products.map((item, idx) => (
                <tr key={item.uid}>
                  {isVisible('sno') && (
                    <td style={{ textAlign: 'right', color: 'var(--text-secondary)' }}>
                      {(page - 1) * pageSize + idx + 1}
                    </td>
                  )}
                  {isVisible('product_name') && (
                    <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                      {item.product_name}
                    </td>
                  )}
                  {isVisible('product_code') && (
                    <td>
                      {item.product_code ? (
                        <span style={{ padding: '0.2rem 0.5rem', background: 'var(--bg-tag, #f1f5f9)', borderRadius: '4px', fontFamily: 'monospace', fontWeight: 600, fontSize: '0.85rem' }}>
                          {item.product_code}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-muted, #94a3b8)' }}>—</span>
                      )}
                    </td>
                  )}
                  {isVisible('hsn_code') && (
                    <td>
                      {item.hsn_code ? (
                        <span style={{ fontFamily: 'monospace', fontSize: '0.85rem' }}>
                          {item.hsn_code}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-muted, #94a3b8)' }}>—</span>
                      )}
                    </td>
                  )}
                  {isVisible('description') && (
                    <td style={{ maxWidth: 260, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', color: 'var(--text-secondary)' }} title={item.description || ''}>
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
                            title="Edit product"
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
                            title="Delete product"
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
              onClick={() => loadProducts(page - 1)}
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
              onClick={() => loadProducts(page + 1)}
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
              <span>⚠️</span> Delete Product Name
            </h3>
            <p style={{ margin: '0 0 1.25rem 0', color: 'var(--text-primary)', fontSize: '0.95rem' }}>
              Are you sure you want to delete product <strong>"{deleteTarget.product_name}"</strong>?
              Associated design records will remain preserved in historical records.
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
