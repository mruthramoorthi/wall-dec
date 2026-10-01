import { useState, useEffect, useCallback, useRef } from 'react';
import FloatingField from '../../components/FloatingField.jsx';
import {
  getWhatsappStatus,
  triggerWhatsappOnline,
  reconnectWhatsapp,
  resetWhatsapp,
  getWhatsappLogs,
  getWhatsappContacts,
  syncWhatsappContacts,
  importWhatsappContacts,
  sendWhatsappMessage,
  retryWhatsappLog,
  deleteWhatsappLog,
  clearWhatsappLogs,
  parseWhatsappContactsFile,
  sendBulkWhatsapp,
  getWhatsappTemplateUrl
} from '../../api/whatsapp.js';

export default function WhatsAppControl() {
  const [loading, setLoading] = useState(true);
  const [statusData, setStatusData] = useState({
    connected: false,
    status: 'disconnected',
    source_number: null,
    qr_data_url: null,
    last_error: null,
    stats: { total: 0, sent: 0, failed: 0, today: 0 }
  });

  // Action states
  const [triggeringOnline, setTriggeringOnline] = useState(false);
  const [reconnecting, setReconnecting] = useState(false);
  const [actionAlert, setActionAlert] = useState(null);

  // Quick Send Form
  const [sendPhone, setSendPhone] = useState('');
  const [sendText, setSendText] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  const [sendAlert, setSendAlert] = useState(null);

  // Source Phone Contacts State
  const [contacts, setContacts] = useState([]);
  const [totalContacts, setTotalContacts] = useState(0);
  const [contactsPage, setContactsPage] = useState(1);
  const [contactsTotalPages, setContactsTotalPages] = useState(1);
  const [contactsLimit] = useState(30);
  const [contactsSearch, setContactsSearch] = useState('');
  const [contactsFilter, setContactsFilter] = useState('all'); // 'all' | 'named' | 'customers' | 'saved'
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [syncingContacts, setSyncingContacts] = useState(false);
  const [contactsStats, setContactsStats] = useState({ total: 0, with_name: 0, saved_contacts: 0, customers: 0 });
  const [contactPickerOpen, setContactPickerOpen] = useState(false);
  const [copiedNumber, setCopiedNumber] = useState(null);
  const [importingContacts, setImportingContacts] = useState(false);
  const [contactImportAlert, setContactImportAlert] = useState(null);
  const contactsFileInputRef = useRef(null);
  const modalContactsFileInputRef = useRef(null);

  // Logs State
  const [logs, setLogs] = useState([]);
  const [totalLogs, setTotalLogs] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [limit] = useState(15);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [retryingId, setRetryingId] = useState(null);
  const [logAlert, setLogAlert] = useState(null);

  // Bulk Messaging State
  const [bulkFile, setBulkFile] = useState(null);
  const [bulkParsing, setBulkParsing] = useState(false);
  const [bulkParseResult, setBulkParseResult] = useState(null);
  const [bulkParseError, setBulkParseError] = useState(null);
  const [bulkTemplate, setBulkTemplate] = useState(
    'Dear {name},\nGreetings from {company}!\nWe have recorded your address as: {address}.\nPlease let us know if you need any assistance.\nThank you!'
  );
  const [bulkDelay, setBulkDelay] = useState(1200); // ms
  const [bulkSending, setBulkSending] = useState(false);
  const [bulkResultAlert, setBulkResultAlert] = useState(null);
  const [showInvalidDetails, setShowInvalidDetails] = useState(false);
  const [showValidContactsList, setShowValidContactsList] = useState(false);
  const bulkFileInputRef = useRef(null);
  const bulkTextareaRef = useRef(null);

  // Auto-dismiss log alert after 6 seconds
  useEffect(() => {
    if (logAlert) {
      const timer = setTimeout(() => setLogAlert(null), 6000);
      return () => clearTimeout(timer);
    }
  }, [logAlert]);

  // Fetch status
  const fetchStatus = useCallback(async () => {
    try {
      const res = await getWhatsappStatus();
      if (res) {
        setStatusData(res);
      }
    } catch (err) {
      console.warn('Failed to fetch WhatsApp status:', err);
    }
  }, []);

  // Fetch logs
  const fetchLogs = useCallback(async (targetPage = 1) => {
    setLoadingLogs(true);
    try {
      const res = await getWhatsappLogs({
        page: targetPage,
        limit,
        search,
        status: statusFilter
      });
      if (res) {
        setLogs(res.logs || []);
        setTotalLogs(res.total || 0);
        setPage(res.page || 1);
        setTotalPages(res.totalPages || 1);
        if (res.stats) {
          setStatusData(prev => ({ ...prev, stats: res.stats }));
        }
      }
    } catch (err) {
      console.warn('Failed to fetch WhatsApp logs:', err);
    } finally {
      setLoadingLogs(false);
    }
  }, [limit, search, statusFilter]);

  // Fetch contacts
  const fetchContacts = useCallback(async (targetPage = 1, currentSearch = contactsSearch, currentFilter = contactsFilter) => {
    setLoadingContacts(true);
    try {
      const res = await getWhatsappContacts({
        page: targetPage,
        limit: contactsLimit,
        search: currentSearch,
        filter: currentFilter
      });
      if (res && res.success) {
        setContacts(res.contacts || []);
        setTotalContacts(res.total || 0);
        setContactsPage(res.page || 1);
        setContactsTotalPages(res.totalPages || 1);
        if (res.stats) {
          setContactsStats(res.stats);
        }
      }
    } catch (err) {
      console.warn('Failed to fetch WhatsApp contacts:', err);
    } finally {
      setLoadingContacts(false);
    }
  }, [contactsLimit, contactsSearch, contactsFilter]);

  // Sync / Rescan contacts from phone session
  const handleSyncContacts = async () => {
    setSyncingContacts(true);
    setActionAlert(null);
    try {
      const res = await syncWhatsappContacts();
      if (res && res.success) {
        setContacts(res.contacts || []);
        setTotalContacts(res.total || 0);
        setContactsPage(res.page || 1);
        setContactsTotalPages(res.totalPages || 1);
        if (res.stats) {
          setContactsStats(res.stats);
        }
        setActionAlert({
          type: 'success',
          text: `✓ Successfully synced ${res.total || 0} contacts from linked phone! (${res.stats?.with_name || 0} with registered names)`
        });
      }
    } catch (err) {
      setActionAlert({
        type: 'error',
        text: err.message || 'Failed to sync contacts from phone.'
      });
    } finally {
      setSyncingContacts(false);
    }
  };

  const handleImportContactsFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportingContacts(true);
    setContactImportAlert(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await importWhatsappContacts(formData);
      if (res && res.success) {
        setContactImportAlert({
          type: 'success',
          text: res.message || `✓ Imported ${res.importedCount} contact(s) successfully!`
        });
        await fetchContacts(1, contactsSearch, contactsFilter);
      } else {
        setContactImportAlert({
          type: 'error',
          text: res?.error || 'Failed to import contacts.'
        });
      }
    } catch (err) {
      setContactImportAlert({
        type: 'error',
        text: err.message || 'Error uploading contacts file.'
      });
    } finally {
      setImportingContacts(false);
      if (e.target) e.target.value = '';
    }
  };

  const handleSelectContactForQuickSend = (phone, name = '') => {
    setSendPhone(phone);
    if (name) {
      setSendAlert({
        type: 'success',
        text: `Selected recipient: ${name} (${phone})`
      });
    }
    const sendCard = document.getElementById('quick-send-card');
    if (sendCard) {
      sendCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const msgInput = document.getElementById('quick-send-text-input');
      if (msgInput) setTimeout(() => msgInput.focus(), 300);
    }
    setContactPickerOpen(false);
  };

  const handleCopyNumber = (num) => {
    if (!num) return;
    navigator.clipboard.writeText(num).then(() => {
      setCopiedNumber(num);
      setTimeout(() => setCopiedNumber(null), 2000);
    });
  };

  // Initial load & periodic refresh
  useEffect(() => {
    (async () => {
      setLoading(true);
      await Promise.all([fetchStatus(), fetchLogs(1), fetchContacts(1)]);
      setLoading(false);
    })();

    // Live status polling every 5s
    const statusInterval = setInterval(fetchStatus, 5000);
    return () => clearInterval(statusInterval);
  }, [fetchStatus, fetchLogs, fetchContacts]);

  // Search or Filter change for message logs
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchLogs(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search, statusFilter, fetchLogs]);

  // Search or Filter change for contacts
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchContacts(1, contactsSearch, contactsFilter);
    }, 300);
    return () => clearTimeout(timer);
  }, [contactsSearch, contactsFilter, fetchContacts]);

  // Trigger Online Action
  const handleTriggerOnline = async () => {
    setTriggeringOnline(true);
    setActionAlert(null);
    try {
      const res = await triggerWhatsappOnline();
      await fetchStatus();
      setActionAlert({
        type: 'success',
        text: res.message || 'Triggered online status! WhatsApp socket confirmed active.'
      });
    } catch (err) {
      setActionAlert({
        type: 'error',
        text: err.message || 'Failed to trigger online status.'
      });
    } finally {
      setTriggeringOnline(false);
    }
  };

  // Reconnect Action
  const handleReconnect = async () => {
    setReconnecting(true);
    setActionAlert(null);
    try {
      await reconnectWhatsapp();
      await fetchStatus();
      setActionAlert({
        type: 'success',
        text: 'Reconnection initiated. Checking status...'
      });
    } catch (err) {
      setActionAlert({
        type: 'error',
        text: err.message || 'Failed to reconnect.'
      });
    } finally {
      setReconnecting(false);
    }
  };

  // Reset Action
  const handleReset = async () => {
    if (!window.confirm('Reset WhatsApp session? You will need to scan a new QR code to link your phone.')) return;
    setReconnecting(true);
    setActionAlert(null);
    try {
      await resetWhatsapp();
      await fetchStatus();
      setActionAlert({
        type: 'success',
        text: 'WhatsApp session reset. Generating fresh QR code...'
      });
    } catch (err) {
      setActionAlert({
        type: 'error',
        text: err.message || 'Failed to reset session.'
      });
    } finally {
      setReconnecting(false);
    }
  };

  // Quick Send
  const handleQuickSend = async (e) => {
    e.preventDefault();
    if (!sendPhone.trim()) {
      return setSendAlert({ type: 'error', text: 'Please enter a recipient phone number.' });
    }
    if (!sendText.trim()) {
      return setSendAlert({ type: 'error', text: 'Please enter message text.' });
    }

    setSendingMsg(true);
    setSendAlert(null);
    try {
      const res = await sendWhatsappMessage({
        to: sendPhone.trim(),
        text: sendText.trim(),
        message_type: 'custom_text'
      });

      if (res.success) {
        setSendAlert({
          type: 'success',
          text: `Message sent successfully to ${sendPhone}! (ID: ${res.messageId})`
        });
        setSendText('');
        fetchLogs(1);
        fetchStatus();
      } else {
        setSendAlert({
          type: 'error',
          text: res.error || 'Failed to send message.'
        });
        fetchLogs(1);
        fetchStatus();
      }
    } catch (err) {
      setSendAlert({
        type: 'error',
        text: err.message || 'Error communicating with WhatsApp service.'
      });
      fetchLogs(1);
      fetchStatus();
    } finally {
      setSendingMsg(false);
    }
  };

  // Retry failed message
  const handleRetry = async (logId) => {
    setRetryingId(logId);
    setLogAlert(null);
    try {
      const res = await retryWhatsappLog(logId);
      if (res.success) {
        setLogAlert({
          type: 'success',
          text: res.message || `✓ Message re-sent successfully! Log updated to Sent (ID: ${res.messageId}).`
        });
      } else {
        setLogAlert({
          type: 'error',
          text: `✕ Retry failed: ${res.error}`
        });
      }
      await fetchLogs(page);
      await fetchStatus();
    } catch (err) {
      setLogAlert({
        type: 'error',
        text: `✕ Retry error: ${err.message}`
      });
    } finally {
      setRetryingId(null);
    }
  };

  const handleDeleteLog = async (logId) => {
    if (!window.confirm('Delete this message log entry?')) return;
    try {
      await deleteWhatsappLog(logId);
      setLogAlert({ type: 'success', text: '✓ Log entry deleted successfully.' });
      await fetchLogs(page);
      await fetchStatus();
    } catch (err) {
      setLogAlert({ type: 'error', text: `✕ Delete error: ${err.message}` });
    }
  };

  const handleClearAllLogs = async () => {
    if (!window.confirm('Are you sure you want to clear all WhatsApp message logs?')) return;
    try {
      await clearWhatsappLogs();
      setLogAlert({ type: 'success', text: '✓ All WhatsApp message logs have been cleared.' });
      await fetchLogs(1);
      await fetchStatus();
    } catch (err) {
      setLogAlert({ type: 'error', text: `✕ Clear error: ${err.message}` });
    }
  };

  // Bulk Messaging Handlers
  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setBulkFile(file);
    setBulkParsing(true);
    setBulkParseError(null);
    setBulkParseResult(null);
    setBulkResultAlert(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await parseWhatsappContactsFile(formData);
      if (res && res.success) {
        setBulkParseResult(res);
      } else {
        setBulkParseError(res?.error || 'Failed to parse file. Ensure format is customer name, mobile number *, address.');
      }
    } catch (err) {
      setBulkParseError(err.message || 'Error uploading and processing contact sheet.');
    } finally {
      setBulkParsing(false);
    }
  };

  const handleRemoveFile = () => {
    setBulkFile(null);
    setBulkParseResult(null);
    setBulkParseError(null);
    setBulkResultAlert(null);
    setShowInvalidDetails(false);
    setShowValidContactsList(false);
    if (bulkFileInputRef.current) {
      bulkFileInputRef.current.value = '';
    }
  };

  const handleInsertTag = (tag) => {
    const textarea = bulkTextareaRef.current;
    if (!textarea) {
      setBulkTemplate((prev) => prev + tag);
      return;
    }
    const start = textarea.selectionStart ?? textarea.value.length;
    const end = textarea.selectionEnd ?? textarea.value.length;
    const text = bulkTemplate;
    const nextText = text.substring(0, start) + tag + text.substring(end);
    setBulkTemplate(nextText);
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + tag.length, start + tag.length);
    }, 50);
  };

  const handleStartBulkSend = async () => {
    if (!bulkParseResult || !bulkParseResult.validRows || bulkParseResult.validRows.length === 0) {
      alert('Please upload a file with valid contacts first.');
      return;
    }
    if (!bulkTemplate.trim()) {
      alert('Please enter a message template.');
      return;
    }
    if (!isConnected) {
      alert('WhatsApp is currently disconnected. Please connect or scan the QR code first before sending.');
      return;
    }

    const count = bulkParseResult.validRows.length;
    if (!window.confirm(`Are you ready to send bulk WhatsApp messages to ${count} recipient(s)?`)) {
      return;
    }

    setBulkSending(true);
    setBulkResultAlert(null);

    try {
      const res = await sendBulkWhatsapp({
        contacts: bulkParseResult.validRows,
        messageTemplate: bulkTemplate,
        delayMs: bulkDelay
      });

      if (res && res.success) {
        setBulkResultAlert({
          type: res.failed === 0 ? 'success' : 'warning',
          text: `Bulk dispatch finished! Sent: ${res.sent} | Failed: ${res.failed} (Total: ${res.total})`
        });
        await fetchLogs(1);
        await fetchStatus();
      } else {
        setBulkResultAlert({
          type: 'error',
          text: res?.error || 'Bulk send failed.'
        });
      }
    } catch (err) {
      setBulkResultAlert({
        type: 'error',
        text: err.message || 'Error occurred during bulk dispatch.'
      });
    } finally {
      setBulkSending(false);
    }
  };

  const getPreviewText = () => {
    const previewContact = bulkParseResult?.validRows?.[0] || {
      customerName: 'Ramesh Kumar',
      displayPhone: '9876543210',
      address: '12 Anna Nagar, Coimbatore'
    };
    return bulkTemplate
      .replace(/\{name\}|\{customer_name\}|\{customer name\}/gi, previewContact.customerName)
      .replace(/\{mobile\}|\{phone\}|\{mobile number\}/gi, previewContact.displayPhone || previewContact.mobileNumber || '9876543210')
      .replace(/\{address\}/gi, previewContact.address)
      .replace(/\{company\}|\{company_name\}/gi, 'Inventory ERP');
  };

  const isConnected = statusData.connected;
  const statusStr = statusData.status;
  const stats = statusData.stats || { total: 0, sent: 0, failed: 0, today: 0 };

  return (
    <div className="page" style={{ maxWidth: 1200, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
        <div>
          <h1 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <span>💬</span> WhatsApp Control Panel & Logs
          </h1>
          <p style={{ margin: '0.25rem 0 0 0', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
            Live connection monitoring, offline-to-online trigger, and delivery history logs.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => { fetchStatus(); fetchLogs(page); }}
            style={{
              background: 'var(--bg-card-subtle)',
              color: 'var(--text-heading)',
              border: '1px solid #cbd5e1',
              padding: '0.45rem 0.85rem',
              borderRadius: 6,
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            🔄 Refresh Data
          </button>

          <button
            type="button"
            onClick={handleClearAllLogs}
            style={{
              background: '#fff1f2',
              color: '#be123c',
              border: '1px solid #fecdd3',
              padding: '0.45rem 0.85rem',
              borderRadius: 6,
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            🗑️ Clear Logs
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
        <div className="card" style={{ padding: '1rem 1.25rem', borderLeft: '4px solid #3b82f6', background: 'var(--card-bg, #ffffff)' }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Total Messages Sent
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-heading)', marginTop: '0.35rem' }}>
            {stats.total.toLocaleString()}
          </div>
        </div>

        <div className="card" style={{ padding: '1rem 1.25rem', borderLeft: '4px solid #16a34a', background: 'var(--card-bg, #ffffff)' }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#16a34a', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Delivered / Sent
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#15803d', marginTop: '0.35rem' }}>
            {stats.sent.toLocaleString()}
          </div>
        </div>

        <div className="card" style={{ padding: '1rem 1.25rem', borderLeft: '4px solid #ef4444', background: 'var(--card-bg, #ffffff)' }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#dc2626', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Failed Deliveries
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#ef4444', marginTop: '0.35rem' }}>
            {stats.failed.toLocaleString()}
          </div>
        </div>

        <div className="card" style={{ padding: '1rem 1.25rem', borderLeft: '4px solid #8b5cf6', background: 'var(--card-bg, #ffffff)' }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#7c3aed', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Messages Today
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#6d28d9', marginTop: '0.35rem' }}>
            {stats.today.toLocaleString()}
          </div>
        </div>

        <div className="card" style={{ padding: '1rem 1.25rem', borderLeft: '4px solid #06b6d4', background: 'var(--card-bg, #ffffff)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0891b2', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Phone Contacts
            </div>
            <button
              type="button"
              onClick={handleSyncContacts}
              disabled={syncingContacts}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#0891b2',
                cursor: syncingContacts ? 'not-allowed' : 'pointer',
                fontSize: '0.85rem',
                padding: 0
              }}
              title="Rescan Contacts from Phone Session"
            >
              {syncingContacts ? '⏳' : '🔄'}
            </button>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem', marginTop: '0.35rem' }}>
            <span style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0e7490' }}>
              {totalContacts.toLocaleString()}
            </span>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              ({contactsStats.with_name} named)
            </span>
          </div>
        </div>
      </div>

      {/* WhatsApp Connection Health & Online Trigger Card */}
      <div className="card" style={{ marginBottom: '1.25rem', border: isConnected ? '1.5px solid #86efac' : '1px solid #cbd5e1' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.85rem' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span>📡</span> Device Connection & Live Status
            </h3>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              Real-time multi-device bridge monitor & online status trigger
            </span>
          </div>

          {/* Status Badge with pulse indicator */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {isConnected ? (
              <span style={{
                background: '#dcfce7',
                color: '#15803d',
                border: '1.5px solid #86efac',
                padding: '0.35rem 0.85rem',
                borderRadius: 20,
                fontWeight: 700,
                fontSize: '0.85rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                boxShadow: '0 2px 6px rgba(34, 197, 94, 0.2)'
              }}>
                <span style={{
                  width: 10,
                  height: 10,
                  borderRadius: '50%',
                  background: '#22c55e',
                  boxShadow: '0 0 0 3px rgba(34, 197, 94, 0.3)'
                }} />
                ONLINE / CONNECTED (+{statusData.source_number || 'Linked'})
              </span>
            ) : statusStr === 'qr_ready' ? (
              <span style={{
                background: '#fef3c7',
                color: '#b45309',
                border: '1.5px solid #fde68a',
                padding: '0.35rem 0.85rem',
                borderRadius: 20,
                fontWeight: 700,
                fontSize: '0.85rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8
              }}>
                <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#f59e0b' }} />
                SCAN QR CODE TO LINK
              </span>
            ) : statusStr === 'phone_offline' ? (
              <span style={{
                background: '#ffedd5',
                color: '#c2410c',
                border: '1.5px solid #fdba74',
                padding: '0.35rem 0.85rem',
                borderRadius: 20,
                fontWeight: 700,
                fontSize: '0.85rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8
              }}>
                <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#f97316' }} />
                PHONE OFFLINE / WAITING FOR NETWORK
              </span>
            ) : statusStr === 'logged_out' ? (
              <span style={{
                background: '#fee2e2',
                color: '#ef4444',
                border: '1.5px solid #fca5a5',
                padding: '0.35rem 0.85rem',
                borderRadius: 20,
                fontWeight: 700,
                fontSize: '0.85rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8
              }}>
                <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#ef4444' }} />
                ACCOUNT LOGGED OUT / DELETED
              </span>
            ) : (
              <span style={{
                background: 'var(--bg-card-subtle)',
                color: 'var(--text-secondary)',
                border: '1.5px solid #cbd5e1',
                padding: '0.35rem 0.85rem',
                borderRadius: 20,
                fontWeight: 700,
                fontSize: '0.85rem'
              }}>
                ⚪ DISCONNECTED
              </span>
            )}
          </div>
        </div>

        {/* Informative description */}
        <div style={{ background: 'var(--bg-card-subtle)', border: '1px solid #e2e8f0', borderRadius: 8, padding: '0.85rem 1rem', marginBottom: '1rem', fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
          {isConnected ? (
            <span>
              ✓ <strong>Active Connection:</strong> Messages are sending from <strong>+{statusData.source_number}</strong>. If your phone temporarily went to standby or disconnected, click <strong>"⚡ Trigger Online"</strong> below to refresh presence.
            </span>
          ) : statusStr === 'phone_offline' ? (
            <span>
              ⚠ <strong>Phone Offline:</strong> Your linked phone has temporarily dropped internet. Once the phone regains Wi-Fi or mobile data, click <strong>"⚡ Trigger Online / Reconnect"</strong> to instantly restore active status!
            </span>
          ) : statusStr === 'qr_ready' ? (
            <span>
              📷 <strong>Authentication Required:</strong> Please scan the QR code below with your phone's WhatsApp to link your account.
            </span>
          ) : (
            <span>
              ℹ WhatsApp session is initialized. Use the action triggers below to manage your device connection.
            </span>
          )}
        </div>

        {/* QR Code Container if QR ready */}
        {statusStr === 'qr_ready' && statusData.qr_data_url && (
          <div style={{ background: 'var(--bg-card-subtle)', border: '1.5px dashed #94a3b8', borderRadius: 10, padding: '1.25rem', marginBottom: '1rem', textAlign: 'center' }}>
            <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-heading)', marginBottom: '0.5rem' }}>
              📷 Scan QR Code with WhatsApp
            </div>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', margin: '0 auto 1rem', maxWidth: 460 }}>
              1. Open WhatsApp on your phone &rarr; <strong>Linked Devices</strong>.<br />
              2. Tap <strong>Link a Device</strong> and point your camera at this QR code.
            </p>
            <div style={{ display: 'inline-block', background: 'var(--bg-card)', padding: '10px', borderRadius: 12, boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}>
              <img
                src={statusData.qr_data_url}
                alt="WhatsApp Web QR Code"
                style={{ width: 220, height: 220, display: 'block', borderRadius: 6 }}
              />
            </div>
            <div style={{ marginTop: '0.75rem', fontSize: '0.78rem', color: 'var(--text-light)' }}>
              Auto-syncs live. Once scanned, status will immediately turn green.
            </div>
          </div>
        )}

        {/* Action alert */}
        {actionAlert && (
          <div
            style={{
              padding: '0.65rem 1rem',
              borderRadius: 6,
              fontSize: '0.86rem',
              fontWeight: 600,
              marginBottom: '1rem',
              background: actionAlert.type === 'success' ? '#dcfce7' : '#fee2e2',
              color: actionAlert.type === 'success' ? '#15803d' : '#b91c1c',
              border: actionAlert.type === 'success' ? '1px solid #86efac' : '1px solid #fca5a5'
            }}
          >
            {actionAlert.type === 'success' ? '✓ ' : '✕ '} {actionAlert.text}
          </div>
        )}

        {/* Offline / Online Trigger Action Bar */}
        <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', alignItems: 'center' }}>
          {/* Main Requested Trigger Online Button */}
          <button
            type="button"
            onClick={handleTriggerOnline}
            disabled={triggeringOnline}
            style={{
              background: '#16a34a',
              color: '#ffffff',
              border: 'none',
              padding: '0.55rem 1.25rem',
              borderRadius: 6,
              fontSize: '0.9rem',
              fontWeight: 700,
              cursor: triggeringOnline ? 'not-allowed' : 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              boxShadow: '0 2px 6px rgba(22, 163, 74, 0.25)'
            }}
            title="Sends presence ping and restores active online status"
          >
            {triggeringOnline ? '⚡ Triggering Online…' : '⚡ Trigger Online / Force Check'}
          </button>

          <button
            type="button"
            onClick={handleReconnect}
            disabled={reconnecting}
            style={{
              background: 'var(--bg-card-subtle)',
              color: 'var(--text-heading)',
              border: '1px solid #cbd5e1',
              padding: '0.55rem 1rem',
              borderRadius: 6,
              fontSize: '0.88rem',
              fontWeight: 600,
              cursor: reconnecting ? 'not-allowed' : 'pointer'
            }}
          >
            {reconnecting ? '🔄 Reconnecting…' : '🔄 Reconnect / Re-run'}
          </button>

          <button
            type="button"
            onClick={handleReset}
            disabled={reconnecting}
            style={{
              background: '#fff1f2',
              color: '#be123c',
              border: '1px solid #fecdd3',
              padding: '0.55rem 1rem',
              borderRadius: 6,
              fontSize: '0.88rem',
              fontWeight: 600,
              cursor: reconnecting ? 'not-allowed' : 'pointer'
            }}
          >
            🔁 Reset Session & New QR
          </button>
        </div>
      </div>

      {/* Quick Send Message Console */}
      <div id="quick-send-card" className="card" style={{ marginBottom: '1.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.5rem' }}>
          <h3 style={{ margin: 0, fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span>✉️</span> Quick Send Message
          </h3>
          <button
            type="button"
            onClick={() => setContactPickerOpen(true)}
            style={{
              background: '#f0fdf4',
              color: '#15803d',
              border: '1px solid #bbf7d0',
              padding: '0.3rem 0.75rem',
              borderRadius: 6,
              fontSize: '0.82rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5
            }}
          >
            📇 Pick from Contacts ({totalContacts})
          </button>
        </div>
        <p style={{ margin: '0 0 1rem 0', color: 'var(--text-muted)', fontSize: '0.84rem' }}>
          Send an instant test or notification message to any WhatsApp number. All dispatches are automatically logged below.
        </p>

        <form onSubmit={handleQuickSend}>
          <div className="form-grid" style={{ gridTemplateColumns: '1fr 2fr', marginBottom: '0.85rem' }}>
            <div>
              <FloatingField
                label="Recipient Mobile Number (10 digits)"
                placeholder="e.g. 9876543210"
                maxLength={15}
                value={sendPhone}
                onChange={(e) => setSendPhone(e.target.value.replace(/\D/g, ''))}
                required
              />
              {sendPhone && (
                <div style={{ marginTop: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                    Sending to: <strong>+{sendPhone}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setSendPhone('')}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: '#ef4444',
                      cursor: 'pointer',
                      fontSize: '0.74rem',
                      padding: 0,
                      fontWeight: 600
                    }}
                  >
                    Clear
                  </button>
                </div>
              )}
            </div>

            <FloatingField
              id="quick-send-text-input"
              label="Message Text"
              placeholder="Type message content here..."
              value={sendText}
              onChange={(e) => setSendText(e.target.value)}
              required
            />
          </div>

          {sendAlert && (
            <div
              style={{
                padding: '0.6rem 0.9rem',
                borderRadius: 6,
                fontSize: '0.85rem',
                fontWeight: 600,
                marginBottom: '0.85rem',
                background: sendAlert.type === 'success' ? '#dcfce7' : '#fee2e2',
                color: sendAlert.type === 'success' ? '#15803d' : '#b91c1c',
                border: sendAlert.type === 'success' ? '1px solid #86efac' : '1px solid #fca5a5'
              }}
            >
              {sendAlert.type === 'success' ? '✓ ' : '✕ '} {sendAlert.text}
            </div>
          )}

          <button
            type="submit"
            disabled={sendingMsg}
            style={{
              background: '#2563eb',
              color: '#ffffff',
              border: 'none',
              padding: '0.5rem 1.25rem',
              borderRadius: 6,
              fontSize: '0.88rem',
              fontWeight: 700,
              cursor: sendingMsg ? 'not-allowed' : 'pointer'
            }}
          >
            {sendingMsg ? '⚡ Sending…' : '🚀 Send WhatsApp Message'}
          </button>
        </form>
      </div>

      {/* ── Bulk WhatsApp Messaging (CSV / Excel Upload) ── */}
      <div className="card" style={{ marginBottom: '1.25rem', border: '1.5px solid #6366f1', background: 'var(--card-bg, #ffffff)' }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#4338ca' }}>
                <span>📤</span> Bulk WhatsApp Messaging (CSV / Excel)
              </h3>
              <span style={{
                background: '#e0e7ff',
                color: '#4338ca',
                border: '1px solid #c7d2fe',
                padding: '0.2rem 0.6rem',
                borderRadius: 12,
                fontSize: '0.75rem',
                fontWeight: 700
              }}>
                Batch Dispatcher
              </span>
            </div>
            <p style={{ margin: '0.35rem 0 0 0', color: 'var(--text-muted)', fontSize: '0.84rem' }}>
              Upload customer contact sheets with mandatory columns: <strong>customer name</strong>, <strong>mobile number *</strong>, and <strong>address</strong> to dispatch personalized WhatsApp messages.
            </p>
          </div>

          {/* Download Template Buttons */}
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <a
              href={getWhatsappTemplateUrl('xlsx')}
              download="whatsapp_bulk_contacts_template.xlsx"
              style={{
                textDecoration: 'none',
                background: '#f0fdf4',
                color: '#15803d',
                border: '1px solid #bbf7d0',
                padding: '0.42rem 0.85rem',
                borderRadius: 6,
                fontSize: '0.8rem',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5
              }}
              title="Download Excel spreadsheet template with preconfigured mandatory headers"
            >
              📥 Download Excel Template (.xlsx)
            </a>
            <a
              href={getWhatsappTemplateUrl('csv')}
              download="whatsapp_bulk_contacts_template.csv"
              style={{
                textDecoration: 'none',
                background: 'var(--bg-card-subtle)',
                color: 'var(--text-heading)',
                border: '1px solid #cbd5e1',
                padding: '0.42rem 0.85rem',
                borderRadius: 6,
                fontSize: '0.8rem',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5
              }}
              title="Download CSV comma-separated values template"
            >
              📥 Download CSV Template (.csv)
            </a>
          </div>
        </div>

        {/* Mandatory Format Spec Banner */}
        <div style={{
          background: 'var(--bg-card-subtle)',
          border: '1px dashed #cbd5e1',
          borderRadius: 8,
          padding: '0.75rem 1rem',
          marginBottom: '1rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.75rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <span style={{ fontSize: '1.2rem' }}>📋</span>
            <div>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-heading)' }}>
                Required Columns in Uploaded Sheet:
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.25rem', flexWrap: 'wrap' }}>
                <span style={{ background: 'var(--bg-card-subtle)', border: '1px solid #e2e8f0', padding: '0.15rem 0.5rem', borderRadius: 4, fontSize: '0.76rem', color: 'var(--text-heading)', fontFamily: 'monospace' }}>
                  customer name <span style={{ color: '#ef4444' }}>*</span>
                </span>
                <span style={{ background: '#fef2f2', border: '1px solid #fecaca', padding: '0.15rem 0.5rem', borderRadius: 4, fontSize: '0.76rem', color: '#991b1b', fontFamily: 'monospace' }}>
                  mobile number * <span style={{ color: '#ef4444' }}>*</span> (10+ digits)
                </span>
                <span style={{ background: 'var(--bg-card-subtle)', border: '1px solid #e2e8f0', padding: '0.15rem 0.5rem', borderRadius: 4, fontSize: '0.76rem', color: 'var(--text-heading)', fontFamily: 'monospace' }}>
                  address <span style={{ color: '#ef4444' }}>*</span>
                </span>
              </div>
            </div>
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            Supported formats: <strong>.xlsx, .xls, .csv</strong> (Max 10MB)
          </div>
        </div>

        {/* Upload Drop Zone / Active File Indicator */}
        {!bulkParseResult ? (
          <div
            style={{
              border: '2px dashed #a5b4fc',
              background: '#f5f3ff',
              borderRadius: 8,
              padding: '1.75rem 1rem',
              textAlign: 'center',
              cursor: bulkParsing ? 'wait' : 'pointer',
              marginBottom: '1rem',
              position: 'relative'
            }}
            onClick={() => { if (!bulkParsing) bulkFileInputRef.current?.click(); }}
          >
            <input
              ref={bulkFileInputRef}
              type="file"
              accept=".csv, .xlsx, .xls, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel, text/csv"
              style={{ display: 'none' }}
              onChange={handleFileChange}
              disabled={bulkParsing}
            />

            <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>
              {bulkParsing ? '⏳' : '📁'}
            </div>
            <div style={{ fontWeight: 700, fontSize: '0.98rem', color: '#4338ca', marginBottom: '0.25rem' }}>
              {bulkParsing ? 'Reading & Validating Contact Sheet...' : 'Click to Upload Contact CSV or Excel Sheet'}
            </div>
            <div style={{ fontSize: '0.8rem', color: '#6b7280' }}>
              Upload contacts with customer name, mobile number *, address
            </div>
          </div>
        ) : (
          /* File Loaded & Parsed Summary Card */
          <div style={{
            background: 'var(--bg-card)',
            border: '1px solid #e0e7ff',
            borderRadius: 8,
            padding: '0.9rem 1.1rem',
            marginBottom: '1rem',
            boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <span style={{ fontSize: '1.6rem' }}>📊</span>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                    <span style={{ fontWeight: 800, fontSize: '0.95rem', color: 'var(--text-heading)' }}>
                      {bulkParseResult.fileName}
                    </span>
                    <span style={{ background: 'var(--bg-card-subtle)', border: '1px solid #cbd5e1', padding: '0.15rem 0.5rem', borderRadius: 4, fontSize: '0.75rem', fontWeight: 600 }}>
                      {bulkParseResult.totalRows} Total Rows
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.35rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <span style={{
                      background: '#dcfce7',
                      color: '#15803d',
                      border: '1px solid #86efac',
                      padding: '0.15rem 0.55rem',
                      borderRadius: 12,
                      fontSize: '0.78rem',
                      fontWeight: 700
                    }}>
                      ✓ {bulkParseResult.validCount} Valid Contacts Ready
                    </span>

                    {bulkParseResult.invalidCount > 0 ? (
                      <span style={{
                        background: '#fee2e2',
                        color: '#ef4444',
                        border: '1px solid #fca5a5',
                        padding: '0.15rem 0.55rem',
                        borderRadius: 12,
                        fontSize: '0.78rem',
                        fontWeight: 700
                      }}>
                        ✕ {bulkParseResult.invalidCount} Incomplete / Invalid Rows
                      </span>
                    ) : (
                      <span style={{
                        background: '#f0fdf4',
                        color: '#16a34a',
                        fontSize: '0.78rem',
                        fontWeight: 600
                      }}>
                        All rows passed validation!
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                {bulkParseResult.validCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowValidContactsList(!showValidContactsList)}
                    style={{
                      background: 'var(--bg-card-subtle)',
                      color: 'var(--text-heading)',
                      border: '1px solid #cbd5e1',
                      padding: '0.35rem 0.75rem',
                      borderRadius: 6,
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    {showValidContactsList ? 'Hide Valid Contacts ▲' : `Preview ${bulkParseResult.validCount} Valid Contacts ▼`}
                  </button>
                )}

                {bulkParseResult.invalidCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowInvalidDetails(!showInvalidDetails)}
                    style={{
                      background: '#fff1f2',
                      color: '#e11d48',
                      border: '1px solid #fecdd3',
                      padding: '0.35rem 0.75rem',
                      borderRadius: 6,
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    {showInvalidDetails ? 'Hide Invalid Rows ▲' : `Show ${bulkParseResult.invalidCount} Invalid Rows ▼`}
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleRemoveFile}
                  disabled={bulkSending}
                  style={{
                    background: 'var(--bg-card-subtle)',
                    color: 'var(--text-muted)',
                    border: '1px solid #cbd5e1',
                    padding: '0.35rem 0.75rem',
                    borderRadius: 6,
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    cursor: bulkSending ? 'not-allowed' : 'pointer'
                  }}
                >
                  ✕ Change File
                </button>
              </div>
            </div>

            {/* Expandable Table for Invalid Rows */}
            {showInvalidDetails && bulkParseResult.invalidRows?.length > 0 && (
              <div style={{ marginTop: '0.85rem', paddingTop: '0.85rem', borderTop: '1px solid #f1f5f9' }}>
                <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#ef4444', marginBottom: '0.5rem' }}>
                  ⚠️ Rows with Missing Mandatory Fields or Invalid Formats (These will NOT be messaged):
                </div>
                <div style={{ maxHeight: 220, overflowY: 'auto', border: '1px solid #fecaca', borderRadius: 6 }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.76rem' }}>
                    <thead>
                      <tr style={{ background: '#fef2f2', color: '#991b1b', textAlign: 'left' }}>
                        <th style={{ padding: '0.4rem 0.6rem', borderBottom: '1px solid #fecaca' }}>Row #</th>
                        <th style={{ padding: '0.4rem 0.6rem', borderBottom: '1px solid #fecaca' }}>Customer Name</th>
                        <th style={{ padding: '0.4rem 0.6rem', borderBottom: '1px solid #fecaca' }}>Mobile Number</th>
                        <th style={{ padding: '0.4rem 0.6rem', borderBottom: '1px solid #fecaca' }}>Address</th>
                        <th style={{ padding: '0.4rem 0.6rem', borderBottom: '1px solid #fecaca' }}>Issues / Missing</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bulkParseResult.invalidRows.map((inv, idx) => (
                        <tr key={idx} style={{ borderBottom: '1px solid #fee2e2', background: idx % 2 === 0 ? '#ffffff' : '#fffbfa' }}>
                          <td style={{ padding: '0.35rem 0.6rem', fontWeight: 700 }}>#{inv.rowNumber}</td>
                          <td style={{ padding: '0.35rem 0.6rem' }}>{inv.customerName}</td>
                          <td style={{ padding: '0.35rem 0.6rem', fontFamily: 'monospace' }}>{inv.mobileNumber}</td>
                          <td style={{ padding: '0.35rem 0.6rem' }}>{inv.address}</td>
                          <td style={{ padding: '0.35rem 0.6rem', color: '#dc2626', fontWeight: 600 }}>
                            {inv.errors?.join(', ') || 'Validation error'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Expandable Table for Valid Contacts */}
            {showValidContactsList && bulkParseResult.validRows?.length > 0 && (
              <div style={{ marginTop: '0.85rem', paddingTop: '0.85rem', borderTop: '1px solid #f1f5f9' }}>
                <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#15803d', marginBottom: '0.5rem' }}>
                  ✓ Contacts Ready for WhatsApp Dispatch ({bulkParseResult.validRows.length}):
                </div>
                <div style={{ maxHeight: 220, overflowY: 'auto', border: '1px solid #bbf7d0', borderRadius: 6 }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.76rem' }}>
                    <thead>
                      <tr style={{ background: 'rgba(34,197,94,0.15)', color: 'var(--accent-emerald)', textAlign: 'left' }}>
                        <th style={{ padding: '0.4rem 0.6rem', borderBottom: '1px solid #bbf7d0' }}>Row</th>
                        <th style={{ padding: '0.4rem 0.6rem', borderBottom: '1px solid #bbf7d0' }}>Customer Name</th>
                        <th style={{ padding: '0.4rem 0.6rem', borderBottom: '1px solid #bbf7d0' }}>Mobile Number</th>
                        <th style={{ padding: '0.4rem 0.6rem', borderBottom: '1px solid #bbf7d0' }}>Address</th>
                        <th style={{ padding: '0.4rem 0.6rem', borderBottom: '1px solid #bbf7d0' }}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bulkParseResult.validRows.slice(0, 50).map((vr, idx) => (
                        <tr key={idx} style={{ borderBottom: '1px solid #dcfce7', background: idx % 2 === 0 ? '#ffffff' : '#f8fdf9' }}>
                          <td style={{ padding: '0.35rem 0.6rem', fontWeight: 700 }}>#{vr.rowNumber}</td>
                          <td style={{ padding: '0.35rem 0.6rem', fontWeight: 600 }}>{vr.customerName}</td>
                          <td style={{ padding: '0.35rem 0.6rem', fontFamily: 'monospace' }}>+{vr.mobileNumber}</td>
                          <td style={{ padding: '0.35rem 0.6rem' }}>{vr.address}</td>
                          <td style={{ padding: '0.35rem 0.6rem' }}>
                            <span style={{ background: 'rgba(34,197,94,0.15)', color: 'var(--accent-emerald)', padding: '0.1rem 0.4rem', borderRadius: 4, fontWeight: 700, fontSize: '0.7rem' }}>
                              READY
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {bulkParseResult.validRows.length > 50 && (
                    <div style={{ textAlign: 'center', padding: '0.4rem', color: 'var(--text-muted)', fontSize: '0.75rem', background: 'var(--bg-card-subtle)' }}>
                      Showing first 50 of {bulkParseResult.validRows.length} contacts
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Parsing Error Alert */}
        {bulkParseError && (
          <div style={{
            padding: '0.65rem 0.95rem',
            borderRadius: 6,
            fontSize: '0.85rem',
            fontWeight: 600,
            marginBottom: '1rem',
            background: '#fee2e2',
            color: '#ef4444',
            border: '1px solid #fca5a5'
          }}>
            ✕ {bulkParseError}
          </div>
        )}

        {/* Message Template Composer & Live Preview Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
          {/* Left: Message Template Editor */}
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
              <label style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-heading)' }}>
                💬 Message Template:
              </label>
              <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                Click chips below to insert tag
              </span>
            </div>

            {/* Dynamic Tag Chips */}
            <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
              {[
                { tag: '{name}', label: 'Customer Name' },
                { tag: '{mobile}', label: 'Mobile Number' },
                { tag: '{address}', label: 'Address' },
                { tag: '{company}', label: 'Company' }
              ].map((item) => (
                <button
                  key={item.tag}
                  type="button"
                  onClick={() => handleInsertTag(item.tag)}
                  style={{
                    background: '#ede9fe',
                    color: '#5b21b6',
                    border: '1px solid #ddd6fe',
                    borderRadius: 16,
                    padding: '0.2rem 0.55rem',
                    fontSize: '0.76rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4
                  }}
                  title={`Insert ${item.tag} into template`}
                >
                  <span style={{ color: '#7c3aed' }}>+</span>
                  <span style={{ fontFamily: 'monospace' }}>{item.tag}</span>
                  <span style={{ opacity: 0.6, fontSize: '0.7rem' }}>({item.label})</span>
                </button>
              ))}
            </div>

            <textarea
              ref={bulkTextareaRef}
              rows={6}
              value={bulkTemplate}
              onChange={(e) => setBulkTemplate(e.target.value)}
              placeholder="Compose template using {name}, {mobile}, {address}, {company}..."
              style={{
                width: '100%',
                padding: '0.65rem 0.85rem',
                borderRadius: 6,
                border: '1.5px solid #cbd5e1',
                fontSize: '0.88rem',
                fontFamily: 'inherit',
                lineHeight: 1.5,
                resize: 'vertical',
                boxSizing: 'border-box'
              }}
            />

            {/* Dispatch Throttle Setting */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '0.75rem', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                ⏱️ Anti-Ban Delay:
              </span>
              <div style={{ display: 'flex', gap: '0.35rem' }}>
                {[
                  { label: '1.2s (Safe)', val: 1200 },
                  { label: '2.0s (Anti-Ban)', val: 2000 },
                  { label: '0.8s (Fast)', val: 800 }
                ].map((d) => (
                  <button
                    key={d.val}
                    type="button"
                    onClick={() => setBulkDelay(d.val)}
                    style={{
                      background: bulkDelay === d.val ? '#4338ca' : '#f1f5f9',
                      color: bulkDelay === d.val ? '#ffffff' : '#334155',
                      border: bulkDelay === d.val ? '1px solid #4338ca' : '1px solid #cbd5e1',
                      borderRadius: 4,
                      padding: '0.2rem 0.55rem',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Live WhatsApp Chat Mockup Preview */}
          <div style={{
            background: '#e5ddd5',
            borderRadius: 8,
            border: '1px solid #cbd5e1',
            padding: '0.85rem',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            minHeight: 220
          }}>
            <div>
              <div style={{
                background: '#075e54',
                color: '#ffffff',
                padding: '0.45rem 0.75rem',
                borderRadius: '6px 6px 0 0',
                fontSize: '0.78rem',
                fontWeight: 700,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span>📱</span>
                  <span>WhatsApp Live Preview</span>
                </div>
                <span style={{ opacity: 0.85, fontSize: '0.72rem' }}>
                  {bulkParseResult?.validRows?.[0] ? `Preview: ${bulkParseResult.validRows[0].customerName}` : 'Sample Preview'}
                </span>
              </div>

              {/* Chat bubble */}
              <div style={{ padding: '0.85rem 0.5rem' }}>
                <div style={{
                  background: 'var(--bg-card)',
                  padding: '0.75rem 0.95rem',
                  borderRadius: '0 8px 8px 8px',
                  boxShadow: '0 1px 2px rgba(0,0,0,0.15)',
                  maxWidth: '92%',
                  fontSize: '0.84rem',
                  color: '#111827',
                  whiteSpace: 'pre-wrap',
                  position: 'relative'
                }}>
                  {getPreviewText()}
                  <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 3, marginTop: '0.35rem', color: '#8696a0', fontSize: '0.7rem' }}>
                    <span>Just now</span>
                    <span style={{ color: '#53bdeb', fontWeight: 800 }}>✓✓</span>
                  </div>
                </div>
              </div>
            </div>

            <div style={{ textAlign: 'center', fontSize: '0.74rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
              Preview uses dynamic tags replaced with the first contact's values
            </div>
          </div>
        </div>

        {/* Result Alert */}
        {bulkResultAlert && (
          <div style={{
            padding: '0.75rem 1rem',
            borderRadius: 6,
            fontSize: '0.86rem',
            fontWeight: 700,
            marginBottom: '1rem',
            background: bulkResultAlert.type === 'success' ? '#dcfce7' : bulkResultAlert.type === 'warning' ? '#fef3c7' : '#fee2e2',
            color: bulkResultAlert.type === 'success' ? '#15803d' : bulkResultAlert.type === 'warning' ? '#b45309' : '#b91c1c',
            border: bulkResultAlert.type === 'success' ? '1px solid #86efac' : bulkResultAlert.type === 'warning' ? '1px solid #fde68a' : '1px solid #fca5a5'
          }}>
            {bulkResultAlert.text}
          </div>
        )}

        {/* Action Button & Dispatch Progress Bar */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', paddingTop: '0.5rem', borderTop: '1px solid #f1f5f9' }}>
          <div>
            {!isConnected && (
              <span style={{ fontSize: '0.82rem', color: '#dc2626', fontWeight: 600 }}>
                ⚠️ Connect WhatsApp above first before sending bulk messages.
              </span>
            )}
            {isConnected && !bulkParseResult && (
              <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                Upload a CSV or Excel sheet with customer name, mobile number *, address to proceed.
              </span>
            )}
            {isConnected && bulkParseResult && (
              <span style={{ fontSize: '0.82rem', color: '#15803d', fontWeight: 600 }}>
                ✓ {bulkParseResult.validCount} recipient(s) ready for personalized dispatch.
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleStartBulkSend}
            disabled={bulkSending || !bulkParseResult || !bulkParseResult.validCount || !isConnected}
            style={{
              background: bulkSending || !bulkParseResult || !bulkParseResult.validCount || !isConnected
                ? '#94a3b8'
                : '#4f46e5',
              color: '#ffffff',
              border: 'none',
              padding: '0.65rem 1.4rem',
              borderRadius: 6,
              fontSize: '0.9rem',
              fontWeight: 700,
              cursor: bulkSending || !bulkParseResult || !bulkParseResult.validCount || !isConnected
                ? 'not-allowed'
                : 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              boxShadow: '0 2px 6px rgba(79, 70, 229, 0.3)'
            }}
          >
            {bulkSending ? (
              <>
                <span>⏳</span>
                <span>Sending Bulk WhatsApp Messages...</span>
              </>
            ) : (
              <>
                <span>🚀</span>
                <span>
                  {bulkParseResult && bulkParseResult.validCount > 0
                    ? `Send Bulk Messages to ${bulkParseResult.validCount} Contacts`
                    : 'Send Bulk Messages'}
                </span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* ── Source Mobile Contacts Directory Card ── */}
      <div className="card" style={{ marginBottom: '1.25rem', border: '1px solid #cbd5e1' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span>📇</span> Source Mobile Contacts Directory
              </h3>
              <span style={{
                background: '#e0f2fe',
                color: '#0369a1',
                border: '1px solid #bae6fd',
                padding: '0.15rem 0.55rem',
                borderRadius: 12,
                fontSize: '0.78rem',
                fontWeight: 700
              }}>
                {totalContacts} Contacts Loaded
              </span>
            </div>
            <p style={{ margin: '0.25rem 0 0 0', color: 'var(--text-muted)', fontSize: '0.82rem' }}>
              Contacts and active chats synced directly from your linked source phone (+{statusData.source_number || 'Linked device'})
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <input
              ref={contactsFileInputRef}
              type="file"
              accept=".vcf, .vcard, .csv, .xlsx, .xls"
              style={{ display: 'none' }}
              onChange={handleImportContactsFile}
              disabled={importingContacts}
            />

            <button
              type="button"
              onClick={() => contactsFileInputRef.current?.click()}
              disabled={importingContacts}
              style={{
                background: '#4f46e5',
                color: '#ffffff',
                border: 'none',
                padding: '0.45rem 0.95rem',
                borderRadius: 6,
                fontSize: '0.84rem',
                fontWeight: 600,
                cursor: importingContacts ? 'wait' : 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6
              }}
              title="Import contacts from your mobile phone (.vcf / .csv / .xlsx)"
            >
              <span>{importingContacts ? '⏳' : '📲'}</span>
              <span>{importingContacts ? 'Importing…' : 'Import Phone Contacts (.vcf / .csv)'}</span>
            </button>

            <button
              type="button"
              onClick={handleSyncContacts}
              disabled={syncingContacts}
              style={{
                background: '#0891b2',
                color: '#ffffff',
                border: 'none',
                padding: '0.45rem 0.95rem',
                borderRadius: 6,
                fontSize: '0.84rem',
                fontWeight: 600,
                cursor: syncingContacts ? 'not-allowed' : 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6
              }}
              title="Rescan contacts and customer records"
            >
              <span>{syncingContacts ? '⏳' : '🔄'}</span>
              <span>{syncingContacts ? 'Syncing Contacts…' : 'Sync / Refresh Contacts'}</span>
            </button>
          </div>
        </div>

        {contactImportAlert && (
          <div style={{
            padding: '0.65rem 0.95rem',
            borderRadius: 6,
            fontSize: '0.85rem',
            fontWeight: 600,
            marginBottom: '1rem',
            background: contactImportAlert.type === 'success' ? '#dcfce7' : '#fee2e2',
            color: contactImportAlert.type === 'success' ? '#15803d' : '#b91c1c',
            border: contactImportAlert.type === 'success' ? '1px solid #86efac' : '1px solid #fca5a5'
          }}>
            {contactImportAlert.text}
          </div>
        )}

        {/* Filter and Search Bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem', background: 'var(--bg-card-subtle)', padding: '0.65rem 0.85rem', borderRadius: 8, border: '1px solid #e2e8f0' }}>
          {/* Filter Pills */}
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setContactsFilter('all')}
              style={{
                background: contactsFilter === 'all' ? '#0f172a' : '#ffffff',
                color: contactsFilter === 'all' ? '#ffffff' : '#475569',
                border: '1px solid #cbd5e1',
                padding: '0.3rem 0.75rem',
                borderRadius: 20,
                fontSize: '0.78rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              All ({contactsStats.total || totalContacts})
            </button>
            <button
              type="button"
              onClick={() => setContactsFilter('named')}
              style={{
                background: contactsFilter === 'named' ? '#0f172a' : '#ffffff',
                color: contactsFilter === 'named' ? '#ffffff' : '#475569',
                border: '1px solid #cbd5e1',
                padding: '0.3rem 0.75rem',
                borderRadius: 20,
                fontSize: '0.78rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              With Names ({contactsStats.with_name || 0})
            </button>
            <button
              type="button"
              onClick={() => setContactsFilter('customers')}
              style={{
                background: contactsFilter === 'customers' ? '#0f172a' : '#ffffff',
                color: contactsFilter === 'customers' ? '#ffffff' : '#475569',
                border: '1px solid #cbd5e1',
                padding: '0.3rem 0.75rem',
                borderRadius: 20,
                fontSize: '0.78rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Customers & Dealers ({contactsStats.customers || 0})
            </button>
            <button
              type="button"
              onClick={() => setContactsFilter('imported')}
              style={{
                background: contactsFilter === 'imported' ? '#0f172a' : '#ffffff',
                color: contactsFilter === 'imported' ? '#ffffff' : '#475569',
                border: '1px solid #cbd5e1',
                padding: '0.3rem 0.75rem',
                borderRadius: 20,
                fontSize: '0.78rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              📲 Phone Imported ({contactsStats.imported_contacts || 0})
            </button>
            <button
              type="button"
              onClick={() => setContactsFilter('saved')}
              style={{
                background: contactsFilter === 'saved' ? '#0f172a' : '#ffffff',
                color: contactsFilter === 'saved' ? '#ffffff' : '#475569',
                border: '1px solid #cbd5e1',
                padding: '0.3rem 0.75rem',
                borderRadius: 20,
                fontSize: '0.78rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Saved ({contactsStats.saved_contacts || 0})
            </button>
          </div>

          {/* Search Box */}
          <div style={{ minWidth: 240, flex: 1, maxWidth: 360, position: 'relative' }}>
            <input
              type="text"
              placeholder="🔍 Search name, phone number..."
              value={contactsSearch}
              onChange={(e) => setContactsSearch(e.target.value)}
              style={{
                width: '100%',
                padding: '0.4rem 2rem 0.4rem 0.75rem',
                fontSize: '0.84rem',
                border: '1px solid #cbd5e1',
                borderRadius: 6,
                outline: 'none',
                background: 'var(--bg-card)'
              }}
            />
            {contactsSearch && (
              <button
                type="button"
                onClick={() => setContactsSearch('')}
                style={{
                  position: 'absolute',
                  right: 8,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-light)',
                  cursor: 'pointer',
                  fontSize: '0.85rem'
                }}
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Contacts Table */}
        {loadingContacts ? (
          <div style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
            ⏳ Loading contacts from WhatsApp session…
          </div>
        ) : contacts.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted)' }}>
            <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>📇</div>
            <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-heading)' }}>No contacts found</div>
            <p style={{ fontSize: '0.84rem', margin: '0.25rem auto 1rem', maxWidth: 420 }}>
              {contactsSearch || contactsFilter !== 'all'
                ? 'No contacts matched your search filter. Try clearing your query.'
                : 'Contacts sync automatically when your phone connects. Click "Sync / Refresh Contacts" above to rescan.'}
            </p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto', maxHeight: 420, overflowY: 'auto', border: '1px solid #e2e8f0', borderRadius: 8 }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
              <thead style={{ position: 'sticky', top: 0, background: 'var(--bg-card-subtle)', zIndex: 1 }}>
                <tr style={{ borderBottom: '1px solid #cbd5e1', textAlign: 'left', color: 'var(--text-secondary)', fontSize: '0.76rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  <th style={{ padding: '0.65rem 0.85rem' }}>Contact Name</th>
                  <th style={{ padding: '0.65rem 0.85rem' }}>Mobile Number</th>
                  <th style={{ padding: '0.65rem 0.85rem' }}>Source / Category</th>
                  <th style={{ padding: '0.65rem 0.85rem' }}>Sent Count</th>
                  <th style={{ padding: '0.65rem 0.85rem', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {contacts.map((c, idx) => {
                  const displayName = c.name || c.notify || `Contact (${c.display_phone})`;
                  const initial = (displayName.charAt(0) || '#').toUpperCase();
                  const avatarColors = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#6366f1'];
                  const colorIdx = Math.abs(c.phone.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)) % avatarColors.length;
                  const bg = avatarColors[colorIdx];

                  return (
                    <tr
                      key={c.jid || idx}
                      style={{
                        borderBottom: '1px solid #f1f5f9',
                        transition: 'background 0.15s ease',
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.background = '#f8fafc'}
                      onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                    >
                      <td style={{ padding: '0.6rem 0.85rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                          <div style={{
                            width: 32,
                            height: 32,
                            borderRadius: '50%',
                            background: bg,
                            color: '#ffffff',
                            fontWeight: 700,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '0.85rem',
                            flexShrink: 0
                          }}>
                            {initial}
                          </div>
                          <div>
                            <div style={{ fontWeight: 600, color: 'var(--text-heading)' }}>
                              {displayName}
                            </div>
                            {c.notify && c.name && c.notify !== c.name && (
                              <div style={{ fontSize: '0.74rem', color: 'var(--text-light)' }}>
                                ~{c.notify}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      <td style={{ padding: '0.6rem 0.85rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          <span style={{ fontFamily: 'monospace', fontWeight: 600, color: 'var(--text-heading)' }}>
                            +{c.phone}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyNumber(c.display_phone || c.phone)}
                            style={{
                              background: 'transparent',
                              border: 'none',
                              color: copiedNumber === (c.display_phone || c.phone) ? '#16a34a' : '#94a3b8',
                              cursor: 'pointer',
                              padding: '2px 4px',
                              fontSize: '0.75rem'
                            }}
                            title="Copy number"
                          >
                            {copiedNumber === (c.display_phone || c.phone) ? '✓' : '📋'}
                          </button>
                        </div>
                      </td>

                      <td style={{ padding: '0.6rem 0.85rem' }}>
                        {c.is_customer ? (
                          <span style={{ fontSize: '0.74rem', background: '#dbeafe', color: '#1d4ed8', padding: '0.15rem 0.5rem', borderRadius: 4, fontWeight: 700 }}>
                            👤 Customer
                          </span>
                        ) : c.is_dealer ? (
                          <span style={{ fontSize: '0.74rem', background: '#fef3c7', color: '#b45309', padding: '0.15rem 0.5rem', borderRadius: 4, fontWeight: 700 }}>
                            🤝 Dealer
                          </span>
                        ) : c.is_saved ? (
                          <span style={{ fontSize: '0.74rem', background: 'rgba(34,197,94,0.15)', color: 'var(--accent-emerald)', padding: '0.15rem 0.5rem', borderRadius: 4, fontWeight: 700 }}>
                            📱 Phone Saved
                          </span>
                        ) : (
                          <span style={{ fontSize: '0.74rem', background: 'var(--bg-card-subtle)', color: 'var(--text-muted)', padding: '0.15rem 0.5rem', borderRadius: 4, fontWeight: 500 }}>
                            💬 WA Chat
                          </span>
                        )}
                      </td>

                      <td style={{ padding: '0.6rem 0.85rem', color: 'var(--text-secondary)' }}>
                        {c.messages_sent ? (
                          <span style={{ fontSize: '0.78rem', background: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', padding: '0.15rem 0.5rem', borderRadius: 10, fontWeight: 700 }}>
                            {c.messages_sent} sent
                          </span>
                        ) : (
                          <span style={{ fontSize: '0.78rem', color: 'var(--text-light)' }}>—</span>
                        )}
                      </td>

                      <td style={{ padding: '0.6rem 0.85rem', textAlign: 'right' }}>
                        <button
                          type="button"
                          onClick={() => handleSelectContactForQuickSend(c.display_phone || c.phone, c.name)}
                          style={{
                            background: '#2563eb',
                            color: '#ffffff',
                            border: 'none',
                            padding: '0.3rem 0.75rem',
                            borderRadius: 5,
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4
                          }}
                          title="Auto-fill this number into Quick Send"
                        >
                          💬 Send
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {contactsTotalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.85rem', fontSize: '0.82rem', color: 'var(--text-muted)', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div>
              Showing {((contactsPage - 1) * contactsLimit) + 1}–{Math.min(contactsPage * contactsLimit, totalContacts)} of {totalContacts} contacts
            </div>
            <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
              <button
                type="button"
                onClick={() => fetchContacts(contactsPage - 1)}
                disabled={contactsPage <= 1}
                style={{
                  background: 'var(--bg-card-subtle)',
                  border: '1px solid #cbd5e1',
                  borderRadius: 4,
                  padding: '0.25rem 0.65rem',
                  cursor: contactsPage <= 1 ? 'not-allowed' : 'pointer',
                  opacity: contactsPage <= 1 ? 0.5 : 1,
                  fontSize: '0.8rem'
                }}
              >
                ◀ Prev
              </button>
              <span style={{ fontWeight: 600, color: 'var(--text-heading)', padding: '0 0.35rem' }}>
                Page {contactsPage} of {contactsTotalPages}
              </span>
              <button
                type="button"
                onClick={() => fetchContacts(contactsPage + 1)}
                disabled={contactsPage >= contactsTotalPages}
                style={{
                  background: 'var(--bg-card-subtle)',
                  border: '1px solid #cbd5e1',
                  borderRadius: 4,
                  padding: '0.25rem 0.65rem',
                  cursor: contactsPage >= contactsTotalPages ? 'not-allowed' : 'pointer',
                  opacity: contactsPage >= contactsTotalPages ? 0.5 : 1,
                  fontSize: '0.8rem'
                }}
              >
                Next ▶
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Contact Picker Modal ── */}
      {contactPickerOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.6)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
            backdropFilter: 'blur(3px)'
          }}
          onClick={() => setContactPickerOpen(false)}
        >
          <div
            style={{
              background: 'var(--bg-card)',
              borderRadius: 12,
              width: '100%',
              maxWidth: 540,
              maxHeight: '85vh',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2), 0 10px 10px -5px rgba(0,0,0,0.1)',
              overflow: 'hidden'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span>📇</span> Pick Recipient Contact
                </h3>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  Select any contact from your source phone (+{statusData.source_number || 'Linked device'})
                </span>
              </div>
              <button
                type="button"
                onClick={() => setContactPickerOpen(false)}
                style={{
                  background: 'var(--bg-card-subtle)',
                  border: 'none',
                  borderRadius: '50%',
                  width: 28,
                  height: 28,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  fontSize: '0.9rem',
                  color: 'var(--text-muted)'
                }}
              >
                ✕
              </button>
            </div>

            {/* Modal Actions & Search */}
            <div style={{ padding: '0.75rem 1.25rem', borderBottom: '1px solid #f1f5f9', background: 'var(--bg-card-subtle)', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <input
                  type="text"
                  placeholder="🔍 Type to search contacts or numbers..."
                  value={contactsSearch}
                  onChange={(e) => setContactsSearch(e.target.value)}
                  autoFocus
                  style={{
                    flex: 1,
                    padding: '0.5rem 0.75rem',
                    fontSize: '0.88rem',
                    border: '1px solid #cbd5e1',
                    borderRadius: 6,
                    outline: 'none'
                  }}
                />
                <button
                  type="button"
                  onClick={() => contactsFileInputRef.current?.click()}
                  disabled={importingContacts}
                  style={{
                    background: '#4f46e5',
                    color: '#ffffff',
                    border: 'none',
                    padding: '0.5rem 0.75rem',
                    borderRadius: 6,
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: importingContacts ? 'wait' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                    whiteSpace: 'nowrap'
                  }}
                  title="Import contacts file (.vcf, .csv, .xlsx)"
                >
                  <span>{importingContacts ? '⏳' : '📲'}</span>
                  <span>{importingContacts ? 'Importing…' : 'Import Contacts'}</span>
                </button>
              </div>

              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                <span>💡</span>
                <span>Export contacts from your Android/iPhone as <b>.vcf</b> and click <b>Import Contacts</b> to load all mobile names instantly.</span>
              </div>
            </div>

            {/* Modal List */}
            <div style={{ overflowY: 'auto', flex: 1, padding: '0.5rem 0' }}>
              {contacts.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-light)', fontSize: '0.85rem' }}>
                  No contacts found.
                </div>
              ) : (
                contacts.map((c, i) => {
                  const displayName = c.name || c.notify || `Contact (${c.display_phone})`;
                  const initial = (displayName.charAt(0) || '#').toUpperCase();
                  const avatarColors = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#6366f1'];
                  const colorIdx = Math.abs(c.phone.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)) % avatarColors.length;
                  const bg = avatarColors[colorIdx];

                  return (
                    <div
                      key={c.jid || i}
                      onClick={() => handleSelectContactForQuickSend(c.display_phone || c.phone, c.name)}
                      style={{
                        padding: '0.65rem 1.25rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        cursor: 'pointer',
                        borderBottom: '1px solid #f8fafc',
                        transition: 'background 0.15s ease'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.background = '#f1f5f9'}
                      onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <div style={{
                          width: 34,
                          height: 34,
                          borderRadius: '50%',
                          background: bg,
                          color: '#ffffff',
                          fontWeight: 700,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '0.88rem',
                          flexShrink: 0
                        }}>
                          {initial}
                        </div>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-heading)' }}>
                            {displayName}
                          </div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>
                            +{c.phone}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        {c.is_customer && (
                          <span style={{ fontSize: '0.7rem', background: '#dbeafe', color: '#1d4ed8', padding: '0.1rem 0.45rem', borderRadius: 4, fontWeight: 700 }}>
                            Customer
                          </span>
                        )}
                        {c.is_dealer && (
                          <span style={{ fontSize: '0.7rem', background: '#e0e7ff', color: '#4338ca', padding: '0.1rem 0.45rem', borderRadius: 4, fontWeight: 700 }}>
                            Dealer
                          </span>
                        )}
                        {c.source === 'phone_import' && (
                          <span style={{ fontSize: '0.7rem', background: 'rgba(34,197,94,0.15)', color: 'var(--accent-emerald)', padding: '0.1rem 0.45rem', borderRadius: 4, fontWeight: 700 }}>
                            Phone
                          </span>
                        )}
                        {c.is_saved && !c.is_customer && !c.is_dealer && c.source !== 'phone_import' && (
                          <span style={{ fontSize: '0.7rem', background: '#fef3c7', color: '#b45309', padding: '0.1rem 0.45rem', borderRadius: 4, fontWeight: 700 }}>
                            Saved
                          </span>
                        )}
                        <span style={{ fontSize: '0.78rem', color: '#2563eb', fontWeight: 600 }}>
                          Select →
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Modal Footer */}
            <div style={{ padding: '0.65rem 1.25rem', borderTop: '1px solid #e2e8f0', background: 'var(--bg-card-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              <span>Showing {contacts.length} of {totalContacts} contacts</span>
              <button
                type="button"
                onClick={() => setContactPickerOpen(false)}
                style={{
                  background: 'var(--bg-card)',
                  border: '1px solid #cbd5e1',
                  padding: '0.35rem 0.85rem',
                  borderRadius: 6,
                  fontSize: '0.82rem',
                  cursor: 'pointer'
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* WhatsApp Message Logs Card */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span>📜</span> WhatsApp Delivery Logs & History
            </h3>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              Showing {logs.length} of {totalLogs} total logged messages
            </span>
          </div>

          {/* Filters */}
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <input
              type="text"
              placeholder="🔍 Search mobile or message..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                padding: '0.45rem 0.75rem',
                borderRadius: 6,
                border: '1px solid #cbd5e1',
                fontSize: '0.85rem',
                width: 220
              }}
            />

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{
                padding: '0.45rem 0.75rem',
                borderRadius: 6,
                border: '1px solid #cbd5e1',
                fontSize: '0.85rem',
                background: 'var(--bg-card)'
              }}
            >
              <option value="">All Statuses</option>
              <option value="SENT">Sent</option>
              <option value="FAILED">Failed</option>
              <option value="RETRIED">Retried (Archived)</option>
            </select>
          </div>
        </div>

        {/* Log Action Alert */}
        {logAlert && (
          <div
            style={{
              padding: '0.65rem 1rem',
              borderRadius: 6,
              fontSize: '0.86rem',
              fontWeight: 600,
              marginBottom: '1rem',
              background: logAlert.type === 'success' ? '#dcfce7' : '#fee2e2',
              color: logAlert.type === 'success' ? '#15803d' : '#b91c1c',
              border: logAlert.type === 'success' ? '1px solid #86efac' : '1px solid #fca5a5',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}
          >
            <span>{logAlert.text}</span>
            <button
              type="button"
              onClick={() => setLogAlert(null)}
              style={{
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                fontWeight: 700,
                color: 'inherit',
                fontSize: '1.1rem',
                lineHeight: 1,
                padding: '0 0.25rem'
              }}
              title="Dismiss"
            >
              ×
            </button>
          </div>
        )}

        {/* Good to know banner */}
        <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: '0.65rem 1rem', marginBottom: '1rem', fontSize: '0.84rem', color: '#166534', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span>ℹ️</span>
          <span><strong>Note:</strong> Delivery status and error details below refer to the <em>recipient's</em> phone number. Your sender device (<strong>+{statusData.source_number || 'Linked phone'}</strong>) is actively online and connected.</span>
        </div>

        {/* Logs Table */}
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ background: 'var(--bg-card-subtle)', borderBottom: '2px solid #e2e8f0', textAlign: 'left' }}>
                <th style={{ padding: '0.65rem 0.75rem', color: 'var(--text-secondary)', fontWeight: 700 }}>ID</th>
                <th style={{ padding: '0.65rem 0.75rem', color: 'var(--text-secondary)', fontWeight: 700 }}>Date & Time</th>
                <th style={{ padding: '0.65rem 0.75rem', color: 'var(--text-secondary)', fontWeight: 700 }}>Sender (Source)</th>
                <th style={{ padding: '0.65rem 0.75rem', color: 'var(--text-secondary)', fontWeight: 700 }}>Recipient (Destination)</th>
                <th style={{ padding: '0.65rem 0.75rem', color: 'var(--text-secondary)', fontWeight: 700 }}>Type</th>
                <th style={{ padding: '0.65rem 0.75rem', color: 'var(--text-secondary)', fontWeight: 700, minWidth: 240 }}>Message Content</th>
                <th style={{ padding: '0.65rem 0.75rem', color: 'var(--text-secondary)', fontWeight: 700 }}>Delivery Status</th>
                <th style={{ padding: '0.65rem 0.75rem', color: 'var(--text-secondary)', fontWeight: 700 }}>Recipient Status / Details</th>
                <th style={{ padding: '0.65rem 0.75rem', color: 'var(--text-secondary)', fontWeight: 700, textAlign: 'center' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {loadingLogs ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                    Loading message logs...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-light)' }}>
                    No WhatsApp message logs found.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} style={{ borderBottom: '1px solid #f1f5f9', background: 'var(--card-bg, #ffffff)' }}>
                    <td style={{ padding: '0.65rem 0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                      #{log.id}
                    </td>
                    <td style={{ padding: '0.65rem 0.75rem', whiteSpace: 'nowrap', color: 'var(--text-heading)' }}>
                      {new Date(log.entry_datetime).toLocaleString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit'
                      })}
                    </td>
                    <td style={{ padding: '0.65rem 0.75rem', fontFamily: 'monospace', fontWeight: 600, color: 'var(--text-secondary)' }}>
                      +{log.source_mobile || '-'}
                    </td>
                    <td style={{ padding: '0.65rem 0.75rem', fontFamily: 'monospace', fontWeight: 700, color: 'var(--text-heading)' }}>
                      +{log.dest_mobile}
                    </td>
                    <td style={{ padding: '0.65rem 0.75rem' }}>
                      <span style={{
                        fontSize: '0.75rem',
                        padding: '0.15rem 0.45rem',
                        borderRadius: 4,
                        background: 'var(--bg-card-subtle)',
                        color: 'var(--text-secondary)',
                        fontWeight: 600
                      }}>
                        {log.message_type}
                      </span>
                    </td>
                    <td style={{ padding: '0.65rem 0.75rem', color: 'var(--text-heading)', maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={log.message_text}>
                      {log.message_text || (log.media_url ? `[Image: ${log.media_url}]` : '-')}
                    </td>
                    <td style={{ padding: '0.65rem 0.75rem' }}>
                      {log.status === 'SENT' || log.status === 'DELIVERED' ? (
                        <span style={{
                          fontSize: '0.75rem',
                          background: '#dcfce7',
                          color: '#15803d',
                          border: '1px solid #86efac',
                          padding: '0.2rem 0.55rem',
                          borderRadius: 12,
                          fontWeight: 700
                        }}>
                          ✓ Sent
                        </span>
                      ) : log.is_retried ? (
                        <span style={{
                          fontSize: '0.75rem',
                          background: 'var(--bg-card-subtle)',
                          color: 'var(--text-secondary)',
                          border: '1px solid #cbd5e1',
                          padding: '0.2rem 0.55rem',
                          borderRadius: 12,
                          fontWeight: 700
                        }}>
                          🔄 Retried
                        </span>
                      ) : (
                        <span style={{
                          fontSize: '0.75rem',
                          background: '#fee2e2',
                          color: '#ef4444',
                          border: '1px solid #fca5a5',
                          padding: '0.2rem 0.55rem',
                          borderRadius: 12,
                          fontWeight: 700
                        }}>
                          ✕ Failed
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '0.65rem 0.75rem', fontSize: '0.78rem', maxWidth: 240, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={log.error_message || log.whatsapp_message_id}>
                      {log.error_message ? (
                        <span style={{ color: '#ef4444', fontWeight: 600 }}>⚠ {log.error_message}</span>
                      ) : (
                        <span style={{ fontFamily: 'monospace', color: '#16a34a' }}>ID: {log.whatsapp_message_id?.slice(0, 16)}...</span>
                      )}
                    </td>
                    <td style={{ padding: '0.65rem 0.75rem', textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: '0.35rem', justifyContent: 'center' }}>
                        {log.status === 'FAILED' && !log.is_retried && (
                          <button
                            type="button"
                            onClick={() => handleRetry(log.id)}
                            disabled={retryingId === log.id}
                            style={{
                              background: 'rgba(59,130,246,0.12)',
                              color: '#1d4ed8',
                              border: '1px solid #bfdbfe',
                              padding: '0.22rem 0.5rem',
                              borderRadius: 4,
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              cursor: retryingId === log.id ? 'not-allowed' : 'pointer'
                            }}
                            title="Retry sending message to this recipient"
                          >
                            {retryingId === log.id ? '...' : '🔄 Retry'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteLog(log.id)}
                          style={{
                            background: '#fff1f2',
                            color: '#be123c',
                            border: '1px solid #fecdd3',
                            padding: '0.22rem 0.45rem',
                            borderRadius: 4,
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                          title="Delete this log record"
                        >
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', paddingTop: '0.75rem', borderTop: '1px solid #e2e8f0', fontSize: '0.85rem' }}>
            <span style={{ color: 'var(--text-muted)' }}>
              Page {page} of {totalPages}
            </span>

            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                type="button"
                onClick={() => fetchLogs(page - 1)}
                disabled={page <= 1 || loadingLogs}
                style={{
                  background: 'var(--bg-card-subtle)',
                  border: '1px solid #cbd5e1',
                  padding: '0.35rem 0.75rem',
                  borderRadius: 6,
                  cursor: page <= 1 ? 'not-allowed' : 'pointer',
                  color: page <= 1 ? '#94a3b8' : '#334155',
                  fontWeight: 600
                }}
              >
                ◀ Previous
              </button>
              <button
                type="button"
                onClick={() => fetchLogs(page + 1)}
                disabled={page >= totalPages || loadingLogs}
                style={{
                  background: 'var(--bg-card-subtle)',
                  border: '1px solid #cbd5e1',
                  padding: '0.35rem 0.75rem',
                  borderRadius: 6,
                  cursor: page >= totalPages ? 'not-allowed' : 'pointer',
                  color: page >= totalPages ? '#94a3b8' : '#334155',
                  fontWeight: 600
                }}
              >
                Next ▶
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
