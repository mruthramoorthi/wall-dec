import { useState, useEffect, useRef } from 'react';
import {
  listOffers,
  createOffer,
  updateOffer,
  deleteOffer,
  toggleOfferActive,
  uploadOfferMedia
} from '../../api/offers.js';
import { listProductNames } from '../../api/productName.js';
import { listDesignNames } from '../../api/designName.js';
import { listSizes } from '../../api/size.js';
import ColumnVisibility, { useColumnVisibility } from '../../components/ColumnVisibility.jsx';
import FloatingField from '../../components/FloatingField.jsx';
import NumericInput from '../../components/NumericInput.jsx';
import { TableContainer } from '../../components/TableLoadingOverlay.jsx';
import usePagePermissions from '../../utils/permissionManager.js';

const OFFER_COLS = [
  { key: 'sno', label: 'S.No', defaultVisible: true },
  { key: 'status', label: 'Status', defaultVisible: true },
  { key: 'banner', label: 'Banner Media', defaultVisible: true },
  { key: 'title', label: 'Offer Title & Badge', defaultVisible: true },
  { key: 'target', label: 'Target Scope', defaultVisible: true },
  { key: 'discount', label: 'Discount Rule', defaultVisible: true },
  { key: 'dates', label: 'Validity Dates', defaultVisible: true },
  { key: 'catalog_view', label: 'Catalog Banner', defaultVisible: true },
  { key: 'actions', label: 'Actions', defaultVisible: true }
];

function formatDate(str) {
  if (!str) return '—';
  try {
    const d = new Date(str);
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  } catch (e) {
    return str.slice(0, 10);
  }
}

export default function OfferMaster() {
  // Form State
  const [editingUid, setEditingUid]         = useState(null);
  const [title, setTitle]                   = useState('');
  const [badgeText, setBadgeText]           = useState('10% OFF');
  const [description, setDescription]       = useState('');
  const [targetType, setTargetType]         = useState('all'); // 'all', 'product', 'design', 'size'
  const [targetUids, setTargetUids]         = useState([]);
  const [discountType, setDiscountType]     = useState('percentage'); // 'percentage', 'flat_amount', 'qty_based'
  const [discountValue, setDiscountValue]   = useState('10');
  const [minQty, setMinQty]                 = useState('1');
  const [tierRules, setTierRules]           = useState([
    { min_qty: 10, discount_pct: 10 },
    { min_qty: 50, discount_pct: 20 }
  ]);
  const [startDate, setStartDate]           = useState(new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate]               = useState(
    new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  );
  const [showInCatalog, setShowInCatalog]   = useState(true);
  const [bannerPosition, setBannerPosition] = useState('both'); // 'both', 'left', 'right', 'none'
  const [mediaType, setMediaType]           = useState('dynamic_slideshow'); // 'dynamic_slideshow', 'video', 'gif', 'image'
  const [mediaFilename, setMediaFilename]   = useState('');
  const [mediaPreviewUrl, setMediaPreviewUrl] = useState('');
  const [bannerHeadline, setBannerHeadline] = useState('');
  const [bannerTagline, setBannerTagline]   = useState('');
  const [accentColor, setAccentColor]       = useState('#f59e0b');
  const [isActive, setIsActive]             = useState(true);

  // Lookup Lists
  const [productsList, setProductsList]     = useState([]);
  const [designsList, setDesignsList]       = useState([]);
  const [sizesList, setSizesList]           = useState([]);

  // Media uploading state
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const fileInputRef = useRef(null);

  // Table State
  const [offers, setOffers]                 = useState([]);
  const [total, setTotal]                   = useState(0);
  const [page, setPage]                     = useState(1);
  const [pageSize, setPageSize]             = useState(15);
  const [search, setSearch]                 = useState('');
  const [statusFilter, setStatusFilter]     = useState('');
  const [targetFilter, setTargetFilter]     = useState('');
  const [loading, setLoading]               = useState(false);
  const [saving, setSaving]                 = useState(false);
  const [error, setError]                   = useState(null);
  const [success, setSuccess]               = useState(null);
  const [deleteTarget, setDeleteTarget]     = useState(null);

  const { canEdit, canDelete, checkActionAllowed } = usePagePermissions('offer_master');

  const { visibleColumns, toggleColumn, resetColumns, isVisible } = useColumnVisibility(
    'offer_master_columns',
    OFFER_COLS
  );

  useEffect(() => {
    loadLookups();
    loadOffers(1);
  }, []);

  async function loadLookups() {
    try {
      const [pRes, dRes, sRes] = await Promise.all([
        listProductNames(1, 200, { all: true, isActive: 1 }).catch(() => ({ data: [] })),
        listDesignNames(1, 500, { all: true, isActive: 1 }).catch(() => ({ data: [] })),
        listSizes(1, 100).catch(() => ({ data: [] }))
      ]);
      setProductsList(pRes.data || []);
      setDesignsList(dRes.data || []);
      setSizesList(sRes.data || []);
    } catch (e) {
      console.error('Failed to load master lookups:', e);
    }
  }

  const loadOffers = async (p = page, opts = {}) => {
    setLoading(true);
    try {
      const ps = opts.pageSize ?? pageSize;
      const s  = opts.search !== undefined ? opts.search : search;
      const sf = opts.statusFilter !== undefined ? opts.statusFilter : statusFilter;
      const tf = opts.targetFilter !== undefined ? opts.targetFilter : targetFilter;

      const res = await listOffers(p, ps, {
        search: s,
        isActive: sf,
        targetType: tf
      });
      setOffers(res.data || []);
      setTotal(res.total || 0);
      setPage(res.page || p);
    } catch (err) {
      setError(`Failed to load offers: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleMediaUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingMedia(true);
    setError(null);
    try {
      const res = await uploadOfferMedia(file);
      setMediaFilename(res.filename);
      setMediaType(res.media_type || 'image');
      setMediaPreviewUrl(res.url);
      setSuccess(`Media "${file.name}" uploaded successfully!`);
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(`Failed to upload media: ${err.message}`);
    } finally {
      setUploadingMedia(false);
    }
  };

  const clearUploadedMedia = () => {
    setMediaFilename('');
    setMediaPreviewUrl('');
    setMediaType('dynamic_slideshow');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const toggleTargetUid = (uid) => {
    setTargetUids((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const addTierRow = () => {
    setTierRules((prev) => [...prev, { min_qty: 10, discount_pct: 10 }]);
  };

  const updateTierRow = (idx, field, val) => {
    setTierRules((prev) => {
      const copy = [...prev];
      copy[idx] = { ...copy[idx], [field]: Number(val) || 0 };
      return copy;
    });
  };

  const removeTierRow = (idx) => {
    setTierRules((prev) => prev.filter((_, i) => i !== idx));
  };

  const resetForm = () => {
    setEditingUid(null);
    setTitle('');
    setBadgeText('10% OFF');
    setDescription('');
    setTargetType('all');
    setTargetUids([]);
    setDiscountType('percentage');
    setDiscountValue('10');
    setMinQty('1');
    setTierRules([
      { min_qty: 10, discount_pct: 10 },
      { min_qty: 50, discount_pct: 20 }
    ]);
    setStartDate(new Date().toISOString().slice(0, 10));
    setEndDate(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10));
    setShowInCatalog(true);
    setBannerPosition('both');
    setMediaType('dynamic_slideshow');
    setMediaFilename('');
    setMediaPreviewUrl('');
    setBannerHeadline('');
    setBannerTagline('');
    setAccentColor('#f59e0b');
    setIsActive(true);
    setError(null);
  };

  const startEdit = (offer) => {
    setEditingUid(offer.uid);
    setTitle(offer.title || '');
    setBadgeText(offer.badge_text || 'OFFER');
    setDescription(offer.description || '');
    setTargetType(offer.target_type || 'all');
    setTargetUids(Array.isArray(offer.target_uids) ? offer.target_uids : []);
    setDiscountType(offer.discount_type || 'percentage');
    setDiscountValue(String(offer.discount_value || '0'));
    setMinQty(String(offer.min_qty || '1'));
    setTierRules(Array.isArray(offer.tier_rules) && offer.tier_rules.length > 0
      ? offer.tier_rules
      : [{ min_qty: 10, discount_pct: 10 }]);
    setStartDate(offer.start_date ? offer.start_date.slice(0, 10) : new Date().toISOString().slice(0, 10));
    setEndDate(offer.end_date ? offer.end_date.slice(0, 10) : new Date().toISOString().slice(0, 10));
    setShowInCatalog(Boolean(offer.show_in_catalog));
    setBannerPosition(offer.banner_position || 'both');
    setMediaType(offer.media_type || 'dynamic_slideshow');
    setMediaFilename(offer.media_filename || '');
    setMediaPreviewUrl(offer.media_filename ? `/images/${offer.media_filename}` : '');
    setBannerHeadline(offer.banner_headline || '');
    setBannerTagline(offer.banner_tagline || '');
    setAccentColor(offer.accent_color || '#f59e0b');
    setIsActive(Boolean(offer.is_active));
    setError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Offer Title is required.');
      return;
    }
    if (!startDate || !endDate) {
      setError('Start Date and End Date are both mandatory.');
      return;
    }
    if (new Date(endDate) < new Date(startDate)) {
      setError('End Date cannot be before Start Date.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: trimmedTitle,
        badge_text: badgeText.trim() || 'OFFER',
        description: description.trim(),
        target_type: targetType,
        target_uids: targetType === 'all' ? [] : targetUids,
        discount_type: discountType,
        discount_value: Number(discountValue || 0),
        min_qty: Number(minQty || 1),
        tier_rules: discountType === 'qty_based' ? tierRules : [],
        start_date: startDate,
        end_date: endDate,
        show_in_catalog: showInCatalog ? 1 : 0,
        banner_position: bannerPosition,
        media_type: mediaFilename ? mediaType : 'dynamic_slideshow',
        media_filename: mediaFilename || null,
        banner_headline: bannerHeadline.trim(),
        banner_tagline: bannerTagline.trim(),
        accent_color: accentColor,
        is_active: isActive ? 1 : 0
      };

      if (editingUid) {
        await updateOffer(editingUid, payload);
        setSuccess(`Offer "${trimmedTitle}" updated successfully!`);
      } else {
        await createOffer(payload);
        setSuccess(`Offer "${trimmedTitle}" created successfully!`);
      }

      resetForm();
      await loadOffers(editingUid ? page : 1);
      setTimeout(() => setSuccess(null), 4000);
    } catch (err) {
      setError(err.message || 'Failed to save offer');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (offer) => {
    try {
      const newStatus = !offer.is_active;
      await toggleOfferActive(offer.uid, newStatus);
      setOffers((prev) =>
        prev.map((o) => (o.uid === offer.uid ? { ...o, is_active: newStatus ? 1 : 0 } : o))
      );
    } catch (err) {
      setError(`Failed to toggle offer status: ${err.message}`);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteOffer(deleteTarget.uid);
      setDeleteTarget(null);
      await loadOffers(page);
      setSuccess(`Offer "${deleteTarget.title}" deleted.`);
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(`Failed to delete offer: ${err.message}`);
    }
  };

  return (
    <div className="page-container">
      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', margin: 0 }}>
            <span>🔥</span> Offers & Promotions Master
          </h1>
          <p style={{ margin: '0.25rem 0 0 0', color: 'var(--text-secondary, #64748b)', fontSize: '0.88rem' }}>
            Configure storewide or product-targeted discounts, date-range promotions, and left/right catalog banners with video, GIF, or dynamic slideshow reels.
          </p>
        </div>
      </div>

      {error && <div className="field-error" style={{ marginBottom: '1rem' }}>{error}</div>}
      {success && (
        <div style={{ background: '#dcfce7', border: '1px solid #86efac', color: '#15803d', padding: '0.6rem 1rem', borderRadius: 6, marginBottom: '1rem', fontWeight: 600, fontSize: '0.9rem' }}>
          ✓ {success}
        </div>
      )}

      {/* ── Offer Builder Form Card ── */}
      <form onSubmit={handleSave} className="form-card" style={{ marginBottom: '2rem', background: 'var(--bg-card)', border: '1px solid var(--border-card)', borderRadius: 10, padding: '1.25rem', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-card, #f1f5f9)', paddingBottom: '0.65rem', marginBottom: '1.25rem' }}>
          <h2 style={{ fontSize: '1.08rem', margin: 0, color: 'var(--text-heading, #1e293b)' }}>
            {editingUid ? '✏️ Edit Promotional Offer' : '➕ Create New Promotional Offer'}
          </h2>
          {editingUid && (
            <button type="button" onClick={resetForm} className="btn btn-secondary" style={{ padding: '0.3rem 0.75rem', fontSize: '0.82rem' }}>
              Cancel Edit
            </button>
          )}
        </div>

        {/* ── Section 1: Basic Information ── */}
        <h3 style={{ fontSize: '0.92rem', color: 'var(--primary, #3b82f6)', marginBottom: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <span>1️⃣</span> Offer Title & Validity Range
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
          <FloatingField
            label="Offer Title *"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Grand Festive Sale: Flat 10% Off"
            required
          />

          <FloatingField
            label="Badge Text (e.g. 10% OFF, HOT DEAL) *"
            value={badgeText}
            onChange={(e) => setBadgeText(e.target.value)}
            placeholder="e.g. 10% OFF"
            required
          />

          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>
              📅 Valid From (Start Date) *
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              required
              style={{ width: '100%', padding: '0.65rem 0.75rem', borderRadius: 6, border: '1.5px solid var(--border-card, #cbd5e1)', background: 'var(--bg-input, #fff)', color: 'var(--text-main, #0f172a)' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>
              📅 Valid Until (End Date) *
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              required
              style={{ width: '100%', padding: '0.65rem 0.75rem', borderRadius: 6, border: '1.5px solid var(--border-card, #cbd5e1)', background: 'var(--bg-input, #fff)', color: 'var(--text-main, #0f172a)' }}
            />
          </div>
        </div>

        <div style={{ marginBottom: '1.25rem' }}>
          <FloatingField
            label="Description / Terms (Optional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Applicable on all catalog panels. Offer valid till stocks last."
          />
        </div>

        {/* ── Section 2: Target Scope ── */}
        <h3 style={{ fontSize: '0.92rem', color: 'var(--primary, #3b82f6)', marginBottom: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <span>2️⃣</span> Target Scope (Which Products Receive This Offer?)
        </h3>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
          {[
            { id: 'all', label: '🌐 All Products (Storewide)' },
            { id: 'product', label: '🏷️ Specific Product Line(s)' },
            { id: 'design', label: '🎨 Specific Design(s)' },
            { id: 'size', label: '📏 Specific Size(s)' }
          ].map((scope) => (
            <button
              key={scope.id}
              type="button"
              onClick={() => {
                setTargetType(scope.id);
                setTargetUids([]);
              }}
              style={{
                padding: '0.55rem 1rem',
                borderRadius: 7,
                fontSize: '0.86rem',
                fontWeight: 600,
                cursor: 'pointer',
                border: targetType === scope.id ? '2px solid var(--primary, #3b82f6)' : '1px solid var(--border-card, #cbd5e1)',
                background: targetType === scope.id ? 'rgba(59, 130, 246, 0.12)' : 'var(--bg-card)',
                color: targetType === scope.id ? 'var(--primary, #3b82f6)' : 'var(--text-main)'
              }}
            >
              {scope.label}
            </button>
          ))}
        </div>

        {/* Target Pickers */}
        {targetType === 'product' && (
          <div style={{ marginBottom: '1.25rem', padding: '0.85rem', background: 'var(--bg-card-subtle, #f8fafc)', borderRadius: 8, border: '1px solid var(--border-card)' }}>
            <label style={{ display: 'block', fontWeight: 700, fontSize: '0.84rem', marginBottom: '0.5rem' }}>
              Select Applicable Products ({targetUids.length} selected):
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', maxHeight: 160, overflowY: 'auto' }}>
              {productsList.map((p) => {
                const isChecked = targetUids.includes(p.uid);
                return (
                  <button
                    key={p.uid}
                    type="button"
                    onClick={() => toggleTargetUid(p.uid)}
                    style={{
                      padding: '0.35rem 0.75rem',
                      borderRadius: 20,
                      fontSize: '0.82rem',
                      fontWeight: isChecked ? 700 : 500,
                      border: isChecked ? '1.5px solid var(--primary, #3b82f6)' : '1px solid var(--border-card, #cbd5e1)',
                      background: isChecked ? 'var(--primary, #3b82f6)' : 'var(--bg-card)',
                      color: isChecked ? '#fff' : 'var(--text-main)',
                      cursor: 'pointer'
                    }}
                  >
                    {isChecked ? '✓ ' : '+ '} {p.product_name} {p.product_code ? `(${p.product_code})` : ''}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {targetType === 'design' && (
          <div style={{ marginBottom: '1.25rem', padding: '0.85rem', background: 'var(--bg-card-subtle, #f8fafc)', borderRadius: 8, border: '1px solid var(--border-card)' }}>
            <label style={{ display: 'block', fontWeight: 700, fontSize: '0.84rem', marginBottom: '0.5rem' }}>
              Select Applicable Designs ({targetUids.length} selected):
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', maxHeight: 180, overflowY: 'auto' }}>
              {designsList.map((d) => {
                const isChecked = targetUids.includes(d.uid);
                return (
                  <button
                    key={d.uid}
                    type="button"
                    onClick={() => toggleTargetUid(d.uid)}
                    style={{
                      padding: '0.35rem 0.75rem',
                      borderRadius: 20,
                      fontSize: '0.82rem',
                      fontWeight: isChecked ? 700 : 500,
                      border: isChecked ? '1.5px solid var(--primary, #3b82f6)' : '1px solid var(--border-card, #cbd5e1)',
                      background: isChecked ? 'var(--primary, #3b82f6)' : 'var(--bg-card)',
                      color: isChecked ? '#fff' : 'var(--text-main)',
                      cursor: 'pointer'
                    }}
                  >
                    {isChecked ? '✓ ' : '+ '} {d.design_name} {d.design_code ? `(${d.design_code})` : ''}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {targetType === 'size' && (
          <div style={{ marginBottom: '1.25rem', padding: '0.85rem', background: 'var(--bg-card-subtle, #f8fafc)', borderRadius: 8, border: '1px solid var(--border-card)' }}>
            <label style={{ display: 'block', fontWeight: 700, fontSize: '0.84rem', marginBottom: '0.5rem' }}>
              Select Applicable Sizes ({targetUids.length} selected):
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
              {sizesList.map((s) => {
                const isChecked = targetUids.includes(s.uid);
                return (
                  <button
                    key={s.uid}
                    type="button"
                    onClick={() => toggleTargetUid(s.uid)}
                    style={{
                      padding: '0.35rem 0.75rem',
                      borderRadius: 20,
                      fontSize: '0.82rem',
                      fontWeight: isChecked ? 700 : 500,
                      border: isChecked ? '1.5px solid var(--primary, #3b82f6)' : '1px solid var(--border-card, #cbd5e1)',
                      background: isChecked ? 'var(--primary, #3b82f6)' : 'var(--bg-card)',
                      color: isChecked ? '#fff' : 'var(--text-main)',
                      cursor: 'pointer'
                    }}
                  >
                    {isChecked ? '✓ ' : '+ '} {s.width_ft} x {s.height_ft} x {s.thickness_mm}mm
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ── Section 3: Discount Rules ── */}
        <h3 style={{ fontSize: '0.92rem', color: 'var(--primary, #3b82f6)', marginBottom: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <span>3️⃣</span> Discount Type & Pricing Rules
        </h3>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
          {[
            { id: 'percentage', label: '📊 Percentage (%) Discount (e.g. 10%)' },
            { id: 'flat_amount', label: '💵 Flat Rupee (₹) Off per Piece' },
            { id: 'qty_based', label: '📦 Quantity-Based / Tiered Discounts' }
          ].map((dt) => (
            <button
              key={dt.id}
              type="button"
              onClick={() => setDiscountType(dt.id)}
              style={{
                padding: '0.55rem 1rem',
                borderRadius: 7,
                fontSize: '0.86rem',
                fontWeight: 600,
                cursor: 'pointer',
                border: discountType === dt.id ? '2px solid #16a34a' : '1px solid var(--border-card, #cbd5e1)',
                background: discountType === dt.id ? 'rgba(22, 163, 74, 0.12)' : 'var(--bg-card)',
                color: discountType === dt.id ? '#16a34a' : 'var(--text-main)'
              }}
            >
              {dt.label}
            </button>
          ))}
        </div>

        {discountType !== 'qty_based' ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
            <NumericInput
              label={discountType === 'percentage' ? 'Discount Percentage (%) *' : 'Discount Amount (₹ per piece) *'}
              value={discountValue}
              onChange={setDiscountValue}
              required
            />
            <NumericInput
              label="Minimum Quantity Required (Sheets)"
              value={minQty}
              onChange={setMinQty}
              placeholder="1 (Applies to all purchases)"
            />
          </div>
        ) : (
          <div style={{ marginBottom: '1.25rem', padding: '0.85rem', background: 'var(--bg-card-subtle, #f8fafc)', borderRadius: 8, border: '1px solid var(--border-card)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
              <label style={{ fontWeight: 700, fontSize: '0.86rem' }}>
                📦 Quantity Tiers (Buy X+ get Y% Discount)
              </label>
              <button
                type="button"
                onClick={addTierRow}
                className="btn btn-secondary"
                style={{ padding: '0.25rem 0.65rem', fontSize: '0.8rem' }}
              >
                + Add Tier
              </button>
            </div>
            {tierRules.map((tr, idx) => (
              <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Tier {idx + 1}: If Qty ≥</span>
                <input
                  type="number"
                  min="1"
                  value={tr.min_qty}
                  onChange={(e) => updateTierRow(idx, 'min_qty', e.target.value)}
                  style={{ width: 80, padding: '0.4rem', borderRadius: 5, border: '1px solid var(--border-card)' }}
                />
                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>sheets, Discount =</span>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  value={tr.discount_pct}
                  onChange={(e) => updateTierRow(idx, 'discount_pct', e.target.value)}
                  style={{ width: 70, padding: '0.4rem', borderRadius: 5, border: '1px solid var(--border-card)' }}
                />
                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>% OFF</span>
                {tierRules.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeTierRow(idx)}
                    style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '1rem', marginLeft: 'auto' }}
                    title="Remove Tier"
                  >
                    ✕
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {/* ── Section 4: Catalog Left & Right Banner Presentation ── */}
        <h3 style={{ fontSize: '0.92rem', color: 'var(--primary, #3b82f6)', marginBottom: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <span>4️⃣</span> Catalog Left & Right Banner Presentation
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>
              Banner Placement in Catalog
            </label>
            <select
              value={bannerPosition}
              onChange={(e) => setBannerPosition(e.target.value)}
              style={{ width: '100%', padding: '0.65rem 0.75rem', borderRadius: 6, border: '1.5px solid var(--border-card, #cbd5e1)', background: 'var(--bg-input, #fff)', color: 'var(--text-main, #0f172a)' }}
            >
              <option value="both">Both Left & Right Towers</option>
              <option value="left">Left Tower Only</option>
              <option value="right">Right Tower Only</option>
              <option value="none">Hidden / Card Badges Only</option>
            </select>
          </div>

          <FloatingField
            label="Banner Headline (Optional)"
            value={bannerHeadline}
            onChange={(e) => setBannerHeadline(e.target.value)}
            placeholder="e.g. ✨ Exclusive Festive Sale"
          />

          <FloatingField
            label="Banner Punchline / Tagline"
            value={bannerTagline}
            onChange={(e) => setBannerTagline(e.target.value)}
            placeholder="e.g. Save big on premium interior surfaces"
          />

          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>
              Theme Accent Color
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <input
                type="color"
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                style={{ width: 42, height: 38, border: 'none', borderRadius: 6, cursor: 'pointer', background: 'transparent' }}
              />
              <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{accentColor}</span>
            </div>
          </div>
        </div>

        {/* Media Upload vs Dynamic Slideshow Reel */}
        <div style={{ marginBottom: '1.25rem', padding: '1rem', background: 'var(--bg-card-subtle, #f8fafc)', borderRadius: 8, border: '1px solid var(--border-card)' }}>
          <label style={{ display: 'block', fontWeight: 700, fontSize: '0.88rem', marginBottom: '0.5rem' }}>
            🎬 Banner Media Source (Video, GIF, Image, or Dynamic Slideshow)
          </label>
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'flex-start' }}>
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/*,.gif,.mp4,.webm"
                onChange={handleMediaUpload}
                style={{ display: 'none' }}
                id="offer-media-file-input"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingMedia}
                className="btn btn-secondary"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
              >
                <span>📤</span> {uploadingMedia ? 'Uploading Media...' : 'Upload Video / GIF / Image'}
              </button>
              {mediaFilename && (
                <button
                  type="button"
                  onClick={clearUploadedMedia}
                  style={{ marginLeft: '0.5rem', background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '0.84rem' }}
                >
                  ✕ Remove Media
                </button>
              )}
            </div>

            <div style={{ flex: 1, minWidth: 260 }}>
              {mediaFilename ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', background: 'var(--bg-card)', padding: '0.65rem', borderRadius: 8, border: '1px solid var(--border-card)' }}>
                  {mediaType === 'video' ? (
                    <video
                      src={mediaPreviewUrl || `/images/${mediaFilename}`}
                      autoPlay
                      loop
                      muted
                      playsInline
                      style={{ maxHeight: 90, maxWidth: 140, borderRadius: 6, objectFit: 'cover' }}
                    />
                  ) : (
                    <img
                      src={mediaPreviewUrl || `/images/${mediaFilename}`}
                      alt="Banner Preview"
                      style={{ maxHeight: 90, maxWidth: 140, borderRadius: 6, objectFit: 'cover' }}
                    />
                  )}
                  <div style={{ fontSize: '0.82rem' }}>
                    <div style={{ fontWeight: 700, color: 'var(--text-heading)' }}>
                      ✓ {mediaType.toUpperCase()} Uploaded
                    </div>
                    <div style={{ color: 'var(--text-muted)', wordBreak: 'break-all' }}>{mediaFilename}</div>
                  </div>
                </div>
              ) : (
                <div style={{ background: 'rgba(59, 130, 246, 0.08)', padding: '0.75rem', borderRadius: 6, border: '1px dashed rgba(59, 130, 246, 0.3)', fontSize: '0.83rem', color: 'var(--text-main)' }}>
                  <span>🎬 <strong>Dynamic Video-like Product Slideshow Reel:</strong></span>
                  <p style={{ margin: '0.2rem 0 0 0', color: 'var(--text-secondary)' }}>
                    No media uploaded. The catalog banners will automatically animate through the products in this offer with slick transitions, discount badges, and live pricing.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Active Toggle & Submission */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', borderTop: '1px solid var(--border-card, #f1f5f9)', paddingTop: '1rem' }}>
          <label className="checkbox-label" style={{ margin: 0, fontWeight: 600 }}>
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
            />
            Offer Active & Enabled
          </label>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button type="button" onClick={resetForm} className="btn btn-secondary">
              Reset
            </button>
            {(!editingUid || canEdit) && (
              <button type="submit" disabled={saving || (editingUid && !canEdit)} className="btn btn-primary" style={{ padding: '0.65rem 1.5rem', fontWeight: 700 }}>
                {saving ? 'Saving...' : (editingUid ? 'Update Offer' : 'Save & Publish Offer')}
              </button>
            )}
          </div>
        </div>
      </form>

      {/* ── Offers List Table Card ── */}
      <div className="card" style={{ padding: '1.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <h2 style={{ fontSize: '1.1rem', margin: 0 }}>All Configured Offers ({total})</h2>
            <ColumnVisibility
              columns={OFFER_COLS}
              visibleColumns={visibleColumns}
              onToggle={toggleColumn}
              onReset={resetColumns}
            />
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <input
              type="text"
              placeholder="Search offers…"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                loadOffers(1, { search: e.target.value });
              }}
              style={{ padding: '0.45rem 0.65rem', borderRadius: 6, border: '1px solid var(--border-card)', fontSize: '0.85rem' }}
            />
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                loadOffers(1, { statusFilter: e.target.value });
              }}
              style={{ padding: '0.45rem', borderRadius: 6, border: '1px solid var(--border-card)', fontSize: '0.85rem' }}
            >
              <option value="">All Statuses</option>
              <option value="1">Active Only</option>
              <option value="0">Inactive Only</option>
            </select>
          </div>
        </div>

        <TableContainer loading={loading}>
          <table className="table" style={{ width: '100%' }}>
            <thead>
              <tr>
                {isVisible('sno') && <th style={{ width: 50 }}>S.No</th>}
                {isVisible('status') && <th style={{ width: 80 }}>Status</th>}
                {isVisible('banner') && <th style={{ width: 90 }}>Banner</th>}
                {isVisible('title') && <th>Offer Title & Badge</th>}
                {isVisible('target') && <th>Target Scope</th>}
                {isVisible('discount') && <th>Discount</th>}
                {isVisible('dates') && <th>Validity</th>}
                {isVisible('catalog_view') && <th>Placement</th>}
                {isVisible('actions') && <th style={{ textAlign: 'right' }}>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {offers.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                    No promotional offers created yet. Use the form above to add your first offer!
                  </td>
                </tr>
              ) : (
                offers.map((o, idx) => {
                  const isDateActive = new Date() >= new Date(o.start_date) && new Date() <= new Date(o.end_date);
                  return (
                    <tr key={o.uid}>
                      {isVisible('sno') && <td>{(page - 1) * pageSize + idx + 1}</td>}
                      {isVisible('status') && (
                        <td>
                          <button
                            type="button"
                            onClick={() => handleToggle(o)}
                            style={{
                              border: 'none',
                              borderRadius: 20,
                              padding: '0.2rem 0.6rem',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              background: o.is_active ? '#dcfce7' : '#fee2e2',
                              color: o.is_active ? '#15803d' : '#b91c1c'
                            }}
                          >
                            {o.is_active ? 'Active' : 'Inactive'}
                          </button>
                        </td>
                      )}
                      {isVisible('banner') && (
                        <td>
                          {o.media_filename ? (
                            o.media_type === 'video' ? (
                              <video
                                src={`/images/${o.media_filename}`}
                                style={{ width: 56, height: 42, borderRadius: 4, objectFit: 'cover' }}
                                muted
                              />
                            ) : (
                              <img
                                src={`/images/${o.media_filename}`}
                                alt="Banner"
                                style={{ width: 56, height: 42, borderRadius: 4, objectFit: 'cover' }}
                              />
                            )
                          ) : (
                            <span style={{ fontSize: '1.2rem', title: 'Dynamic Slideshow' }}>🎬</span>
                          )}
                        </td>
                      )}
                      {isVisible('title') && (
                        <td>
                          <div style={{ fontWeight: 700, color: 'var(--text-heading)' }}>
                            {o.title}
                          </div>
                          <span
                            style={{
                              display: 'inline-block',
                              marginTop: '0.2rem',
                              padding: '0.1rem 0.45rem',
                              borderRadius: 4,
                              background: o.accent_color || '#f59e0b',
                              color: '#fff',
                              fontSize: '0.72rem',
                              fontWeight: 800
                            }}
                          >
                            {o.badge_text || 'OFFER'}
                          </span>
                        </td>
                      )}
                      {isVisible('target') && (
                        <td>
                          <span style={{ fontWeight: 600 }}>
                            {o.target_type === 'all' && '🌐 All Products'}
                            {o.target_type === 'product' && `🏷️ Products (${o.target_uids?.length || 0})`}
                            {o.target_type === 'design' && `🎨 Designs (${o.target_uids?.length || 0})`}
                            {o.target_type === 'size' && `📏 Sizes (${o.target_uids?.length || 0})`}
                          </span>
                        </td>
                      )}
                      {isVisible('discount') && (
                        <td>
                          {o.discount_type === 'percentage' && (
                            <strong style={{ color: '#16a34a' }}>{o.discount_value}% OFF</strong>
                          )}
                          {o.discount_type === 'flat_amount' && (
                            <strong style={{ color: '#16a34a' }}>₹{o.discount_value} OFF / pc</strong>
                          )}
                          {o.discount_type === 'qty_based' && (
                            <span style={{ color: '#2563eb', fontWeight: 600 }}>
                              📦 Tiered (Qty based)
                            </span>
                          )}
                        </td>
                      )}
                      {isVisible('dates') && (
                        <td style={{ fontSize: '0.82rem' }}>
                          <div>{formatDate(o.start_date)} - {formatDate(o.end_date)}</div>
                          <span style={{ fontSize: '0.72rem', color: isDateActive ? '#16a34a' : '#f59e0b', fontWeight: 600 }}>
                            {isDateActive ? '● Running Now' : (new Date() < new Date(o.start_date) ? '⏳ Upcoming' : '⌛ Expired')}
                          </span>
                        </td>
                      )}
                      {isVisible('catalog_view') && (
                        <td style={{ fontSize: '0.82rem' }}>
                          {o.show_in_catalog ? (
                            <span>✓ {o.banner_position}</span>
                          ) : (
                            <span style={{ color: 'var(--text-muted)' }}>Hidden</span>
                          )}
                        </td>
                      )}
                      {isVisible('actions') && (
                        <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                          {checkActionAllowed('edit', o.entry_datetime) && (
                            <button
                              type="button"
                              onClick={() => startEdit(o)}
                              className="icon-btn edit-btn"
                              title="Edit offer"
                              style={{ marginRight: '0.4rem' }}
                            >
                              ✏️
                            </button>
                          )}
                          {checkActionAllowed('delete', o.entry_datetime) && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(o)}
                              className="icon-btn delete-btn"
                              title="Delete offer"
                            >
                              🗑️
                            </button>
                          )}
                          {!checkActionAllowed('edit', o.entry_datetime) && !checkActionAllowed('delete', o.entry_datetime) && (
                            <span style={{ color: 'var(--text-light)', fontSize: '0.8rem' }}>—</span>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </TableContainer>
      </div>

      {/* ── Delete Modal ── */}
      {deleteTarget && (
        <div className="modal-overlay">
          <div className="modal-box" style={{ maxWidth: 420 }}>
            <h3 className="modal-title" style={{ color: '#ef4444' }}>Delete Offer?</h3>
            <p className="modal-msg">
              Are you sure you want to remove offer <strong>"{deleteTarget.title}"</strong>? It will no longer be visible in the catalog or apply discounts to customer orders.
            </p>
            <div className="modal-actions">
              <button className="btn-cancel" onClick={() => setDeleteTarget(null)}>Cancel</button>
              <button className="btn-confirm-delete" onClick={confirmDelete}>Yes, Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
