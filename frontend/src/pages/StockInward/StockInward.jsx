import { useEffect, useState, useRef } from 'react';
import FloatingField from '../../components/FloatingField.jsx';
import NumericInput from '../../components/NumericInput.jsx';
import SearchableSelect from '../../components/SearchableSelect.jsx';
import SortableHeader from '../../components/SortableHeader.jsx';
import ImageMatchPicker from '../../components/ImageMatchPicker.jsx';
import { listSizes } from '../../api/size.js';
import { listDealers } from '../../api/dealer.js';
import { listBanks } from '../../api/bank.js';
import { listProductNames } from '../../api/productName.js';
import { listDesignNames } from '../../api/designName.js';
import { listStockInward, createStockInward, updateStockInward, deleteStockInward } from '../../api/stockInward.js';
import { uploadNewDesignImage } from '../../api/stock.js';
import ColumnVisibility, { useColumnVisibility } from '../../components/ColumnVisibility.jsx';
import { TableContainer } from '../../components/TableLoadingOverlay.jsx';
import { generateClientUid } from '../../utils/uid.js';
import usePagePermissions from '../../utils/permissionManager.js';

const STOCK_INWARD_COLS = [
  { key: 'sno', label: 'S.No', defaultVisible: true },
  { key: 'picture', label: 'Picture', defaultVisible: true },
  { key: 'product_name', label: 'Product Name', defaultVisible: true },
  { key: 'design_name', label: 'Design Name', defaultVisible: true },
  { key: 'design_no', label: 'Design #', defaultVisible: true },
  { key: 'size', label: 'Size', defaultVisible: true },
  { key: 'dealer', label: 'Dealer/Opening', defaultVisible: true },
  { key: 'pieces', label: 'Pieces', defaultVisible: true },
  { key: 'avg_purchase', label: 'Avg Purchase', defaultVisible: true },
  { key: 'purchase_per_pc', label: 'Purchase/pc', defaultVisible: true },
  { key: 'sales_per_pc', label: 'Sales/pc', defaultVisible: true },
  { key: 'entry_date', label: 'Entry Date', defaultVisible: true },
  { key: 'actions', label: 'Actions', defaultVisible: true }
];

function sizeLabel(s) {
  if (!s) return 'Standard Size';
  return `${s.height_ft || 0} x ${s.width_ft || 0} x ${s.thickness_mm || 0}mm`;
}

/* ── Indian number formatter ────────────────────────────── */
const inr = (n) =>
  Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/* ── SVG icon helpers ─────────────────────────────────────── */
const IconEdit = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="15" height="15">
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
  </svg>
);
const IconTrash = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="15" height="15">
    <polyline points="3 6 5 6 21 6"/>
    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
    <path d="M10 11v6"/><path d="M14 11v6"/>
    <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
  </svg>
);

/* ── Image Lightbox Popup Modal ──────────────────────────── */
function LightboxModal({ image, onClose }) {
  if (!image) return null;
  return (
    <div className="modal-overlay" onClick={onClose} style={{ backdropFilter: 'blur(6px)', zIndex: 1000 }}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '600px', width: '90%', padding: '1.25rem', textAlign: 'center', position: 'relative' }}>
        <button
          type="button"
          onClick={onClose}
          style={{ position: 'absolute', top: 12, right: 12, background: '#f1f5f9', border: 'none', borderRadius: '50%', width: 32, height: 32, cursor: 'pointer', fontSize: '1.1rem', fontWeight: 'bold', color: '#64748b' }}
        >
          ✕
        </button>
        <h3 style={{ marginBottom: '0.75rem', fontSize: '1.05rem', color: '#1e293b' }}>{image.title || 'Product Image Preview'}</h3>
        <img
          src={image.url}
          alt={image.title || 'Product Preview'}
          style={{ maxWidth: '100%', maxHeight: '70vh', objectFit: 'contain', borderRadius: 8, border: '1px solid #cbd5e1', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
        />
      </div>
    </div>
  );
}

/* ── Delete Confirmation Modal ────────────────────────────── */
function DeleteModal({ onConfirm, onCancel }) {
  return (
    <div className="modal-overlay">
      <div className="modal-box">
        <div className="modal-icon">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
            stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="40" height="40">
            <polyline points="3 6 5 6 21 6"/>
            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
            <path d="M10 11v6"/><path d="M14 11v6"/>
            <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
          </svg>
        </div>
        <h3 className="modal-title">Delete Entry?</h3>
        <p className="modal-msg">This action cannot be undone. Are you sure you want to delete this stock inward record?</p>
        <div className="modal-actions">
          <button className="btn-cancel" onClick={onCancel}>Cancel</button>
          <button className="btn-confirm-delete" onClick={onConfirm}>Yes, Delete</button>
        </div>
      </div>
    </div>
  );
}

/* ── Main Component ───────────────────────────────────────── */
export default function StockInward() {
  const { canEdit, canDelete, checkActionAllowed } = usePagePermissions('stock_inward');

  const [sizes, setSizes]                 = useState([]);
  const [sizeCountMap, setSizeCountMap]   = useState({}); // size_uid -> inward record count
  const [dealers, setDealers]             = useState([]);
  const [banks, setBanks]                 = useState([]);
  const [products, setProducts]           = useState([]);
  const [designs, setDesigns]             = useState([]);
  const [productNameUid, setProductNameUid] = useState('');
  const productNameUidRef = useRef(productNameUid);
  useEffect(() => {
    productNameUidRef.current = productNameUid;
  }, [productNameUid]);
  const [designNameUid, setDesignNameUid]   = useState('');
  const [isOpening, setIsOpening]         = useState(false);
  const [dealerUid, setDealerUid]         = useState('');
  const [sizeUid, setSizeUid]             = useState('');
  const [pieces, setPieces]               = useState('');
  const [avgTotalRate, setAvgTotalRate]   = useState('');
  const [sellingPricePerPiece, setSellingPricePerPiece] = useState('');
  const [resolvedImage, setResolvedImage] = useState(null);
  const [galleryImages, setGalleryImages] = useState([]); // [{ filename, previewUrl }]
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [pickerKey, setPickerKey]           = useState(0);
  const [items, setItems]                 = useState([]);
  const [editingStagedKey, setEditingStagedKey] = useState(null);
  const [error, setError]                 = useState(null);
  const [saving, setSaving]               = useState(false);

  /* ── Multi-Payment Options (for Dealer Inwards) ── */
  const [purchasePayments, setPurchasePayments] = useState([]); // [{ key, payment_mode, amount, bank_uid, bank_name, ref_number, transaction_date }]
  const [inputPayMode, setInputPayMode]         = useState('cash'); // 'cash' | 'bank' | 'upi' | 'cheque'
  const [inputPayAmount, setInputPayAmount]     = useState('');
  const [inputPayBankUid, setInputPayBankUid]   = useState('');
  const [inputPayRef, setInputPayRef]           = useState('');
  const [inputPayDate, setInputPayDate]         = useState(new Date().toISOString().slice(0, 10));
  const [purchaseDueDate, setPurchaseDueDate]   = useState('');
  const [purchaseDueNarration, setPurchaseDueNarration] = useState('');

  const [rows, setRows]                   = useState([]);
  const [page, setPage]                   = useState(1);
  const [pageSize, setPageSize]           = useState(10);
  const [total, setTotal]                 = useState(0);
  const [search, setSearch]               = useState('');
  const [sortBy, setSortBy]               = useState('entry_datetime');
  const [sortDir, setSortDir]             = useState('desc');
  const [loading, setLoading]             = useState(false);

  const { visibleColumns, toggleColumn, resetColumns, isVisible } = useColumnVisibility(
    'stock_inward_columns',
    STOCK_INWARD_COLS
  );

  /* ── In-place Editing & Lightbox State ── */
  const [editingUid, setEditingUid]       = useState(null); // uid of row being edited
  const [deleteUid, setDeleteUid]         = useState(null); // uid awaiting delete
  const [lightbox, setLightbox]           = useState(null); // { url, title }

  const handleMultiplePhotosUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploadingGallery(true);
    setError(null);
    try {
      const uploaded = [];
      for (const file of files) {
        const res = await uploadNewDesignImage(file);
        if (res?.data?.filename) {
          uploaded.push({
            filename: res.data.filename,
            previewUrl: `/images/${res.data.filename}`
          });
        }
      }
      setGalleryImages((prev) => [...prev, ...uploaded]);
    } catch (err) {
      setError('Failed to upload some additional photos: ' + (err.message || 'Unknown error'));
    } finally {
      setUploadingGallery(false);
      e.target.value = '';
    }
  };

  const handleRemoveGalleryImage = (index) => {
    setGalleryImages((prev) => prev.filter((_, idx) => idx !== index));
  };

  const load = async (p = page, opts = {}) => {
    setLoading(true);
    try {
      const q  = opts.q        ?? search;
      const sb = opts.sortBy   ?? sortBy;
      const sd = opts.sortDir  ?? sortDir;
      const ps = opts.pageSize ?? pageSize;
      const res = await listStockInward(p, ps, { q, sortBy: sb, sortDir: sd });
      setRows(res.data || []);
      setTotal(res.total || 0);
      setPage(res.page || 1);
    } catch (err) {
      console.error('Failed to load stock inward:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    (async () => {
      const [sizeRes, dealerRes, inwardRes, bankRes, productRes] = await Promise.all([
        listSizes(1, 100),
        listDealers(1, 100),
        listStockInward(1, 9999, {}),
        listBanks(1, 100).catch(() => ({ data: [] })),
        listProductNames(1, 100, { all: true, isActive: 1 }).catch(() => ({ data: [] }))
      ]);
      setSizes(sizeRes.data || []);
      setDealers(dealerRes.data || []);
      setBanks(bankRes.data || []);
      setProducts(productRes.data || []);
      if (bankRes.data?.length > 0) setInputPayBankUid(bankRes.data[0].uid);
      // Build size_uid -> record count map from all inward rows
      const countMap = {};
      for (const r of (inwardRes.data || [])) {
        if (r.size_uid) countMap[r.size_uid] = (countMap[r.size_uid] || 0) + 1;
      }
      setSizeCountMap(countMap);
      await load(1);
    })();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /* ── Background Master Refetchers (Safe reload without page refresh) ── */
  const refreshProducts = async (autoSelectUid = null) => {
    try {
      const res = await listProductNames(1, 100, { all: true, isActive: 1 });
      const list = res.data || [];
      setProducts(list);
      if (autoSelectUid) {
        setProductNameUid(autoSelectUid);
      }
      return list;
    } catch (err) {
      console.error('Failed to refresh products:', err);
      return [];
    }
  };

  const refreshDesigns = async (targetProductUid = productNameUid, autoSelectDesignUid = null) => {
    if (!targetProductUid) {
      setDesigns([]);
      return [];
    }
    try {
      const res = await listDesignNames(1, 200, { all: true, isActive: 1, product_name_uid: targetProductUid });
      const list = res.data || [];
      setDesigns(list);
      if (autoSelectDesignUid) {
        setDesignNameUid(autoSelectDesignUid);
      }
      return list;
    } catch (err) {
      console.error('Failed to refresh designs:', err);
      return [];
    }
  };

  const refreshSizes = async (autoSelectUid = null) => {
    try {
      const res = await listSizes(1, 100);
      const list = res.data || [];
      setSizes(list);
      if (autoSelectUid) {
        setSizeUid(autoSelectUid);
      }
      return list;
    } catch (err) {
      console.error('Failed to refresh sizes:', err);
      return [];
    }
  };

  /* ── Load Designs for the chosen Product ── */
  useEffect(() => {
    if (!productNameUid) {
      setDesigns([]);
      return;
    }
    refreshDesigns(productNameUid);
  }, [productNameUid]);

  /* ── Cross-Tab Master Updates & Window Focus Listeners ── */
  useEffect(() => {
    const bc = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('erp_master_updates') : null;

    const handleMasterUpdate = async (data) => {
      if (!data) return;
      if (data.type === 'PRODUCT_CREATED' || data.type === 'PRODUCT_UPDATED') {
        await refreshProducts(data.uid);
      } else if (data.type === 'DESIGN_CREATED' || data.type === 'DESIGN_UPDATED') {
        const currentProd = productNameUidRef.current;
        if (!currentProd || String(currentProd) !== String(data.product_uid)) {
          setProductNameUid(data.product_uid);
        }
        await refreshDesigns(data.product_uid, data.uid);
      } else if (data.type === 'SIZE_CREATED' || data.type === 'SIZE_UPDATED') {
        await refreshSizes(data.uid);
      }
    };

    if (bc) {
      bc.onmessage = (e) => {
        handleMasterUpdate(e.data);
      };
    }

    const handleStorage = (e) => {
      if (e.key === 'last_master_update' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          handleMasterUpdate(parsed);
        } catch (err) {}
      }
    };
    window.addEventListener('storage', handleStorage);

    const handleWindowFocus = () => {
      // Whenever user switches back from the Product, Design, or Size Master tab:
      refreshProducts();
      refreshSizes();
      const currentProd = productNameUidRef.current;
      if (currentProd) {
        refreshDesigns(currentProd);
      }
    };
    window.addEventListener('focus', handleWindowFocus);

    return () => {
      if (bc) bc.close();
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('focus', handleWindowFocus);
    };
  }, []);

  const openNewProductTab = () => {
    window.open('/product-name-master?from=stock-inward', '_blank');
  };

  const openNewDesignTab = () => {
    const params = new URLSearchParams();
    params.set('from', 'stock-inward');
    if (productNameUid) {
      params.set('product_uid', productNameUid);
    }
    window.open(`/design-name-master?${params.toString()}`, '_blank');
  };

  const openNewSizeTab = () => {
    window.open('/size-master?from=stock-inward', '_blank');
  };

  useEffect(() => {
    const t = setTimeout(() => load(1, { q: search }), 300);
    return () => clearTimeout(t);
  }, [search]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSort = (key, dir) => {
    if (loading) return;
    setSortBy(key); setSortDir(dir);
    load(1, { sortBy: key, sortDir: dir });
  };

  const handlePageSizeChange = (e) => {
    const ps = Number(e.target.value);
    setPageSize(ps);
    load(1, { pageSize: ps });
  };

  const avgRatePerPiece = pieces && avgTotalRate
    ? (Number(avgTotalRate) / Number(pieces)).toFixed(2) : null;

  /* Add or update a staged item */
  const addOrUpdateItem = () => {
    setError(null);
    if (!productNameUid) { setError('Product Name is strictly mandatory. Please select a product.'); return; }
    if (!designNameUid) { setError('Design Name is strictly mandatory. Please select a design.'); return; }
    if (!sizeUid) { setError('Select a size first.'); return; }
    if (!pieces || !avgTotalRate) { setError('Enter pieces and avg total rate.'); return; }
    // Main display photo is strictly mandatory (1 image alone)
    if (!resolvedImage || !resolvedImage.image_filename) {
      setError('Main Display Image is strictly mandatory. Please capture or select 1 display image.');
      return;
    }

    // Duplicate guard: same image_filename + same size_uid + same design_name_uid already staged?
    if (!editingStagedKey && resolvedImage.image_filename) {
      const duplicate = items.find(
        (i) => i.image_filename === resolvedImage.image_filename && i.size_uid === sizeUid && i.design_name_uid === designNameUid
      );
      if (duplicate) {
        setError(
          `This item with the same design and size is already staged (${duplicate.design_name || duplicate.design_note || 'same design'}). ` +
          'Edit the existing staged item to add more pieces, or choose a different size/design.'
        );
        return;
      }
    }

    const targetSize = sizes.find((s) => s.uid === sizeUid);
    const chosenProduct = products.find((p) => p.uid === productNameUid);
    const chosenDesign = designs.find((d) => d.uid === designNameUid);

    const itemData = {
      product_name_uid: productNameUid,
      product_name: chosenProduct?.product_name || '',
      product_code: chosenProduct?.product_code || '',
      design_name_uid: designNameUid,
      design_name: chosenDesign?.design_name || '',
      design_code: chosenDesign?.design_code || '',
      size_uid: sizeUid,
      size_label: sizeLabel(targetSize),
      pieces: Number(pieces),
      avg_total_rate: Number(avgTotalRate),
      avg_rate_per_piece: Number(avgRatePerPiece),
      selling_price_per_piece: sellingPricePerPiece ? Number(sellingPricePerPiece) : null,
      image_filename: resolvedImage.image_filename,
      gallery_images: galleryImages.map(g => g.filename),
      preview_url: resolvedImage.previewUrl || (resolvedImage.image_filename ? `/images/${resolvedImage.image_filename}` : null),
      gallery_previews: galleryImages,
      design_note: chosenDesign?.design_name
        ? `${chosenDesign.design_name}${chosenDesign.design_code ? ` (${chosenDesign.design_code})` : ''}`
        : (resolvedImage.isNewDesign
          ? 'New design'
          : (resolvedImage.design_number ? `Design #${resolvedImage.design_number}` : 'Existing design')),
    };

    if (editingStagedKey) {
      /* Update existing staged item */
      setItems((it) => it.map((i) => i.key === editingStagedKey ? { ...i, ...itemData } : i));
      setEditingStagedKey(null);
    } else {
      /* Add new staged item */
      setItems((it) => [...it, { key: generateClientUid(), ...itemData }]);
    }

    // Reset item input fields AND image — the image is already saved in the staged item
    setProductNameUid(''); setDesignNameUid('');
    setSizeUid(''); setPieces(''); setAvgTotalRate(''); setSellingPricePerPiece('');
    setResolvedImage(null);
    setGalleryImages([]);
    setPickerKey((k) => k + 1);
  };

  /* Edit a staged item */
  const editStagedItem = async (key) => {
    const item = items.find((i) => i.key === key);
    if (!item) return;
    setProductNameUid(item.product_name_uid || '');
    if (item.product_name_uid) {
      try {
        const res = await listDesignNames(1, 200, { all: true, isActive: 1, product_name_uid: item.product_name_uid });
        setDesigns(res.data || []);
      } catch (err) {
        console.error(err);
      }
    }
    setDesignNameUid(item.design_name_uid || '');
    setSizeUid(item.size_uid);
    setPieces(String(item.pieces));
    setAvgTotalRate(String(item.avg_total_rate));
    setSellingPricePerPiece(item.selling_price_per_piece ? String(item.selling_price_per_piece) : '');
    if (item.gallery_previews) {
      setGalleryImages(item.gallery_previews);
    } else if (item.gallery_images) {
      setGalleryImages(item.gallery_images.map(fn => ({ filename: fn, previewUrl: `/images/${fn}` })));
    } else {
      setGalleryImages([]);
    }
    setEditingStagedKey(key);
  };

  const cancelStagedEdit = () => {
    setEditingStagedKey(null);
    setProductNameUid(''); setDesignNameUid('');
    setSizeUid(''); setPieces(''); setAvgTotalRate(''); setSellingPricePerPiece('');
    setResolvedImage(null);
    setGalleryImages([]);
  };

  const removeItem = (key) => {
    setItems((it) => it.filter((i) => i.key !== key));
    if (editingStagedKey === key) cancelStagedEdit();
  };

  const stagedTotalAmount = items.reduce((s, i) => s + Number(i.avg_total_rate || 0), 0);
  const stagedPaidAmount = purchasePayments.reduce((s, p) => s + Number(p.amount || 0), 0);
  const stagedDueAmount = Math.max(0, stagedTotalAmount - stagedPaidAmount);

  const handleAddPayment = () => {
    setError(null);
    const amt = Number(inputPayAmount || 0);
    if (amt <= 0) {
      setError('Please enter a valid payment amount greater than zero.');
      return;
    }
    if (stagedPaidAmount + amt > stagedTotalAmount) {
      setError(`Cannot add ₹${inr(amt)}. Total payments (₹${inr(stagedPaidAmount + amt)}) cannot exceed total purchase cost (₹${inr(stagedTotalAmount)}).`);
      return;
    }
    const isBank = inputPayMode !== 'cash';
    const selectedBank = banks.find((b) => b.uid === inputPayBankUid) || (banks.length > 0 ? banks[0] : null);
    const bankUidToUse = isBank ? (inputPayBankUid || selectedBank?.uid || null) : null;
    const bankNameToUse = isBank && selectedBank ? `${selectedBank.bank_name} (${selectedBank.bank_code || selectedBank.account_number?.slice(-4) || ''})` : null;

    setPurchasePayments((prev) => [
      ...prev,
      {
        key: generateClientUid(),
        payment_mode: inputPayMode,
        amount: amt,
        bank_uid: bankUidToUse,
        bank_name: bankNameToUse,
        ref_number: inputPayRef ? inputPayRef.trim() : null,
        transaction_date: inputPayDate || new Date().toISOString().slice(0, 10)
      }
    ]);

    setInputPayAmount('');
    setInputPayRef('');
  };

  const handleRemovePayment = (key) => {
    setPurchasePayments((prev) => prev.filter((p) => p.key !== key));
  };

  const setQuickFullCredit = () => {
    setPurchasePayments([]);
  };

  const setQuickFullCash = () => {
    if (stagedTotalAmount <= 0) return;
    setPurchasePayments([
      {
        key: generateClientUid(),
        payment_mode: 'cash',
        amount: stagedTotalAmount,
        bank_uid: null,
        bank_name: null,
        ref_number: null,
        transaction_date: new Date().toISOString().slice(0, 10)
      }
    ]);
  };

  const setQuickFullBank = () => {
    if (stagedTotalAmount <= 0) return;
    const defaultBank = banks[0] || null;
    setPurchasePayments([
      {
        key: generateClientUid(),
        payment_mode: 'bank',
        amount: stagedTotalAmount,
        bank_uid: defaultBank?.uid || null,
        bank_name: defaultBank ? `${defaultBank.bank_name} (${defaultBank.bank_code || ''})` : 'Default Bank',
        ref_number: null,
        transaction_date: new Date().toISOString().slice(0, 10)
      }
    ]);
  };

  const saveAll = async () => {
    setError(null);
    if (!isOpening && !dealerUid) { setError('Select a dealer, or tick Opening.'); return; }
    if (items.length === 0) { setError('Add at least one item.'); return; }

    const validPayments = isOpening ? [] : purchasePayments;
    const totalPaid = validPayments.reduce((s, p) => s + Number(p.amount || 0), 0);

    setSaving(true);
    try {
      if (editingUid) {
        /* In editing mode: update existing record if present in items, and create any newly added items */
        const existingItem = items.find((i) => i.isExisting && i.uid === editingUid);
        if (existingItem) {
          await updateStockInward(editingUid, {
            product_name_uid: existingItem.product_name_uid || null,
            design_name_uid: existingItem.design_name_uid || null,
            size_uid: existingItem.size_uid,
            pieces: existingItem.pieces,
            avg_total_rate: existingItem.avg_total_rate,
            selling_price_per_piece: existingItem.selling_price_per_piece || null,
          });
        }
        const newItems = items.filter((i) => !i.isExisting);
        if (newItems.length > 0) {
          await createStockInward({
            is_opening: isOpening,
            dealer_uid: isOpening ? null : dealerUid,
            items: newItems.map(({ product_name_uid, design_name_uid, size_uid, pieces, avg_total_rate, selling_price_per_piece, image_filename, gallery_images }) =>
              ({ product_name_uid, design_name_uid, size_uid, pieces, avg_total_rate, selling_price_per_piece, image_filename, gallery_images })),
            payments: validPayments,
            paid_amount: totalPaid,
            due_date: purchaseDueDate || null,
            due_narration: purchaseDueNarration || null
          });
        }
        cancelEdit();
        await load(page);
      } else {
        /* Standard Batch creation */
        await createStockInward({
          is_opening: isOpening,
          dealer_uid: isOpening ? null : dealerUid,
          items: items.map(({ product_name_uid, design_name_uid, size_uid, pieces, avg_total_rate, selling_price_per_piece, image_filename, gallery_images }) =>
            ({ product_name_uid, design_name_uid, size_uid, pieces, avg_total_rate, selling_price_per_piece, image_filename, gallery_images })),
          payments: validPayments,
          paid_amount: totalPaid,
          due_date: purchaseDueDate || null,
          due_narration: purchaseDueNarration || null
        });
        setItems([]);
        setProductNameUid(''); setDesignNameUid('');
        setSizeUid(''); setPieces(''); setAvgTotalRate(''); setSellingPricePerPiece('');
        setResolvedImage(null);
        setGalleryImages([]);
        setPickerKey((k) => k + 1);
        setPurchasePayments([]);
        setInputPayAmount('');
        setInputPayRef('');
        setPurchaseDueDate('');
        setPurchaseDueNarration('');
        await load(1);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  /* ── Start In-Place History Editing ── */
  const startEdit = (r) => {
    setError(null);
    setIsOpening(Boolean(r.is_opening));
    setDealerUid(r.is_opening ? '' : (r.dealer_uid || ''));
    setEditingUid(r.uid);
    setEditingStagedKey(null);

    const targetSize = sizes.find((s) => s.uid === r.size_uid);
    const existingStagedItem = {
      key: generateClientUid(),
      uid: r.uid,
      isExisting: true,
      product_name_uid: r.product_name_uid || null,
      product_name: r.product_name || '',
      product_code: r.product_code || '',
      design_name_uid: r.design_name_uid || null,
      design_name: r.design_name || '',
      design_code: r.design_code || '',
      size_uid: r.size_uid,
      size_label: targetSize ? sizeLabel(targetSize) : `${r.width_ft} x ${r.height_ft} x ${r.thickness_mm}mm`,
      pieces: Number(r.pieces),
      avg_total_rate: Number(r.avg_total_rate),
      avg_rate_per_piece: Number(r.avg_rate_per_piece),
      selling_price_per_piece: r.selling_price_per_piece ? Number(r.selling_price_per_piece) : null,
      image_filename: r.image_filename,
      preview_url: r.image_filename ? `/images/${r.image_filename}` : null,
      design_note: r.design_name ? `${r.design_name}${r.design_code ? ` (${r.design_code})` : ''}` : (r.design_number ? `Design #${r.design_number}` : 'Existing design'),
    };

    setItems([existingStagedItem]);

    const initialTag = {
      isNewDesign: false,
      image_filename: r.image_filename,
      design_number: r.design_number ? `Design #${r.design_number}` : null,
      previewUrl: r.image_filename ? `/images/${r.image_filename}` : null,
    };
    setResolvedImage(initialTag);
    setPickerKey((k) => k + 1);

    // Clear item inputs so user can add additional items immediately or edit the staged item
    setSizeUid(''); setPieces(''); setAvgTotalRate(''); setSellingPricePerPiece('');

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEdit = () => {
    setEditingUid(null);
    setEditingStagedKey(null);
    setItems([]);
    setSizeUid(''); setPieces(''); setAvgTotalRate(''); setSellingPricePerPiece('');
    setDealerUid(''); setIsOpening(false); setError(null);
    setResolvedImage(null);
    setGalleryImages([]);
    setPickerKey((k) => k + 1);
  };

  const confirmDelete = async () => {
    if (!deleteUid) return;
    try {
      await deleteStockInward(deleteUid);
      setDeleteUid(null);
      if (editingUid === deleteUid) cancelEdit();
      await load(page);
    } catch (err) {
      setError(err.message || 'Cannot delete inward entry linked to transactions.');
      setDeleteUid(null);
    }
  };

  /* Pagination helpers */
  const totalPages  = Math.max(Math.ceil(total / pageSize), 1);
  const startRecord = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const endRecord   = Math.min(page * pageSize, total);

  const pageNumbers = Array.from({ length: totalPages }, (_, i) => i + 1)
    .filter(p => p === 1 || p === totalPages || Math.abs(p - page) <= 2)
    .reduce((acc, p, idx, arr) => {
      if (idx > 0 && p - arr[idx - 1] > 1) acc.push('...');
      acc.push(p);
      return acc;
    }, []);

  const editingRow = rows.find(r => r.uid === editingUid);

  return (
    <div className="page">
      <h1>Stock Inward</h1>

      {/* ── Editing Header Alert ── */}
      {editingUid && (
        <div style={{ background: '#e0f2fe', border: '1px solid #7dd3fc', color: '#0369a1', padding: '0.75rem 1rem', borderRadius: 8, marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 600 }}>
          <span>✏️ Editing Stock Inward Entry {editingRow?.design_number ? `— Design #${editingRow.design_number}` : ''}</span>
          <button type="button" onClick={cancelEdit} style={{ background: '#0284c7', color: '#fff', border: 'none', padding: '0.35rem 0.85rem', borderRadius: 6, cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600 }}>
            Cancel editing
          </button>
        </div>
      )}

      {/* ── Entry form ── */}
      <div className="form-row">
        <label className="checkbox-label">
          <input type="checkbox" checked={isOpening} onChange={(e) => setIsOpening(e.target.checked)} />
          Opening
        </label>
        <div style={{ flex: 1 }}>
          <label style={{ display: 'block', marginBottom: '0.25rem' }}>
            Dealer {isOpening ? <span style={{ color: '#64748b', fontWeight: 400 }}>(Optional)</span> : <span style={{ color: '#ef4444' }}>*</span>}
          </label>
          <SearchableSelect
            options={dealers.map((d) => ({
              value: d.uid,
              label: d.dealer_name,
              sublabel: d.dealer_code ? `Code: ${d.dealer_code}` : ''
            }))}
            value={dealerUid}
            onChange={(val) => setDealerUid(val)}
            placeholder={isOpening ? 'Select dealer (optional)…' : 'Select dealer…'}
            disabled={isOpening}
          />
        </div>
      </div>

      <div className="card">
        <h3>{editingStagedKey ? 'Edit staged item' : 'Add item'}</h3>

        {/* ── Product Name & Design Name (Mandatory) with Master Quick-Add + buttons ── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
              <label style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-heading, #0f172a)', margin: 0 }}>
                🏷️ Product Name <span style={{ color: '#ef4444' }}>* (Mandatory)</span>
              </label>
              <button
                type="button"
                onClick={openNewProductTab}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--primary, #38bdf8)',
                  cursor: 'pointer',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.2rem',
                  padding: 0
                }}
                title="Open Product Master in new tab"
              >
                + New Product ↗
              </button>
            </div>
            <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center' }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <SearchableSelect
                  options={products.map((p) => ({
                    value: p.uid,
                    label: p.product_name,
                    sublabel: p.product_code ? `Code: ${p.product_code}` : (p.hsn_code ? `HSN: ${p.hsn_code}` : '')
                  }))}
                  value={productNameUid}
                  onChange={(val) => {
                    setProductNameUid(val);
                    setDesignNameUid('');
                  }}
                  placeholder="-- Select Product Name * --"
                  required
                />
              </div>
              <button
                type="button"
                onClick={openNewProductTab}
                title="Create new Product in Product Master (opens in a new tab)"
                className="btn btn-secondary"
                style={{
                  minWidth: '38px',
                  height: '38px',
                  padding: '0 0.75rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.25rem',
                  fontWeight: 700,
                  lineHeight: 1,
                  borderRadius: '6px',
                  border: '1px solid var(--primary, #3b82f6)',
                  background: 'rgba(59, 130, 246, 0.1)',
                  color: 'var(--primary, #38bdf8)',
                  cursor: 'pointer',
                  flexShrink: 0
                }}
              >
                +
              </button>
              <button
                type="button"
                onClick={() => refreshProducts()}
                title="Reload Product list"
                className="btn btn-secondary"
                style={{
                  width: '38px',
                  height: '38px',
                  padding: 0,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.95rem',
                  borderRadius: '6px',
                  border: '1px solid var(--border-color, #334155)',
                  background: 'transparent',
                  color: 'var(--text-muted, #94a3b8)',
                  cursor: 'pointer',
                  flexShrink: 0
                }}
              >
                🔄
              </button>
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
              <label style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-heading, #0f172a)', margin: 0 }}>
                🎨 Design Name <span style={{ color: '#ef4444' }}>* (Mandatory)</span>
              </label>
              <button
                type="button"
                onClick={openNewDesignTab}
                disabled={!productNameUid}
                style={{
                  background: 'none',
                  border: 'none',
                  color: productNameUid ? 'var(--primary, #38bdf8)' : 'var(--text-muted, #64748b)',
                  cursor: productNameUid ? 'pointer' : 'not-allowed',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.2rem',
                  padding: 0,
                  opacity: productNameUid ? 1 : 0.5
                }}
                title={productNameUid ? "Open Design Master for this product in new tab" : "Select a Product first"}
              >
                + New Design ↗
              </button>
            </div>
            <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center' }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <SearchableSelect
                  options={designs.map((d) => ({
                    value: d.uid,
                    label: d.design_name,
                    sublabel: [d.design_code ? `Code: ${d.design_code}` : '', d.color_tone].filter(Boolean).join(' • ')
                  }))}
                  value={designNameUid}
                  onChange={(val) => setDesignNameUid(val)}
                  placeholder={productNameUid ? (designs.length === 0 ? 'No designs yet. Click + to add' : '-- Select Design Name * --') : '← Select Product first'}
                  disabled={!productNameUid}
                  required
                />
              </div>
              <button
                type="button"
                onClick={openNewDesignTab}
                disabled={!productNameUid}
                title={productNameUid ? "Create new Design in Design Master (opens in a new tab)" : "Select a Product first to add a Design"}
                className="btn btn-secondary"
                style={{
                  minWidth: '38px',
                  height: '38px',
                  padding: '0 0.75rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.25rem',
                  fontWeight: 700,
                  lineHeight: 1,
                  borderRadius: '6px',
                  border: '1px solid var(--primary, #3b82f6)',
                  background: 'rgba(59, 130, 246, 0.1)',
                  color: 'var(--primary, #38bdf8)',
                  cursor: productNameUid ? 'pointer' : 'not-allowed',
                  opacity: productNameUid ? 1 : 0.45,
                  flexShrink: 0
                }}
              >
                +
              </button>
              <button
                type="button"
                onClick={() => productNameUid && refreshDesigns(productNameUid)}
                disabled={!productNameUid}
                title="Reload Design list"
                className="btn btn-secondary"
                style={{
                  width: '38px',
                  height: '38px',
                  padding: 0,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.95rem',
                  borderRadius: '6px',
                  border: '1px solid var(--border-color, #334155)',
                  background: 'transparent',
                  color: 'var(--text-muted, #94a3b8)',
                  cursor: productNameUid ? 'pointer' : 'not-allowed',
                  opacity: productNameUid ? 1 : 0.45,
                  flexShrink: 0
                }}
              >
                🔄
              </button>
            </div>
            {productNameUid && designs.length === 0 && (
              <div style={{ marginTop: '0.35rem', fontSize: '0.78rem', color: '#f59e0b', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <span>ℹ️ No designs exist for this product yet.</span>
                <button
                  type="button"
                  onClick={openNewDesignTab}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--primary, #38bdf8)',
                    cursor: 'pointer',
                    textDecoration: 'underline',
                    padding: 0,
                    fontSize: '0.78rem',
                    fontWeight: 600
                  }}
                >
                  Create design now →
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="form-row" style={{ alignItems: 'flex-end' }}>
          <div style={{ flex: '1.2 1 240px', minWidth: 220 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
              <label style={{ display: 'block', margin: 0, fontWeight: 600, fontSize: '0.85rem' }}>
                📏 Size <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <button
                type="button"
                onClick={openNewSizeTab}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--primary, #38bdf8)',
                  cursor: 'pointer',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.2rem',
                  padding: 0
                }}
                title="Open Size Master in new tab"
              >
                + New Size ↗
              </button>
            </div>
            <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center' }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <SearchableSelect
                  options={[...sizes]
                    .sort((a, b) => (sizeCountMap[b.uid] || 0) - (sizeCountMap[a.uid] || 0))
                    .map((s) => ({
                      value: s.uid,
                      label: sizeLabel(s),
                      sublabel: sizeCountMap[s.uid] ? `${sizeCountMap[s.uid]} record${sizeCountMap[s.uid] > 1 ? 's' : ''}` : 'No records yet'
                    }))}
                  value={sizeUid}
                  onChange={(val) => setSizeUid(val)}
                  placeholder="Select size…"
                />
              </div>
              <button
                type="button"
                onClick={openNewSizeTab}
                title="Create new Size in Size Master (opens in a new tab)"
                className="btn btn-secondary"
                style={{
                  minWidth: '38px',
                  height: '38px',
                  padding: '0 0.75rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.25rem',
                  fontWeight: 700,
                  lineHeight: 1,
                  borderRadius: '6px',
                  border: '1px solid var(--primary, #3b82f6)',
                  background: 'rgba(59, 130, 246, 0.1)',
                  color: 'var(--primary, #38bdf8)',
                  cursor: 'pointer',
                  flexShrink: 0
                }}
              >
                +
              </button>
              <button
                type="button"
                onClick={() => refreshSizes()}
                title="Reload Size list"
                className="btn btn-secondary"
                style={{
                  width: '38px',
                  height: '38px',
                  padding: 0,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.95rem',
                  borderRadius: '6px',
                  border: '1px solid var(--border-color, #334155)',
                  background: 'transparent',
                  color: 'var(--text-muted, #94a3b8)',
                  cursor: 'pointer',
                  flexShrink: 0
                }}
              >
                🔄
              </button>
            </div>
          </div>
          <div style={{ flex: 1 }}>
            <NumericInput label="Pieces *" value={pieces} onChange={setPieces} />
          </div>
          <div style={{ flex: 1 }}>
            <NumericInput label="Avg total rate (Purchase) *" value={avgTotalRate} onChange={setAvgTotalRate} />
          </div>
          <div style={{ flex: 1 }}>
            <NumericInput label="Sales rate / piece (Optional)" value={sellingPricePerPiece} onChange={setSellingPricePerPiece} placeholder="Enter sales rate..." />
          </div>
        </div>
        <div style={{ fontSize: '0.83rem', color: '#475569', marginTop: '0.5rem', marginBottom: '0.75rem' }}>
          Purchase rate / piece: <strong style={{ color: 'var(--text-heading, #0f172a)' }}>{avgRatePerPiece ? `₹${inr(avgRatePerPiece)}` : '-'}</strong>
          &nbsp;&nbsp;|&nbsp;&nbsp;
          Sales rate / piece: <strong style={{ color: '#16a34a' }}>{sellingPricePerPiece ? `₹${inr(sellingPricePerPiece)}` : '-'}</strong>
        </div>

        {/* ── 1. Primary Display Image (Mandatory - 1 Image Alone) ── */}
        <div style={{ marginTop: '1rem', border: '1px solid var(--border-card, #cbd5e1)', borderRadius: 8, padding: '1rem', background: 'var(--bg-card)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <label style={{ fontSize: '0.92rem', fontWeight: 700, color: 'var(--text-heading, #0f172a)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <span>⭐</span> 1. Main Display Image <span style={{ color: '#ef4444' }}>* (Mandatory — 1 Image Alone)</span>
            </label>
            {resolvedImage?.image_filename && (
              <span style={{ fontSize: '0.78rem', background: 'rgba(34,197,94,0.15)', color: 'var(--accent-emerald)', padding: '0.2rem 0.5rem', borderRadius: 4, fontWeight: 700 }}>
                ✓ Display Image Selected
              </span>
            )}
          </div>
          <ImageMatchPicker
            key={pickerKey}
            autoStartCamera={false}
            initialTag={resolvedImage}
            onResolved={setResolvedImage}
            onImageClick={(img) => setLightbox(img)}
          />
        </div>

        {/* ── 2. Additional Design Photos (Optional - Multiple Images) ── */}
        <div style={{ marginTop: '1rem', padding: '1rem', background: 'var(--bg-card-subtle, #f8fafc)', borderRadius: 8, border: '1px solid var(--border-card, #e2e8f0)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <label style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-secondary, #334155)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <span>📸</span> 2. Additional Design Photos <span style={{ color: '#64748b', fontWeight: 400, fontSize: '0.8rem' }}>(Optional — Upload Multiple Photos)</span>
            </label>
            <label style={{
              background: 'var(--bg-card, #fff)',
              border: '1px solid var(--border-card, #cbd5e1)',
              padding: '0.4rem 0.85rem',
              borderRadius: 6,
              cursor: 'pointer',
              fontSize: '0.82rem',
              fontWeight: 700,
              color: 'var(--text-heading, #0f172a)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
            }}>
              + Add Multiple Photos
              <input
                type="file"
                multiple
                accept="image/*"
                style={{ display: 'none' }}
                onChange={handleMultiplePhotosUpload}
                disabled={uploadingGallery}
              />
            </label>
          </div>

          {uploadingGallery && (
            <div style={{ fontSize: '0.82rem', color: '#2563eb', marginBottom: '0.5rem', fontWeight: 600 }}>
              ⏳ Uploading additional photos...
            </div>
          )}

          {galleryImages.length > 0 ? (
            <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
              {galleryImages.map((img, gIdx) => (
                <div key={gIdx} style={{ position: 'relative', width: 68, height: 68, borderRadius: 6, overflow: 'hidden', border: '1px solid var(--border-card, #cbd5e1)', background: 'var(--bg-card)' }}>
                  <img
                    src={img.previewUrl}
                    alt={`Additional photo ${gIdx + 1}`}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', cursor: 'pointer' }}
                    onClick={() => setLightbox({ url: img.previewUrl, title: `Additional Photo #${gIdx + 1}` })}
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveGalleryImage(gIdx)}
                    style={{
                      position: 'absolute',
                      top: 2,
                      right: 2,
                      background: 'rgba(239, 68, 68, 0.95)',
                      color: '#fff',
                      border: 'none',
                      borderRadius: '50%',
                      width: 18,
                      height: 18,
                      fontSize: '10px',
                      lineHeight: 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      fontWeight: 800
                    }}
                    title="Remove photo"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ margin: 0, fontSize: '0.8rem', color: '#94a3b8' }}>
              No additional photos added yet. Use the button above to upload extra views, close-ups or angles.
            </p>
          )}
        </div>

        {editingStagedKey ? (
          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
            <button type="button" onClick={addOrUpdateItem} style={{ background: '#0284c7', color: '#fff' }}>Update item</button>
            <button type="button" onClick={cancelStagedEdit} style={{ background: '#94a3b8', color: '#fff' }}>Cancel edit</button>
          </div>
        ) : (
          <button type="button" onClick={addOrUpdateItem} style={{ marginTop: '1rem', background: 'var(--accent-primary, #2563eb)', color: '#fff', padding: '0.6rem 1.25rem', borderRadius: 6, fontWeight: 700 }}>
            + Add item to Staging Queue
          </button>
        )}
      </div>

      {/* ── Staged Items Queue Table ── */}
      {items.length > 0 && (
        <div style={{ marginTop: '1rem' }}>
          <h4 style={{ marginBottom: '0.5rem', color: '#334155' }}>
            {editingUid ? `Inward Items for this Entry (${items.length})` : `Staged Inward Items (${items.length})`}
          </h4>
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: 45, textAlign: 'right' }}>S.No</th>
                <th style={{ width: 56 }}>Picture</th>
                <th>Product</th>
                <th>Design Name</th>
                <th className="num-cell">Size</th>
                <th className="num-cell">Pieces</th>
                <th className="num-cell">Purchase Total</th>
                <th className="num-cell">Purchase / pc</th>
                <th className="num-cell">Sales / pc</th>
                <th className="actions-th">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((i, idx) => (
                <tr key={i.key} style={editingStagedKey === i.key ? { background: '#f0f9ff' } : {}}>
                  <td className="num-cell">{idx + 1}</td>
                  <td>
                    {i.preview_url ? (
                      <div style={{ position: 'relative', display: 'inline-block' }}>
                        <img
                          src={i.preview_url}
                          alt="Staged thumbnail"
                          title="Click to view large preview"
                          onClick={() => setLightbox({ url: i.preview_url, title: i.design_note })}
                          style={{ width: 44, height: 44, objectFit: 'cover', borderRadius: 6, border: '1px solid #e2e8f0', cursor: 'pointer', display: 'block' }}
                          onError={(e) => { e.target.style.display = 'none'; }}
                        />
                        {i.gallery_images?.length > 0 && (
                          <span
                            title={`${i.gallery_images.length} additional photo(s)`}
                            style={{
                              position: 'absolute',
                              bottom: -4,
                              right: -4,
                              background: '#0284c7',
                              color: '#fff',
                              fontSize: '9px',
                              fontWeight: 800,
                              padding: '1px 4px',
                              borderRadius: 4,
                              boxShadow: '0 1px 2px rgba(0,0,0,0.2)'
                            }}
                          >
                            +{i.gallery_images.length}
                          </span>
                        )}
                      </div>
                    ) : (
                      <span style={{ color: '#cbd5e1', fontSize: '0.75rem' }}>No image</span>
                    )}
                  </td>
                  <td>
                    <strong>{i.product_name || '—'}</strong>
                    {i.product_code && <span style={{ marginLeft: '0.35rem', fontSize: '0.75rem', background: '#e2e8f0', padding: '0.1rem 0.35rem', borderRadius: 3 }}>{i.product_code}</span>}
                  </td>
                  <td>
                    <span style={{ fontWeight: 600 }}>{i.design_name || i.design_note || '—'}</span>
                    {i.design_code && <span style={{ marginLeft: '0.35rem', fontSize: '0.75rem', color: '#64748b' }}>({i.design_code})</span>}
                  </td>
                  <td className="num-cell">{i.size_label}</td>
                  <td className="num-cell">{Number(i.pieces).toLocaleString('en-IN')}</td>
                  <td className="num-cell">₹{inr(i.avg_total_rate)}</td>
                  <td className="num-cell">₹{inr(i.avg_rate_per_piece)}</td>
                  <td className="num-cell" style={{ color: '#16a34a', fontWeight: 600 }}>
                    {i.selling_price_per_piece ? `₹${inr(i.selling_price_per_piece)}` : '-'}
                  </td>
                  <td className="action-cell">
                    <button className="icon-btn edit-btn" title="Edit item" onClick={() => editStagedItem(i.key)}>
                      <IconEdit />
                    </button>
                    <button className="icon-btn delete-btn" title="Remove item" onClick={() => removeItem(i.key)}>
                      <IconTrash />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Multi-Payment Options & Credit Terms (Dealer Purchase) ── */}
      {!isOpening && items.length > 0 && (
        <div className="card" style={{ marginTop: '1.25rem', background: 'var(--bg-card)', border: '1.5px solid var(--border-card)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.85rem' }}>
            <h4 style={{ margin: 0, color: 'var(--text-heading, #0f172a)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span>💳</span> Multiple Payment Options & Settlement
            </h4>
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={setQuickFullCredit}
                style={{
                  background: purchasePayments.length === 0 ? 'var(--accent-purple, #7c3aed)' : 'var(--bg-card, #ffffff)',
                  color: purchasePayments.length === 0 ? '#ffffff' : 'var(--text-secondary, #475569)',
                  border: '1px solid var(--border-card, #cbd5e1)',
                  padding: '0.35rem 0.75rem',
                  borderRadius: 6,
                  fontWeight: 600,
                  fontSize: '0.8rem',
                  cursor: 'pointer'
                }}
              >
                📋 Full Credit (₹0 Paid)
              </button>
              <button
                type="button"
                onClick={setQuickFullCash}
                style={{
                  background: (purchasePayments.length === 1 && purchasePayments[0].payment_mode === 'cash' && stagedDueAmount === 0) ? 'var(--accent-emerald, #16a34a)' : 'var(--bg-card, #ffffff)',
                  color: (purchasePayments.length === 1 && purchasePayments[0].payment_mode === 'cash' && stagedDueAmount === 0) ? '#ffffff' : 'var(--text-secondary, #475569)',
                  border: '1px solid var(--border-card, #cbd5e1)',
                  padding: '0.35rem 0.75rem',
                  borderRadius: 6,
                  fontWeight: 600,
                  fontSize: '0.8rem',
                  cursor: 'pointer'
                }}
              >
                💵 Quick Full Cash
              </button>
              <button
                type="button"
                onClick={setQuickFullBank}
                style={{
                  background: (purchasePayments.length === 1 && purchasePayments[0].payment_mode === 'bank' && stagedDueAmount === 0) ? 'var(--accent-sky, #2563eb)' : 'var(--bg-card, #ffffff)',
                  color: (purchasePayments.length === 1 && purchasePayments[0].payment_mode === 'bank' && stagedDueAmount === 0) ? '#ffffff' : 'var(--text-secondary, #475569)',
                  border: '1px solid var(--border-card, #cbd5e1)',
                  padding: '0.35rem 0.75rem',
                  borderRadius: 6,
                  fontWeight: 600,
                  fontSize: '0.8rem',
                  cursor: 'pointer'
                }}
              >
                🏦 Quick Full Bank
              </button>
            </div>
          </div>

          {/* Amount and Breakdown Summary */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', background: 'var(--bg-card, #ffffff)', padding: '1rem', borderRadius: 8, border: '1px solid var(--border-card, #e2e8f0)', marginBottom: '1rem' }}>
            <div>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted, #64748b)', fontWeight: 700, textTransform: 'uppercase' }}>Total Purchase Cost</span>
              <div style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-heading, #0f172a)' }}>₹{inr(stagedTotalAmount)}</div>
            </div>
            <div>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted, #64748b)', fontWeight: 700, textTransform: 'uppercase' }}>Total Paid Now</span>
              <div style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--accent-emerald, #16a34a)' }}>₹{inr(stagedPaidAmount)}</div>
            </div>
            <div>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted, #64748b)', fontWeight: 700, textTransform: 'uppercase' }}>Remaining Credit Due</span>
              <div style={{ fontSize: '1.2rem', fontWeight: 800, color: stagedDueAmount > 0 ? '#dc2626' : 'var(--text-muted, #64748b)' }}>₹{inr(stagedDueAmount)}</div>
            </div>
          </div>

          {/* Add Payment Split Form */}
          <div style={{ background: 'var(--bg-card, #ffffff)', padding: '0.85rem', borderRadius: 8, border: '1px solid var(--border-card, #cbd5e1)', marginBottom: '1rem' }}>
            <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-heading, #1e293b)', marginBottom: '0.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>+ Add Payment Split</span>
              {stagedDueAmount > 0 && (
                <button
                  type="button"
                  onClick={() => setInputPayAmount(String(stagedDueAmount))}
                  style={{ background: '#e0f2fe', color: '#0369a1', border: '1px solid #bae6fd', padding: '0.2rem 0.5rem', borderRadius: 4, fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}
                >
                  Fill Remaining Due (₹{inr(stagedDueAmount)})
                </button>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.75rem', alignItems: 'flex-end' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: '0.2rem' }}>
                  Payment Mode
                </label>
                <select
                  value={inputPayMode}
                  onChange={(e) => setInputPayMode(e.target.value)}
                  style={{ width: '100%', padding: '0.45rem 0.6rem', border: '1.5px solid #cbd5e1', borderRadius: 6, fontSize: '0.85rem' }}
                >
                  <option value="cash">💵 Cash Counter (1010)</option>
                  <option value="bank">🏦 Bank Transfer / NEFT / RTGS</option>
                  <option value="upi">📱 UPI / GPay / QR</option>
                  <option value="cheque">📝 Cheque</option>
                </select>
              </div>

              {inputPayMode !== 'cash' && (
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: '0.2rem' }}>
                    Bank Account
                  </label>
                  <select
                    value={inputPayBankUid}
                    onChange={(e) => setInputPayBankUid(e.target.value)}
                    style={{ width: '100%', padding: '0.45rem 0.6rem', border: '1.5px solid #cbd5e1', borderRadius: 6, fontSize: '0.85rem' }}
                  >
                    {banks.map((b) => (
                      <option key={b.uid} value={b.uid}>
                        {b.bank_name} ({b.account_number ? `A/C: ${b.account_number.slice(-4)}` : b.bank_code})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <FloatingField
                  label="Amount (₹)"
                  type="number"
                  step="0.01"
                  min="0"
                  max={stagedDueAmount > 0 ? stagedDueAmount : undefined}
                  value={inputPayAmount}
                  onChange={(e) => setInputPayAmount(e.target.value)}
                  placeholder="e.g. 5000"
                />
              </div>

              {inputPayMode !== 'cash' && (
                <div>
                  <FloatingField
                    label="Ref / UTR / Cheque #"
                    type="text"
                    value={inputPayRef}
                    onChange={(e) => setInputPayRef(e.target.value)}
                    placeholder="e.g. UTR998811"
                  />
                </div>
              )}

              <div>
                <FloatingField
                  label="Payment Date"
                  type="date"
                  value={inputPayDate}
                  onChange={(e) => setInputPayDate(e.target.value)}
                />
              </div>

              <div>
                <button
                  type="button"
                  onClick={handleAddPayment}
                  style={{ width: '100%', background: 'var(--accent-primary, #2563eb)', color: '#ffffff', padding: '0.5rem 0.9rem', borderRadius: 6, fontWeight: 700, fontSize: '0.84rem', cursor: 'pointer' }}
                >
                  + Add Payment
                </button>
              </div>
            </div>
          </div>

          {/* Active Payment Lines Table */}
          {purchasePayments.length > 0 ? (
            <div style={{ marginBottom: '1rem' }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#475569', marginBottom: '0.35rem' }}>
                Payment Lines Added ({purchasePayments.length})
              </div>
              <table className="data-table">
                <thead>
                  <tr>
                    <th style={{ width: 45, textAlign: 'right' }}>S.No</th>
                    <th>Mode</th>
                    <th>Bank / Destination</th>
                    <th>Ref #</th>
                    <th>Date</th>
                    <th className="num-cell">Amount (₹)</th>
                    <th style={{ width: 60, textAlign: 'center' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {purchasePayments.map((p, idx) => (
                    <tr key={p.key}>
                      <td className="num-cell">{idx + 1}</td>
                      <td>
                        <span style={{
                          display: 'inline-block',
                          padding: '0.15rem 0.45rem',
                          borderRadius: 4,
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          background: p.payment_mode === 'cash' ? 'rgba(34, 197, 94, 0.2)' : 'rgba(56, 189, 248, 0.2)',
                          color: p.payment_mode === 'cash' ? '#4ade80' : '#38bdf8'
                        }}>
                          {p.payment_mode.toUpperCase()}
                        </span>
                      </td>
                      <td>{p.bank_name || (p.payment_mode === 'cash' ? 'Cash Counter (1010)' : 'Direct')}</td>
                      <td>{p.ref_number || '-'}</td>
                      <td>{p.transaction_date || '-'}</td>
                      <td className="num-cell" style={{ fontWeight: 700, color: 'var(--accent-emerald, #16a34a)' }}>₹{inr(p.amount)}</td>
                      <td style={{ textAlign: 'center' }}>
                        <button
                          type="button"
                          className="icon-btn delete-btn"
                          title="Remove payment line"
                          onClick={() => handleRemovePayment(p.key)}
                        >
                          <IconTrash />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted, #64748b)', fontStyle: 'italic', marginBottom: '1rem', background: 'var(--bg-card-subtle, #f8fafc)', padding: '0.6rem 0.85rem', borderRadius: 6, border: '1px dashed var(--border-card, #cbd5e1)' }}>
              No upfront payments added yet. The full purchase cost (₹{inr(stagedTotalAmount)}) will be recorded as Accounts Payable (Credit Due).
            </div>
          )}

          {/* Due Date & Narration (if Due Amount > 0) */}
          {stagedDueAmount > 0 && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem', borderTop: '1px solid #e2e8f0', paddingTop: '0.85rem' }}>
              <FloatingField
                label="Promised Due Date (Optional)"
                type="date"
                value={purchaseDueDate}
                onChange={(e) => setPurchaseDueDate(e.target.value)}
              />
              <FloatingField
                label="Credit Terms / Narration"
                type="text"
                value={purchaseDueNarration}
                onChange={(e) => setPurchaseDueNarration(e.target.value)}
                placeholder="e.g. 30 days supplier credit agreement"
              />
            </div>
          )}
        </div>
      )}

      {error && <div className="field-error">{error}</div>}
      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem', marginBottom: '1.5rem' }}>
        <button type="button" onClick={saveAll} disabled={saving || items.length === 0}>
          {saving ? 'Saving…' : editingUid ? 'Save / Update Stock Inward' : 'Save all items'}
        </button>
        {editingUid && (
          <button type="button" onClick={cancelEdit} style={{ background: '#94a3b8' }}>
            Cancel editing
          </button>
        )}
      </div>

      {/* ── History section ── */}
      <h2>Stock Inward History</h2>

      <div className={`table-toolbar ${loading ? 'is-loading' : ''}`}>
        <div className="search-box-wrap">
          <svg className="search-icon-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"
            fill="none" stroke="#94a3b8" strokeWidth="2" width="16" height="16">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input
            className="search-input"
            placeholder="Search design # / dealer name…"
            value={search}
            disabled={loading}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <label className="records-per-page">
          Show&nbsp;
          <select value={pageSize} disabled={loading} onChange={handlePageSizeChange}>
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={50}>50</option>
          </select>
          &nbsp;records
        </label>
        <ColumnVisibility
          columns={STOCK_INWARD_COLS}
          visibleColumns={visibleColumns}
          onToggle={toggleColumn}
          onReset={resetColumns}
        />
      </div>

      <TableContainer loading={loading} text="Loading stock inward records…" subtext="Fetching inventory inward history">
        <table className="data-table">
          <thead>
            <tr>
              {isVisible('sno') && <th style={{ width: 50, textAlign: 'right' }}>S.No</th>}
              {isVisible('picture') && <th style={{ width: 56 }}>Picture</th>}
              {isVisible('product_name') && <SortableHeader label="Product" sortKey="product_name" currentSort={sortBy} currentDir={sortDir} onSort={handleSort} disabled={loading} />}
              {isVisible('design_name') && <SortableHeader label="Design Name" sortKey="design_name" currentSort={sortBy} currentDir={sortDir} onSort={handleSort} disabled={loading} />}
              {isVisible('design_no') && <SortableHeader label="Design #" sortKey="design_number" currentSort={sortBy} currentDir={sortDir} onSort={handleSort} disabled={loading} />}
              {isVisible('size') && <th className="num-cell" style={{ textAlign: 'right' }}>Size</th>}
              {isVisible('dealer') && <SortableHeader label="Dealer/Opening" sortKey="dealer_name" currentSort={sortBy} currentDir={sortDir} onSort={handleSort} disabled={loading} />}
              {isVisible('pieces') && <SortableHeader label="Pieces" sortKey="pieces" currentSort={sortBy} currentDir={sortDir} onSort={handleSort} className="num-cell" align="right" disabled={loading} />}
              {isVisible('avg_purchase') && <SortableHeader label="Avg Purchase" sortKey="avg_total_rate" currentSort={sortBy} currentDir={sortDir} onSort={handleSort} className="num-cell" align="right" disabled={loading} />}
              {isVisible('purchase_per_pc') && <SortableHeader label="Purchase/pc" sortKey="avg_rate_per_piece" currentSort={sortBy} currentDir={sortDir} onSort={handleSort} className="num-cell" align="right" disabled={loading} />}
              {isVisible('sales_per_pc') && <SortableHeader label="Sales/pc" sortKey="selling_price_per_piece" currentSort={sortBy} currentDir={sortDir} onSort={handleSort} className="num-cell" align="right" disabled={loading} />}
              {isVisible('entry_date') && <SortableHeader label="Entry Date" sortKey="entry_datetime" currentSort={sortBy} currentDir={sortDir} onSort={handleSort} disabled={loading} />}
              {isVisible('actions') && <th className="actions-th">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, idx) => (
              <tr key={r.uid} style={editingUid === r.uid ? { background: '#f0f9ff' } : {}}>
                {isVisible('sno') && <td className="num-cell">{(page - 1) * pageSize + idx + 1}</td>}
                {isVisible('picture') && (
                  <td>
                    {r.image_filename ? (
                      <img
                        src={`/images/${r.image_filename}`}
                        alt={`Design ${r.design_number}`}
                        title="Click to view large preview"
                        onClick={() => setLightbox({ url: `/images/${r.image_filename}`, title: `${r.design_number}` })}
                        style={{ width: 44, height: 44, objectFit: 'cover', borderRadius: 6, border: '1px solid #e2e8f0', cursor: 'pointer', display: 'block' }}
                        onError={(e) => { e.target.style.display = 'none'; }}
                      />
                    ) : (
                      <span style={{ color: '#cbd5e1', fontSize: '0.75rem' }}>No image</span>
                    )}
                  </td>
                )}
                {isVisible('product_name') && (
                  <td>
                    {r.product_name ? (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontWeight: 600 }}>
                        <span>🏷️</span> {r.product_name}
                        {r.product_code && <span style={{ fontSize: '0.72rem', background: 'var(--bg-tag, #f1f5f9)', padding: '0.1rem 0.35rem', borderRadius: 3, fontWeight: 500, color: 'var(--text-secondary, #475569)' }}>{r.product_code}</span>}
                      </span>
                    ) : (
                      <span style={{ color: 'var(--text-muted, #94a3b8)' }}>—</span>
                    )}
                  </td>
                )}
                {isVisible('design_name') && (
                  <td>
                    {r.design_name ? (
                      <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                        {r.design_name}
                        {r.design_code && <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary, #64748b)', marginLeft: '0.35rem' }}>({r.design_code})</span>}
                      </span>
                    ) : (
                      <span style={{ color: 'var(--text-muted, #94a3b8)' }}>—</span>
                    )}
                  </td>
                )}
                {isVisible('design_no') && <td><strong>#{r.design_number}</strong></td>}
                {isVisible('size') && <td className="num-cell">{r.height_ft} x {r.width_ft} x {r.thickness_mm}mm</td>}
                {isVisible('dealer') && <td>{r.is_opening ? 'Opening' : (r.dealer_name || r.dealer_uid)}</td>}
                {isVisible('pieces') && <td className="num-cell">{Number(r.pieces).toLocaleString('en-IN')}</td>}
                {isVisible('avg_purchase') && <td className="num-cell">₹{inr(r.avg_total_rate)}</td>}
                {isVisible('purchase_per_pc') && <td className="num-cell">₹{inr(r.avg_rate_per_piece)}</td>}
                {isVisible('sales_per_pc') && (
                  <td className="num-cell" style={{ color: '#16a34a', fontWeight: 600 }}>
                    {r.selling_price_per_piece ? `₹${inr(r.selling_price_per_piece)}` : '-'}
                  </td>
                )}
                {isVisible('entry_date') && <td>{new Date(r.entry_datetime).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}</td>}
                {isVisible('actions') && (
                  <td className="action-cell">
                    {checkActionAllowed('edit', r.entry_datetime) && (
                      <button className="icon-btn edit-btn" title="Edit" disabled={loading} onClick={() => startEdit(r)}>
                        <IconEdit />
                      </button>
                    )}
                    {checkActionAllowed('delete', r.entry_datetime) && (
                      <button className="icon-btn delete-btn" title="Delete" disabled={loading} onClick={() => setDeleteUid(r.uid)}>
                        <IconTrash />
                      </button>
                    )}
                    {!checkActionAllowed('edit', r.entry_datetime) && !checkActionAllowed('delete', r.entry_datetime) && (
                      <span style={{ color: '#94a3b8', fontSize: '0.8rem' }}>—</span>
                    )}
                  </td>
                )}
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td colSpan={11} style={{ textAlign: 'center', color: '#94a3b8', padding: '2rem' }}>{loading ? 'Loading stock inward entries…' : 'No stock inward entries found.'}</td></tr>
            )}
          </tbody>
        </table>
      </TableContainer>

      {/* ── Pagination Bar ── */}
      {total > 0 && (
        <div className={`pagination-bar ${loading ? 'is-loading' : ''}`}>
          <span className="pagination-info">Showing {startRecord}–{endRecord} of {total} records</span>
          <div className="pagination-controls">
            <button className="page-btn" disabled={loading || page <= 1} onClick={() => !loading && load(1)} title="First">«</button>
            <button className="page-btn" disabled={loading || page <= 1} onClick={() => !loading && load(page - 1)} title="Prev">‹</button>
            {pageNumbers.map((item, idx) =>
              item === '...'
                ? <span key={`ellipsis-${idx}`} className="page-ellipsis">…</span>
                : <button key={item} className={`page-btn${item === page ? ' active' : ''}`} disabled={loading} onClick={() => !loading && load(item)}>{item}</button>
            )}
            <button className="page-btn" disabled={loading || page >= totalPages} onClick={() => !loading && load(page + 1)} title="Next">›</button>
            <button className="page-btn" disabled={loading || page >= totalPages} onClick={() => !loading && load(totalPages)} title="Last">»</button>
          </div>
        </div>
      )}

      {/* ── Delete Modal ── */}
      {deleteUid && (
        <DeleteModal
          onConfirm={confirmDelete}
          onCancel={() => setDeleteUid(null)}
        />
      )}

      {/* ── Image Lightbox Preview Popup Modal ── */}
      {lightbox && (
        <LightboxModal
          image={lightbox}
          onClose={() => setLightbox(null)}
        />
      )}
    </div>
  );
}
