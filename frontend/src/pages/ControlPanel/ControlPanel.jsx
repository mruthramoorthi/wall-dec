import { useState, useEffect } from 'react';
import FloatingField from '../../components/FloatingField.jsx';
import { getSettings, updateSettings, testOrderNotification } from '../../api/settings.js';
import { AVAILABLE_FONTS, applyFontFamily, getActiveFont } from '../../utils/fontManager.js';
import { getActiveTheme, applyTheme } from '../../utils/themeManager.js';

export default function ControlPanel() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // Settings state
  const [billPrefix, setBillPrefix] = useState('');
  const [fontFamily, setFontFamily] = useState('Lexend');
  const [themeMode, setThemeMode] = useState(() => getActiveTheme());
  const [launcherMode, setLauncherMode] = useState(() => localStorage.getItem('app_launcher_mode') || 'default');
  const [showPreview, setShowPreview] = useState(false);

  // Order Notification & Dispatch state
  const [orderNotifyWhatsappEnabled, setOrderNotifyWhatsappEnabled] = useState(false);
  const [orderNotifyEmailEnabled, setOrderNotifyEmailEnabled] = useState(false);
  const [orderNotifyAdminPhones, setOrderNotifyAdminPhones] = useState('');
  const [orderNotifyAdminEmails, setOrderNotifyAdminEmails] = useState('');
  const [orderNotifyCustomerWhatsapp, setOrderNotifyCustomerWhatsapp] = useState(true);
  const [orderNotifyCustomerEmail, setOrderNotifyCustomerEmail] = useState(true);
  const [orderNotifyWhatsappTemplate, setOrderNotifyWhatsappTemplate] = useState('');
  const [orderNotifyEmailSubject, setOrderNotifyEmailSubject] = useState('');
  const [orderNotifyEmailTemplate, setOrderNotifyEmailTemplate] = useState('');
  const [serverDefaultTemplates, setServerDefaultTemplates] = useState({});

  // Notification UI & Test Dispatch state
  const [notificationTab, setNotificationTab] = useState('whatsapp'); // 'whatsapp' | 'email'
  const [testChannel, setTestChannel] = useState('whatsapp');
  const [testTarget, setTestTarget] = useState('');
  const [testingNotification, setTestingNotification] = useState(false);
  const [testFeedback, setTestFeedback] = useState(null);

  useEffect(() => {
    fetchSettings();
  }, []);

  async function fetchSettings() {
    try {
      setLoading(true);
      setError(null);
      const res = await getSettings();
      if (res && res.data) {
        setBillPrefix(res.data.bill_prefix ?? '');
        const serverFont = res.data.font_family || getActiveFont().id;
        setFontFamily(serverFont);
        applyFontFamily(serverFont);

        const serverTheme = res.data.theme_mode || getActiveTheme();
        setThemeMode(serverTheme);
        applyTheme(serverTheme);

        const serverLauncher = res.data.launcher_mode || 'default';
        setLauncherMode(serverLauncher);
        localStorage.setItem('app_launcher_mode', serverLauncher);

        // Populate Order Notification settings
        setOrderNotifyWhatsappEnabled(res.data.order_notify_whatsapp_enabled === 'true');
        setOrderNotifyEmailEnabled(res.data.order_notify_email_enabled === 'true');
        setOrderNotifyAdminPhones(res.data.order_notify_admin_phones || '');
        setOrderNotifyAdminEmails(res.data.order_notify_admin_emails || '');
        setOrderNotifyCustomerWhatsapp(res.data.order_notify_customer_whatsapp !== 'false');
        setOrderNotifyCustomerEmail(res.data.order_notify_customer_email !== 'false');
        setOrderNotifyWhatsappTemplate(res.data.order_notify_whatsapp_template || res.defaultTemplates?.whatsapp || '');
        setOrderNotifyEmailSubject(res.data.order_notify_email_subject || res.defaultTemplates?.emailSubject || '');
        setOrderNotifyEmailTemplate(res.data.order_notify_email_template || res.defaultTemplates?.emailBody || '');
        if (res.defaultTemplates) {
          setServerDefaultTemplates(res.defaultTemplates);
        }
        if (res.data.order_notify_admin_phones) {
          setTestTarget(res.data.order_notify_admin_phones.split(',')[0].trim());
        }
      }
    } catch (err) {
      setError(err.message || 'Failed to load control panel settings.');
      // Fallbacks
      setFontFamily(getActiveFont().id);
      setThemeMode(getActiveTheme());
    } finally {
      setLoading(false);
    }
  }

  function handleFontSelect(fontId) {
    setFontFamily(fontId);
    applyFontFamily(fontId);
  }

  function handleThemeSelect(selectedTheme) {
    setThemeMode(selectedTheme);
    applyTheme(selectedTheme);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      setSaving(true);
      setError(null);
      setSuccess(null);

      const res = await updateSettings({
        bill_prefix: billPrefix,
        font_family: fontFamily,
        theme_mode: themeMode,
        launcher_mode: launcherMode,
        order_notify_whatsapp_enabled: String(orderNotifyWhatsappEnabled),
        order_notify_email_enabled: String(orderNotifyEmailEnabled),
        order_notify_admin_phones: orderNotifyAdminPhones,
        order_notify_admin_emails: orderNotifyAdminEmails,
        order_notify_customer_whatsapp: String(orderNotifyCustomerWhatsapp),
        order_notify_customer_email: String(orderNotifyCustomerEmail),
        order_notify_whatsapp_template: orderNotifyWhatsappTemplate,
        order_notify_email_subject: orderNotifyEmailSubject,
        order_notify_email_template: orderNotifyEmailTemplate
      });

      if (res && res.data) {
        setBillPrefix(res.data.bill_prefix ?? '');
        if (res.data.font_family) {
          setFontFamily(res.data.font_family);
          applyFontFamily(res.data.font_family);
        }
        if (res.data.theme_mode) {
          setThemeMode(res.data.theme_mode);
          applyTheme(res.data.theme_mode);
        }
        if (res.data.launcher_mode) {
          setLauncherMode(res.data.launcher_mode);
          localStorage.setItem('app_launcher_mode', res.data.launcher_mode);
          window.dispatchEvent(
            new CustomEvent('app_launcher_mode_changed', {
              detail: { launcher_mode: res.data.launcher_mode }
            })
          );
        }
      }
      setSuccess('Settings saved successfully! Launcher mode, theme, font family, and invoice formatting updated.');
      setTimeout(() => setSuccess(null), 5000);
    } catch (err) {
      setError(err.message || 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  }

  // Calculate live preview bill number
  const sampleBillNum = '0037';
  const trimmedPrefix = billPrefix.trim();
  const previewInvoiceNo = trimmedPrefix ? `${trimmedPrefix}${sampleBillNum}` : sampleBillNum;

  const currentFontObj =
    AVAILABLE_FONTS.find((f) => f.id.toLowerCase() === fontFamily.toLowerCase()) ||
    AVAILABLE_FONTS[0];

  const isDark = themeMode === 'dark';

  // Sample data for notification live preview
  const sampleData = {
    '{order_number}': 'ORD-20260924-1024',
    '{order_date}': new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
    '{customer_name}': 'Rudra Moorthi',
    '{customer_phone}': '+91 97515 74228',
    '{customer_email}': 'customer@example.com',
    '{shipping_address}': '100 Avinashi Road, Peelamedu, Coimbatore, Tamil Nadu - 641004',
    '{items_summary}': '  • Design #11258 (Qty: 2) - ₹1,440.00\n  • Design #10420 (Qty: 1) - ₹850.00',
    '{items_table}': `<table style="width: 100%; border-collapse: collapse; font-size: 13px;">
      <thead><tr style="border-bottom: 2px solid #cbd5e1; color: #475569; text-transform: uppercase;"><th style="text-align: left; padding: 6px;">Panel Design</th><th style="padding: 6px; text-align: center;">Qty</th><th style="padding: 6px; text-align: right;">Rate</th><th style="padding: 6px; text-align: right;">Total</th></tr></thead>
      <tbody>
        <tr style="border-bottom: 1px solid #e2e8f0;"><td style="padding: 8px 6px; font-weight: 600;">Design #11258</td><td style="padding: 8px 6px; text-align: center;">2</td><td style="padding: 8px 6px; text-align: right;">₹720.00</td><td style="padding: 8px 6px; text-align: right; font-weight: 700;">₹1,440.00</td></tr>
        <tr style="border-bottom: 1px solid #e2e8f0;"><td style="padding: 8px 6px; font-weight: 600;">Design #10420</td><td style="padding: 8px 6px; text-align: center;">1</td><td style="padding: 8px 6px; text-align: right;">₹850.00</td><td style="padding: 8px 6px; text-align: right; font-weight: 700;">₹850.00</td></tr>
      </tbody>
    </table>`,
    '{total_amount}': '2,290.00',
    '{shipping_cost}': '0.00',
    '{discount_amount}': '0.00',
    '{payment_method}': 'Online / Advance (Paid)',
    '{tracking_url}': 'http://localhost:5173/track-orders',
    '{company_name}': 'WALLDEC Luxury Decor',
    '{company_phone}': '+91 97515 74228',
    '{company_email}': 'orders@walldec.com',
    '{company_address}': 'Coimbatore, Tamil Nadu'
  };

  const renderSamplePreview = (templateStr) => {
    if (!templateStr) return '';
    let rendered = templateStr;
    Object.entries(sampleData).forEach(([key, val]) => {
      rendered = rendered.split(key).join(val);
    });
    return rendered;
  };

  const AVAILABLE_PLACEHOLDERS = [
    { tag: '{order_number}', label: 'Order #' },
    { tag: '{customer_name}', label: 'Customer Name' },
    { tag: '{customer_phone}', label: 'Customer Phone' },
    { tag: '{customer_email}', label: 'Customer Email' },
    { tag: '{total_amount}', label: 'Total Amount' },
    { tag: '{payment_method}', label: 'Payment Mode' },
    { tag: '{shipping_address}', label: 'Delivery Address' },
    { tag: '{items_summary}', label: 'Items Summary' },
    { tag: '{items_table}', label: 'Items Table' },
    { tag: '{tracking_url}', label: 'Tracking URL' },
    { tag: '{order_date}', label: 'Order Date' },
    { tag: '{company_name}', label: 'Company Name' },
    { tag: '{company_phone}', label: 'Company Phone' }
  ];

  const handleInsertPlaceholder = (tag, targetType) => {
    if (targetType === 'whatsapp') {
      setOrderNotifyWhatsappTemplate((prev) => (prev ? `${prev} ${tag}` : tag));
    } else if (targetType === 'email_subject') {
      setOrderNotifyEmailSubject((prev) => (prev ? `${prev} ${tag}` : tag));
    } else if (targetType === 'email_body') {
      setOrderNotifyEmailTemplate((prev) => (prev ? `${prev} ${tag}` : tag));
    }
  };

  const handleResetTemplate = (type) => {
    if (type === 'whatsapp' && serverDefaultTemplates.whatsapp) {
      if (window.confirm('Reset WhatsApp message template back to standard default?')) {
        setOrderNotifyWhatsappTemplate(serverDefaultTemplates.whatsapp);
      }
    } else if (type === 'email_subject' && serverDefaultTemplates.emailSubject) {
      setOrderNotifyEmailSubject(serverDefaultTemplates.emailSubject);
    } else if (type === 'email_body' && serverDefaultTemplates.emailBody) {
      if (window.confirm('Reset Email HTML template back to standard default?')) {
        setOrderNotifyEmailTemplate(serverDefaultTemplates.emailBody);
      }
    }
  };

  const handleTestDispatch = async () => {
    if (!testTarget.trim()) {
      setTestFeedback({ success: false, message: `Please enter a recipient ${testChannel === 'whatsapp' ? 'phone number' : 'email address'} for the test.` });
      return;
    }
    setTestingNotification(true);
    setTestFeedback(null);
    try {
      const res = await testOrderNotification({
        channel: testChannel,
        target: testTarget.trim(),
        customWhatsappTemplate: orderNotifyWhatsappTemplate,
        customEmailSubject: orderNotifyEmailSubject,
        customEmailTemplate: orderNotifyEmailTemplate
      });
      setTestFeedback({ success: true, message: res.message || `Test ${testChannel.toUpperCase()} notification sent successfully!` });
    } catch (err) {
      setTestFeedback({ success: false, message: err.message || `Failed to send test ${testChannel} notification.` });
    } finally {
      setTestingNotification(false);
    }
  };

  return (
    <div style={{ maxWidth: 980, margin: '0 auto', padding: '1.25rem' }}>
      {/* Page Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '1.5rem',
          flexWrap: 'wrap',
          gap: '0.75rem'
        }}
      >
        <div>
          <h2
            style={{
              margin: 0,
              fontSize: '1.6rem',
              fontWeight: 800,
              color: 'var(--text-heading)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.55rem'
            }}
          >
            <span>⚙️</span>
            <span>Settings & Control Panel</span>
          </h2>
          <p style={{ margin: '0.35rem 0 0', color: 'var(--text-muted)', fontSize: '0.92rem' }}>
            System configuration, theme appearance (Light / Dark), font typography, and invoice formatting
          </p>
        </div>
      </div>

      {/* Notifications */}
      {error && (
        <div
          style={{
            background: 'rgba(239, 68, 68, 0.12)',
            border: '1px solid rgba(239, 68, 68, 0.35)',
            color: '#f87171',
            padding: '0.75rem 1rem',
            borderRadius: 8,
            marginBottom: '1rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '0.88rem'
          }}
        >
          <span>⚠ {error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            style={{
              background: 'none',
              border: 'none',
              color: '#f87171',
              cursor: 'pointer',
              fontWeight: 700
            }}
          >
            ✕
          </button>
        </div>
      )}

      {success && (
        <div
          style={{
            background: 'rgba(34, 197, 94, 0.12)',
            border: '1px solid rgba(34, 197, 94, 0.35)',
            color: '#4ade80',
            padding: '0.75rem 1rem',
            borderRadius: 8,
            marginBottom: '1rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '0.88rem'
          }}
        >
          <span>✓ {success}</span>
          <button
            type="button"
            onClick={() => setSuccess(null)}
            style={{
              background: 'none',
              border: 'none',
              color: '#4ade80',
              cursor: 'pointer',
              fontWeight: 700
            }}
          >
            ✕
          </button>
        </div>
      )}

      {loading ? (
        <div className="card" style={{ padding: '3rem 2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          <div
            style={{
              width: 38,
              height: 38,
              border: '3.5px solid var(--border-card)',
              borderTopColor: 'var(--accent-primary)',
              borderRadius: '50%',
              margin: '0 auto 0.75rem',
              animation: 'spin 0.7s linear infinite'
            }}
          />
          <span style={{ fontWeight: 600 }}>Loading control panel settings...</span>
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          {/* Card 1: Theme & Appearance (Light / Dark Theme) */}
          <div
            className="card"
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border-card)',
              borderRadius: 12,
              padding: '1.5rem',
              boxShadow: 'var(--card-shadow)',
              marginBottom: '1.5rem',
              transition: 'background-color 0.2s ease, border-color 0.2s ease'
            }}
          >
            <div style={{ marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                <h3
                  style={{
                    margin: 0,
                    fontSize: '1.18rem',
                    fontWeight: 800,
                    color: 'var(--text-heading)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}
                >
                  <span>🎨</span>
                  <span>ERP Theme Mode (Light / Dark Mode)</span>
                </h3>
                <span
                  style={{
                    fontSize: '0.8rem',
                    background: isDark ? 'rgba(56, 189, 248, 0.15)' : 'rgba(37, 99, 235, 0.1)',
                    color: isDark ? '#38bdf8' : '#2563eb',
                    border: `1px solid ${isDark ? 'rgba(56, 189, 248, 0.35)' : 'rgba(37, 99, 235, 0.25)'}`,
                    padding: '0.22rem 0.75rem',
                    borderRadius: 999,
                    fontWeight: 700
                  }}
                >
                  Active: {isDark ? '🌙 Dark Mode' : '☀️ Light Mode'}
                </span>
              </div>
              <p style={{ margin: '0.35rem 0 0', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                Choose your display appearance. The <strong>Dark Mode</strong> is styled in the deep space navy aesthetic (<code>#0b1120</code>) with high-contrast glowing accents as used in the customer advance tracker.
              </p>
            </div>

            {/* Theme Selector Cards */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                gap: '1rem',
                marginBottom: '0.75rem'
              }}
            >
              {/* Light Theme Card Option */}
              <div
                onClick={() => handleThemeSelect('light')}
                style={{
                  border: !isDark ? '2.5px solid #2563eb' : '1.5px solid rgba(255, 255, 255, 0.12)',
                  borderRadius: 12,
                  padding: '1.2rem',
                  background: !isDark ? '#eff6ff' : '#0f172a',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  boxShadow: !isDark ? '0 4px 14px rgba(37, 99, 235, 0.18)' : 'none',
                  position: 'relative'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.6rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ fontSize: '1.35rem' }}>☀️</span>
                    <span style={{ fontSize: '1.05rem', fontWeight: 800, color: !isDark ? '#1d4ed8' : '#f8fafc' }}>
                      Light Theme
                    </span>
                  </div>
                  <div
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: '50%',
                      border: !isDark ? '2px solid #2563eb' : '2px solid #64748b',
                      background: !isDark ? '#2563eb' : 'transparent',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#fff',
                      fontSize: '0.75rem',
                      fontWeight: 800
                    }}
                  >
                    {!isDark ? '✓' : ''}
                  </div>
                </div>

                <p style={{ margin: '0 0 0.85rem', fontSize: '0.84rem', color: !isDark ? '#334155' : '#94a3b8', lineHeight: 1.45 }}>
                  Clean, crisp interface with pure white cards, soft slate backgrounds, and sharp corporate contrast.
                </p>

                {/* Light Mode Miniature UI Preview */}
                <div
                  style={{
                    background: 'var(--bg-card-subtle)',
                    borderRadius: 8,
                    padding: '0.75rem',
                    border: '1px solid #e2e8f0',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.5rem'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-heading)' }}>Invoice #0037</span>
                    <span style={{ fontSize: '0.7rem', background: '#dbeafe', color: '#1e40af', padding: '0.15rem 0.45rem', borderRadius: 4, fontWeight: 700 }}>
                      Paid
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Billing Total</span>
                    <span style={{ fontSize: '0.95rem', fontWeight: 800, color: '#2563eb' }}>₹42,600.00</span>
                  </div>
                </div>
              </div>

              {/* Dark Theme Card Option (Track-Advances Style) */}
              <div
                onClick={() => handleThemeSelect('dark')}
                style={{
                  border: isDark ? '2.5px solid #38bdf8' : '1.5px solid #cbd5e1',
                  borderRadius: 12,
                  padding: '1.2rem',
                  background: isDark ? 'rgba(30, 41, 59, 0.75)' : '#ffffff',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  boxShadow: isDark ? '0 4px 18px rgba(56, 189, 248, 0.25)' : 'none',
                  position: 'relative'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.6rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ fontSize: '1.35rem' }}>🌙</span>
                    <span style={{ fontSize: '1.05rem', fontWeight: 800, color: isDark ? '#38bdf8' : '#0f172a' }}>
                      Dark Theme
                    </span>
                    <span
                      style={{
                        fontSize: '0.68rem',
                        background: 'rgba(56, 189, 248, 0.18)',
                        color: '#38bdf8',
                        border: '1px solid rgba(56, 189, 248, 0.4)',
                        padding: '0.15rem 0.45rem',
                        borderRadius: 4,
                        fontWeight: 700
                      }}
                    >
                      #0b1120 Space Slate
                    </span>
                  </div>
                  <div
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: '50%',
                      border: isDark ? '2px solid #38bdf8' : '2px solid #cbd5e1',
                      background: isDark ? '#38bdf8' : 'transparent',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#0b1120',
                      fontSize: '0.75rem',
                      fontWeight: 900
                    }}
                  >
                    {isDark ? '✓' : ''}
                  </div>
                </div>

                <p style={{ margin: '0 0 0.85rem', fontSize: '0.84rem', color: isDark ? '#cbd5e1' : '#64748b', lineHeight: 1.45 }}>
                  Deep navy-slate background (<code>#0b1120</code>), glassmorphism cards, glowing cyan numbers, and eye comfort.
                </p>

                {/* Dark Mode Miniature UI Preview */}
                <div
                  style={{
                    background: '#0b1120',
                    borderRadius: 8,
                    padding: '0.75rem',
                    border: '1px solid rgba(255, 255, 255, 0.12)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.5rem'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#f8fafc' }}>Advance #PB-1001</span>
                    <span style={{ fontSize: '0.7rem', background: 'rgba(74, 222, 128, 0.2)', color: '#4ade80', border: '1px solid rgba(74, 222, 128, 0.35)', padding: '0.15rem 0.45rem', borderRadius: 4, fontWeight: 700 }}>
                      Active
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-light)' }}>Available Balance</span>
                    <span style={{ fontSize: '0.95rem', fontWeight: 900, color: '#38bdf8' }}>₹42,600.00</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Card: Navigation Launcher Setup (Default vs Search Basis) */}
          <div
            className="card"
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border-card)',
              borderRadius: 12,
              padding: '1.5rem',
              boxShadow: 'var(--card-shadow)',
              marginBottom: '1.5rem',
              transition: 'background-color 0.2s ease, border-color 0.2s ease'
            }}
          >
            <div style={{ marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                <h3
                  style={{
                    margin: 0,
                    fontSize: '1.18rem',
                    fontWeight: 800,
                    color: 'var(--text-heading)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}
                >
                  <span>🚀</span>
                  <span>Navigation Launcher Setup</span>
                </h3>
                <span
                  style={{
                    fontSize: '0.8rem',
                    background: launcherMode === 'app_drawer' ? 'rgba(168, 85, 247, 0.15)' : launcherMode === 'search_basis' ? 'rgba(56, 189, 248, 0.15)' : 'rgba(37, 99, 235, 0.1)',
                    color: launcherMode === 'app_drawer' ? '#c084fc' : launcherMode === 'search_basis' ? '#38bdf8' : '#2563eb',
                    border: `1px solid ${launcherMode === 'app_drawer' ? 'rgba(168, 85, 247, 0.35)' : launcherMode === 'search_basis' ? 'rgba(56, 189, 248, 0.35)' : 'rgba(37, 99, 235, 0.25)'}`,
                    padding: '0.22rem 0.75rem',
                    borderRadius: 999,
                    fontWeight: 700
                  }}
                >
                  Active: {launcherMode === 'app_drawer' ? '📱 App Drawer (9-Dots Grid)' : launcherMode === 'search_basis' ? '⚡ Search Basis Launcher' : '📋 Default Launcher'}
                </span>
              </div>
              <p style={{ margin: '0.35rem 0 0', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                Select your preferred launcher interface. <strong>Default Launcher</strong> displays all menus on the left sidebar. <strong>Search Basis Launcher</strong> sorts screens in A-Z order with recent and frequent tracking. <strong>App Drawer Launcher</strong> removes the sidebar for full-width layout, adds a top navigation bar, and provides a bottom 9-dots button opening an Android-style app grid with top search.
              </p>
            </div>

            {/* Select Dropdown */}
            <div style={{ marginBottom: '1.25rem' }}>
              <label
                htmlFor="launcherModeSelect"
                style={{
                  display: 'block',
                  fontWeight: 700,
                  fontSize: '0.92rem',
                  color: 'var(--text-secondary)',
                  marginBottom: '0.4rem'
                }}
              >
                Choose Navigation Launcher:
              </label>
              <select
                id="launcherModeSelect"
                value={launcherMode}
                onChange={(e) => setLauncherMode(e.target.value)}
                style={{
                  width: '100%',
                  maxWidth: 480,
                  padding: '0.7rem 0.95rem',
                  fontSize: '0.96rem',
                  fontWeight: 600,
                  borderRadius: 8,
                  border: '1.5px solid var(--border-input)',
                  background: 'var(--bg-input)',
                  color: 'var(--text-main)',
                  cursor: 'pointer',
                  outline: 'none'
                }}
              >
                <option value="default">Default Launcher (Left Side All Menu Shown)</option>
                <option value="search_basis">Search Basis Launcher (Alphabetical A-Z, Recents, Frequent & Smart Search)</option>
                <option value="app_drawer">App Drawer Launcher (Full Width, Top Bar & Bottom 9-Dots Grid)</option>
              </select>
            </div>

            {/* Interactive Visual Comparison Cards */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                gap: '1rem'
              }}
            >
              {/* Option 1: Default Launcher Card */}
              <div
                onClick={() => setLauncherMode('default')}
                style={{
                  border: launcherMode === 'default' ? '2.5px solid #2563eb' : '1.5px solid var(--border-card)',
                  borderRadius: 12,
                  padding: '1.2rem',
                  background: launcherMode === 'default' ? (isDark ? 'rgba(37, 99, 235, 0.12)' : '#eff6ff') : 'var(--bg-card-subtle)',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  boxShadow: launcherMode === 'default' ? '0 4px 14px rgba(37, 99, 235, 0.18)' : 'none',
                  position: 'relative'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.6rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ fontSize: '1.3rem' }}>📋</span>
                    <span style={{ fontSize: '1.02rem', fontWeight: 800, color: launcherMode === 'default' ? 'var(--accent-sky)' : 'var(--text-heading)' }}>
                      Default Launcher
                    </span>
                  </div>
                  <div
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: '50%',
                      border: launcherMode === 'default' ? '6px solid #2563eb' : '2px solid var(--border-input)',
                      background: 'var(--bg-card)'
                    }}
                  />
                </div>
                <p style={{ margin: '0 0 0.75rem', fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                  Standard left sidebar listing all accessible screens in display order.
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                  <span style={{ fontSize: '0.72rem', padding: '0.2rem 0.5rem', background: 'var(--bg-card)', borderRadius: 4, border: '1px solid var(--border-card)' }}>
                    ✓ Full Sidebar Menu
                  </span>
                  <span style={{ fontSize: '0.72rem', padding: '0.2rem 0.5rem', background: 'var(--bg-card)', borderRadius: 4, border: '1px solid var(--border-card)' }}>
                    ✓ Persistent Left List
                  </span>
                </div>
              </div>

              {/* Option 2: Search Basis Launcher Card */}
              <div
                onClick={() => setLauncherMode('search_basis')}
                style={{
                  border: launcherMode === 'search_basis' ? '2.5px solid #2563eb' : '1.5px solid var(--border-card)',
                  borderRadius: 12,
                  padding: '1.2rem',
                  background: launcherMode === 'search_basis' ? (isDark ? 'rgba(37, 99, 235, 0.12)' : '#eff6ff') : 'var(--bg-card-subtle)',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  boxShadow: launcherMode === 'search_basis' ? '0 4px 14px rgba(37, 99, 235, 0.18)' : 'none',
                  position: 'relative'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.6rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ fontSize: '1.3rem' }}>⚡</span>
                    <span style={{ fontSize: '1.02rem', fontWeight: 800, color: launcherMode === 'search_basis' ? 'var(--accent-sky)' : 'var(--text-heading)' }}>
                      Search Basis Launcher
                    </span>
                  </div>
                  <div
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: '50%',
                      border: launcherMode === 'search_basis' ? '6px solid #2563eb' : '2px solid var(--border-input)',
                      background: 'var(--bg-card)'
                    }}
                  />
                </div>
                <p style={{ margin: '0 0 0.75rem', fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                  A-Z screens, recent and frequently used pages with smart fuzzy search.
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                  <span style={{ fontSize: '0.72rem', padding: '0.2rem 0.5rem', background: 'var(--bg-card)', borderRadius: 4, border: '1px solid var(--border-card)' }}>
                    🔤 Alphabetical A-Z
                  </span>
                  <span style={{ fontSize: '0.72rem', padding: '0.2rem 0.5rem', background: 'var(--bg-card)', borderRadius: 4, border: '1px solid var(--border-card)' }}>
                    🕒 Recents &amp; Frequent
                  </span>
                </div>
              </div>

              {/* Option 3: App Drawer (9-Dots Grid) Card */}
              <div
                onClick={() => setLauncherMode('app_drawer')}
                style={{
                  border: launcherMode === 'app_drawer' ? '2.5px solid #a855f7' : '1.5px solid var(--border-card)',
                  borderRadius: 12,
                  padding: '1.2rem',
                  background: launcherMode === 'app_drawer' ? (isDark ? 'rgba(168, 85, 247, 0.12)' : '#faf5ff') : 'var(--bg-card-subtle)',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  boxShadow: launcherMode === 'app_drawer' ? '0 4px 14px rgba(168, 85, 247, 0.22)' : 'none',
                  position: 'relative'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.6rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ fontSize: '1.3rem' }}>📱</span>
                    <span style={{ fontSize: '1.02rem', fontWeight: 800, color: launcherMode === 'app_drawer' ? '#a855f7' : 'var(--text-heading)' }}>
                      App Drawer (9-Dots)
                    </span>
                  </div>
                  <div
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: '50%',
                      border: launcherMode === 'app_drawer' ? '6px solid #a855f7' : '2px solid var(--border-input)',
                      background: 'var(--bg-card)'
                    }}
                  />
                </div>
                <p style={{ margin: '0 0 0.75rem', fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                  No sidebar (100% full width). Top bar with profile details &amp; bottom 9-dots button opening an Android-style app grid.
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                  <span style={{ fontSize: '0.72rem', padding: '0.2rem 0.5rem', background: 'var(--bg-card)', borderRadius: 4, border: '1px solid var(--border-card)' }}>
                    🖥️ 100% Full Width
                  </span>
                  <span style={{ fontSize: '0.72rem', padding: '0.2rem 0.5rem', background: 'var(--bg-card)', borderRadius: 4, border: '1px solid var(--border-card)' }}>
                    ⠿ 9-Dots Bottom Drawer
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Card 2: Typography & Global Font Family (10 Options) */}
          <div
            className="card"
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border-card)',
              borderRadius: 12,
              padding: '1.5rem',
              boxShadow: 'var(--card-shadow)',
              marginBottom: '1.5rem',
              transition: 'background-color 0.2s ease, border-color 0.2s ease'
            }}
          >
            <div style={{ marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                <h3
                  style={{
                    margin: 0,
                    fontSize: '1.18rem',
                    fontWeight: 800,
                    color: 'var(--text-heading)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}
                >
                  <span>🔤</span>
                  <span>ERP Global Font Family (10 Options)</span>
                </h3>
                <span
                  style={{
                    fontSize: '0.8rem',
                    background: 'rgba(37, 99, 235, 0.12)',
                    color: 'var(--accent-sky)',
                    border: '1px solid rgba(37, 99, 235, 0.25)',
                    padding: '0.22rem 0.75rem',
                    borderRadius: 999,
                    fontWeight: 700
                  }}
                >
                  Current: {currentFontObj.name}
                </span>
              </div>
              <p style={{ margin: '0.35rem 0 0', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                Choose a font family to apply across the entire ERP system — including dashboards, forms, tables, buttons, and navigation.
              </p>
            </div>

            {/* Font Selector & Preview Toggle Row */}
            <div style={{ marginBottom: '1.25rem' }}>
              <label
                htmlFor="fontSelectDropdown"
                style={{
                  display: 'block',
                  fontWeight: 700,
                  fontSize: '0.88rem',
                  color: 'var(--text-secondary)',
                  marginBottom: '0.35rem'
                }}
              >
                Select Font Family:
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                <select
                  id="fontSelectDropdown"
                  value={fontFamily}
                  onChange={(e) => handleFontSelect(e.target.value)}
                  style={{
                    flex: '1 1 320px',
                    maxWidth: 480,
                    padding: '0.65rem 0.9rem',
                    fontSize: '0.95rem',
                    fontWeight: 600,
                    borderRadius: 8,
                    border: '1.5px solid var(--border-input)',
                    background: 'var(--bg-input)',
                    color: 'var(--text-main)',
                    cursor: 'pointer',
                    outline: 'none'
                  }}
                >
                  {AVAILABLE_FONTS.map((font) => (
                    <option key={font.id} value={font.id}>
                      {font.name} {font.badge ? `(${font.badge})` : ''} - {font.category}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => setShowPreview((prev) => !prev)}
                  style={{
                    background: showPreview ? 'var(--accent-primary)' : 'var(--bg-card-subtle)',
                    color: showPreview ? '#ffffff' : 'var(--text-secondary)',
                    border: `1.5px solid ${showPreview ? 'var(--accent-primary)' : 'var(--border-card)'}`,
                    borderRadius: 8,
                    padding: '0.65rem 1.25rem',
                    fontSize: '0.9rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    transition: 'all 0.2s ease',
                    boxShadow: showPreview ? '0 2px 8px rgba(37,99,235,0.3)' : 'none'
                  }}
                  title={showPreview ? 'Hide font example cards' : 'Show all 10 font preview cards and samples'}
                >
                  <span>{showPreview ? '✕' : '👁️'}</span>
                  <span>{showPreview ? 'Hide Example Fonts' : 'Preview Example Fonts (10)'}</span>
                </button>
              </div>

              {/* Compact active font sample indicator when preview is hidden */}
              {!showPreview && (
                <div
                  style={{
                    marginTop: '0.75rem',
                    padding: '0.65rem 0.9rem',
                    background: 'var(--bg-card-subtle)',
                    borderRadius: 8,
                    border: '1px solid var(--border-card)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '0.5rem',
                    fontSize: '0.86rem'
                  }}
                >
                  <div>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginRight: '0.5rem', fontWeight: 600 }}>
                      Active Font:
                    </span>
                    <span
                      style={{
                        fontFamily: currentFontObj.cssFamily,
                        fontWeight: 700,
                        color: 'var(--text-heading)',
                        fontSize: '0.92rem'
                      }}
                    >
                      {currentFontObj.name} — Sample: 1234567890 Qty: 450 Net: ₹1,85,420.00
                    </span>
                  </div>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>
                    Click <strong>"Preview Example Fonts (10)"</strong> to expand and compare all font styles
                  </span>
                </div>
              )}
            </div>

            {/* Visual 10-Font Cards Grid & Live Component Preview — ONLY shown when showPreview is true */}
            {showPreview && (
              <>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '0.75rem',
                    paddingTop: '0.5rem',
                    borderTop: '1px solid var(--border-card)'
                  }}
                >
                  <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
                    Click any card below to preview and select:
                  </span>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    10 Available Font Families
                  </span>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                    gap: '0.85rem',
                    marginBottom: '1.5rem'
                  }}
                >
                  {AVAILABLE_FONTS.map((font) => {
                    const isSelected = fontFamily.toLowerCase() === font.id.toLowerCase();
                    const isLexend = font.id === 'Lexend';

                    return (
                      <div
                        key={font.id}
                        onClick={() => handleFontSelect(font.id)}
                        style={{
                          border: isSelected
                            ? '2px solid var(--accent-primary)'
                            : isLexend
                            ? '1.5px solid var(--accent-sky)'
                            : '1.5px solid var(--border-card)',
                          borderRadius: 10,
                          padding: '0.9rem 1rem',
                          background: isSelected
                            ? 'rgba(37, 99, 235, 0.12)'
                            : isLexend
                            ? 'rgba(56, 189, 248, 0.06)'
                            : 'var(--bg-card)',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                          boxShadow: isSelected ? '0 3px 10px rgba(37,99,235,0.18)' : 'none',
                          position: 'relative'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                            <span
                              style={{
                                fontFamily: font.cssFamily,
                                fontSize: '1.1rem',
                                fontWeight: 700,
                                color: isSelected ? 'var(--accent-sky)' : 'var(--text-heading)'
                              }}
                            >
                              {font.name}
                            </span>
                            {font.badge && (
                              <span
                                style={{
                                  fontSize: '0.7rem',
                                  background: 'rgba(251, 191, 36, 0.15)',
                                  color: '#fbbf24',
                                  border: '1px solid rgba(251, 191, 36, 0.35)',
                                  padding: '0.15rem 0.45rem',
                                  borderRadius: 4,
                                  fontWeight: 700
                                }}
                              >
                                {font.badge}
                              </span>
                            )}
                          </div>
                          <div
                            style={{
                              width: 20,
                              height: 20,
                              borderRadius: '50%',
                              border: isSelected ? '2px solid var(--accent-primary)' : '2px solid var(--border-input)',
                              background: isSelected ? 'var(--accent-primary)' : 'transparent',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: '#fff',
                              fontSize: '0.7rem',
                              fontWeight: 800
                            }}
                          >
                            {isSelected ? '✓' : ''}
                          </div>
                        </div>

                        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '0.5rem', fontWeight: 500 }}>
                          {font.category}
                        </div>

                        <div
                          style={{
                            fontFamily: font.cssFamily,
                            fontSize: '0.86rem',
                            color: isSelected ? 'var(--accent-sky)' : 'var(--text-main)',
                            background: 'var(--bg-card-subtle)',
                            padding: '0.5rem 0.65rem',
                            borderRadius: 6,
                            border: '1px solid var(--border-card)',
                            lineHeight: 1.4
                          }}
                        >
                          {font.sampleText}
                        </div>

                        <div style={{ fontSize: '0.74rem', color: 'var(--text-light)', marginTop: '0.4rem' }}>
                          {font.description}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Live Typography Preview in Active Font */}
                <div
                  style={{
                    background: 'var(--bg-card-subtle)',
                    border: '1.5px dashed var(--border-input)',
                    borderRadius: 10,
                    padding: '1.25rem',
                    fontFamily: currentFontObj.cssFamily
                  }}
                >
                  <div
                    style={{
                      fontSize: '0.76rem',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                      color: 'var(--text-muted)',
                      fontWeight: 700,
                      marginBottom: '0.75rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between'
                    }}
                  >
                    <span>Live ERP Component Preview ({currentFontObj.name})</span>
                    <span style={{ color: 'var(--accent-sky)', textTransform: 'none', fontWeight: 600 }}>
                      Active Font: {currentFontObj.name}
                    </span>
                  </div>

                  {/* Sample ERP elements preview */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
                    <div style={{ background: 'var(--bg-card)', padding: '0.75rem', borderRadius: 8, border: '1px solid var(--border-card)' }}>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>Sample Card Header</div>
                      <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--accent-sky)', margin: '0.2rem 0' }}>₹ 2,45,800.00</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--accent-emerald)', fontWeight: 600 }}>+12.4% Net Billing This Month</div>
                    </div>

                    <div style={{ background: 'var(--bg-card)', padding: '0.75rem', borderRadius: 8, border: '1px solid var(--border-card)' }}>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>Sample Item Inward</div>
                      <div style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-heading)', margin: '0.2rem 0' }}>Glossy Marble 12x18</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Stock: <strong>450 Boxes</strong> | Rack A-12</div>
                    </div>

                    <div style={{ background: 'var(--bg-card)', padding: '0.75rem', borderRadius: 8, border: '1px solid var(--border-card)' }}>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>Sample Buttons & Badges</div>
                      <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.35rem', flexWrap: 'wrap' }}>
                        <span style={{ background: 'rgba(37, 99, 235, 0.2)', color: 'var(--accent-sky)', padding: '0.2rem 0.5rem', borderRadius: 4, fontSize: '0.75rem', fontWeight: 700 }}>
                          BILL-PAID
                        </span>
                        <span style={{ background: 'rgba(74, 222, 128, 0.2)', color: 'var(--accent-emerald)', padding: '0.2rem 0.5rem', borderRadius: 4, fontSize: '0.75rem', fontWeight: 700 }}>
                          IN STOCK
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Sample Mini Table */}
                  <table style={{ width: '100%', borderCollapse: 'collapse', background: 'var(--bg-card)', borderRadius: 6, overflow: 'hidden', border: '1px solid var(--border-card)', fontSize: '0.85rem' }}>
                    <thead>
                      <tr style={{ background: 'var(--table-head-bg)', textAlign: 'left', color: 'var(--text-secondary)', fontWeight: 600 }}>
                        <th style={{ padding: '0.5rem 0.75rem', borderBottom: '1px solid var(--border-card)' }}>Invoice #</th>
                        <th style={{ padding: '0.5rem 0.75rem', borderBottom: '1px solid var(--border-card)' }}>Customer</th>
                        <th style={{ padding: '0.5rem 0.75rem', borderBottom: '1px solid var(--border-card)' }}>Qty</th>
                        <th style={{ padding: '0.5rem 0.75rem', borderBottom: '1px solid var(--border-card)', textAlign: 'right' }}>Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td style={{ padding: '0.5rem 0.75rem', borderBottom: '1px solid var(--border-subtle)', fontWeight: 600, color: 'var(--accent-sky)' }}>{previewInvoiceNo}</td>
                        <td style={{ padding: '0.5rem 0.75rem', borderBottom: '1px solid var(--border-subtle)' }}>Rudra Traders</td>
                        <td style={{ padding: '0.5rem 0.75rem', borderBottom: '1px solid var(--border-subtle)' }}>120 Boxes</td>
                        <td style={{ padding: '0.5rem 0.75rem', borderBottom: '1px solid var(--border-subtle)', textAlign: 'right', fontWeight: 700 }}>₹ 42,600.00</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>

          {/* Card 3: Invoice Bill Prefix Setting */}
          <div
            className="card"
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border-card)',
              borderRadius: 12,
              padding: '1.5rem',
              boxShadow: 'var(--card-shadow)',
              marginBottom: '1.5rem',
              transition: 'background-color 0.2s ease, border-color 0.2s ease'
            }}
          >
            <div style={{ marginBottom: '1.25rem' }}>
              <h3 style={{ margin: '0 0 0.35rem', fontSize: '1.18rem', fontWeight: 800, color: 'var(--text-heading)' }}>
                Invoice Bill Prefix Setting
              </h3>
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                Define how bill numbers are prefixed on printed invoices, PDF receipts, and customer documents.
              </p>
            </div>

            {/* Field: Bill Prefix */}
            <div style={{ marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', maxWidth: 460 }}>
                <div style={{ flex: 1 }}>
                  <FloatingField
                    id="billPrefixInput"
                    label="Bill Prefix"
                    type="text"
                    value={billPrefix}
                    onChange={(e) => setBillPrefix(e.target.value)}
                    placeholder="e.g. BILL- (leave empty for numbers only)"
                    style={{ fontFamily: 'monospace', fontWeight: 700 }}
                  />
                </div>

                {billPrefix && (
                  <button
                    type="button"
                    onClick={() => setBillPrefix('')}
                    title="Clear prefix to show only bill number"
                    style={{
                      background: 'var(--bg-card-subtle)',
                      color: 'var(--text-secondary)',
                      border: '1px solid var(--border-card)',
                      borderRadius: 8,
                      padding: '0.7rem 0.9rem',
                      fontSize: '0.84rem',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    Clear (Empty)
                  </button>
                )}
              </div>

              <div style={{ marginTop: '0.5rem', fontSize: '0.83rem', color: 'var(--text-muted)' }}>
                💡 <strong>Behavior:</strong> If this field is empty, invoice copies will display <strong>only the bill number</strong> (e.g. <code>{sampleBillNum}</code>). Otherwise, it displays <strong>{`[prefix] + [bill_number]`}</strong> (e.g. <code>{trimmedPrefix || 'BILL-'}{sampleBillNum}</code>).
              </div>
            </div>

            {/* Live Invoice Preview Box */}
            <div
              style={{
                background: 'var(--bg-card-subtle)',
                border: '1.5px dashed var(--border-input)',
                borderRadius: 10,
                padding: '1.25rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '1rem'
              }}
            >
              <div>
                <div style={{ fontSize: '0.76rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', fontWeight: 700, marginBottom: '0.25rem' }}>
                  Live Invoice Copy Preview
                </div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
                  <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Bill No:</span>
                  <span
                    style={{
                      fontSize: '1.35rem',
                      fontFamily: 'monospace',
                      fontWeight: 800,
                      color: trimmedPrefix ? (isDark ? '#38bdf8' : '#1e40af') : (isDark ? '#4ade80' : '#047857'),
                      background: trimmedPrefix ? (isDark ? 'rgba(56, 189, 248, 0.2)' : '#dbeafe') : (isDark ? 'rgba(74, 222, 128, 0.2)' : '#d1fae5'),
                      padding: '0.2rem 0.6rem',
                      borderRadius: 6
                    }}
                  >
                    {previewInvoiceNo}
                  </span>
                </div>
              </div>

              <div style={{ textAlign: 'right' }}>
                <span
                  style={{
                    display: 'inline-block',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    padding: '0.25rem 0.65rem',
                    borderRadius: 999,
                    background: trimmedPrefix ? 'rgba(37, 99, 235, 0.15)' : 'rgba(34, 197, 94, 0.15)',
                    color: trimmedPrefix ? 'var(--accent-sky)' : 'var(--accent-emerald)',
                    border: `1px solid ${trimmedPrefix ? 'rgba(56, 189, 248, 0.35)' : 'rgba(34, 197, 94, 0.35)'}`
                  }}
                >
                  {trimmedPrefix ? `Prefix Active: "${trimmedPrefix}"` : 'Numeric Only Mode (Empty)'}
                </span>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                  {trimmedPrefix ? 'Value + Bill Number' : 'Only Bill Number'}
                </div>
              </div>
            </div>
          </div>

          {/* Card 4: Order Notification & Automated Dispatch (WhatsApp & Email) */}
          <div
            className="card"
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border-card)',
              borderRadius: 16,
              padding: '1.75rem',
              boxShadow: 'var(--card-shadow)',
              marginBottom: '2rem'
            }}
          >
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', borderBottom: '1px solid var(--border-card)', paddingBottom: '1.25rem', marginBottom: '1.5rem' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                  <span style={{ fontSize: '1.6rem' }}>🔔</span>
                  <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                    Order Notification & Automated Dispatch (WhatsApp & Email)
                  </h3>
                </div>
                <p style={{ margin: '0.35rem 0 0', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                  Configure automated order dispatch notifications to customers and admin teams. Edit message copy with live placeholders and previews.
                </p>
              </div>

              {/* Status pills summary */}
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <span style={{
                  padding: '0.3rem 0.75rem',
                  borderRadius: 20,
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  background: orderNotifyWhatsappEnabled ? 'rgba(34, 197, 94, 0.15)' : 'var(--bg-card-subtle)',
                  color: orderNotifyWhatsappEnabled ? '#16a34a' : 'var(--text-muted)',
                  border: `1px solid ${orderNotifyWhatsappEnabled ? '#86efac' : 'var(--border-card)'}`
                }}>
                  {orderNotifyWhatsappEnabled ? '💬 WhatsApp: ACTIVE' : '💬 WhatsApp: OFF'}
                </span>
                <span style={{
                  padding: '0.3rem 0.75rem',
                  borderRadius: 20,
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  background: orderNotifyEmailEnabled ? 'rgba(59, 130, 246, 0.15)' : 'var(--bg-card-subtle)',
                  color: orderNotifyEmailEnabled ? '#2563eb' : 'var(--text-muted)',
                  border: `1px solid ${orderNotifyEmailEnabled ? '#93c5fd' : 'var(--border-card)'}`
                }}>
                  {orderNotifyEmailEnabled ? '✉️ Email: ACTIVE' : '✉️ Email: OFF'}
                </span>
              </div>
            </div>

            {/* Channels Master Toggles Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
              {/* WhatsApp Channel Card */}
              <div style={{
                background: orderNotifyWhatsappEnabled ? (isDark ? 'rgba(34, 197, 94, 0.08)' : '#f0fdf4') : 'var(--bg-card-subtle)',
                border: `1.5px solid ${orderNotifyWhatsappEnabled ? '#22c55e' : 'var(--border-card)'}`,
                borderRadius: 14,
                padding: '1.25rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '1rem',
                transition: 'all 0.2s ease'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ fontSize: '1.4rem' }}>💬</span>
                    <div>
                      <strong style={{ fontSize: '1rem', color: 'var(--text-primary)' }}>WhatsApp Dispatch</strong>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Send WhatsApp message on new orders</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOrderNotifyWhatsappEnabled(!orderNotifyWhatsappEnabled)}
                    style={{
                      padding: '0.45rem 1rem',
                      borderRadius: 20,
                      border: 'none',
                      fontWeight: 800,
                      fontSize: '0.82rem',
                      cursor: 'pointer',
                      background: orderNotifyWhatsappEnabled ? '#16a34a' : '#94a3b8',
                      color: '#ffffff',
                      boxShadow: orderNotifyWhatsappEnabled ? '0 2px 8px rgba(22, 163, 74, 0.35)' : 'none',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    {orderNotifyWhatsappEnabled ? '✓ ENABLED' : 'OFF'}
                  </button>
                </div>

                <div style={{ borderTop: '1px solid var(--border-card)', paddingTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                    <input
                      type="checkbox"
                      checked={orderNotifyCustomerWhatsapp}
                      onChange={(e) => setOrderNotifyCustomerWhatsapp(e.target.checked)}
                      style={{ width: 16, height: 16, accentColor: '#16a34a' }}
                    />
                    <span>Notify Customer on their delivery mobile number</span>
                  </label>

                  <div style={{ marginTop: '0.35rem' }}>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
                      Admin / Team WhatsApp Numbers (Comma separated):
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 919751574228, 919842100000"
                      value={orderNotifyAdminPhones}
                      onChange={(e) => setOrderNotifyAdminPhones(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '0.55rem 0.75rem',
                        borderRadius: 8,
                        border: '1px solid var(--border-card)',
                        background: 'var(--bg-card)',
                        color: 'var(--text-primary)',
                        fontSize: '0.85rem',
                        boxSizing: 'border-box'
                      }}
                    />
                    <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Include country code prefix (e.g. 91)</span>
                  </div>
                </div>
              </div>

              {/* Email Channel Card */}
              <div style={{
                background: orderNotifyEmailEnabled ? (isDark ? 'rgba(59, 130, 246, 0.08)' : '#eff6ff') : 'var(--bg-card-subtle)',
                border: `1.5px solid ${orderNotifyEmailEnabled ? '#3b82f6' : 'var(--border-card)'}`,
                borderRadius: 14,
                padding: '1.25rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '1rem',
                transition: 'all 0.2s ease'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ fontSize: '1.4rem' }}>✉️</span>
                    <div>
                      <strong style={{ fontSize: '1rem', color: 'var(--text-primary)' }}>Email Dispatch</strong>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Send email confirmation on new orders</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOrderNotifyEmailEnabled(!orderNotifyEmailEnabled)}
                    style={{
                      padding: '0.45rem 1rem',
                      borderRadius: 20,
                      border: 'none',
                      fontWeight: 800,
                      fontSize: '0.82rem',
                      cursor: 'pointer',
                      background: orderNotifyEmailEnabled ? '#2563eb' : '#94a3b8',
                      color: '#ffffff',
                      boxShadow: orderNotifyEmailEnabled ? '0 2px 8px rgba(37, 99, 235, 0.35)' : 'none',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    {orderNotifyEmailEnabled ? '✓ ENABLED' : 'OFF'}
                  </button>
                </div>

                <div style={{ borderTop: '1px solid var(--border-card)', paddingTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                    <input
                      type="checkbox"
                      checked={orderNotifyCustomerEmail}
                      onChange={(e) => setOrderNotifyCustomerEmail(e.target.checked)}
                      style={{ width: 16, height: 16, accentColor: '#2563eb' }}
                    />
                    <span>Send confirmation email to customer email address</span>
                  </label>

                  <div style={{ marginTop: '0.35rem' }}>
                    <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
                      Admin / Accounts Email Addresses (Comma separated):
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. admin@walldec.com, accounts@walldec.com"
                      value={orderNotifyAdminEmails}
                      onChange={(e) => setOrderNotifyAdminEmails(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '0.55rem 0.75rem',
                        borderRadius: 8,
                        border: '1px solid var(--border-card)',
                        background: 'var(--bg-card)',
                        color: 'var(--text-primary)',
                        fontSize: '0.85rem',
                        boxSizing: 'border-box'
                      }}
                    />
                    <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Separate multiple emails with commas</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Template Editing Tabs & Header */}
            <div style={{ borderTop: '1px solid var(--border-card)', paddingTop: '1.5rem', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                    Message Content & Template Designer
                  </h4>
                  <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    Edit the exact wording and placeholders for WhatsApp and Email notifications. Click any tag chip below to insert it at cursor.
                  </p>
                </div>

                {/* Tab Switcher */}
                <div style={{ display: 'flex', background: 'var(--bg-card-subtle)', padding: '0.25rem', borderRadius: 10, border: '1px solid var(--border-card)' }}>
                  <button
                    type="button"
                    onClick={() => setNotificationTab('whatsapp')}
                    style={{
                      padding: '0.45rem 1rem',
                      borderRadius: 8,
                      border: 'none',
                      fontWeight: 800,
                      fontSize: '0.84rem',
                      cursor: 'pointer',
                      background: notificationTab === 'whatsapp' ? (isDark ? '#065f46' : '#dcfce7') : 'transparent',
                      color: notificationTab === 'whatsapp' ? (isDark ? '#34d399' : '#166534') : 'var(--text-muted)',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    💬 WhatsApp Template
                  </button>
                  <button
                    type="button"
                    onClick={() => setNotificationTab('email')}
                    style={{
                      padding: '0.45rem 1rem',
                      borderRadius: 8,
                      border: 'none',
                      fontWeight: 800,
                      fontSize: '0.84rem',
                      cursor: 'pointer',
                      background: notificationTab === 'email' ? (isDark ? '#1e3a8a' : '#dbeafe') : 'transparent',
                      color: notificationTab === 'email' ? (isDark ? '#60a5fa' : '#1e40af') : 'var(--text-muted)',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    ✉️ Email Template
                  </button>
                </div>
              </div>

              {/* Placeholder Chips Bar */}
              <div style={{ background: 'var(--bg-card-subtle)', padding: '0.75rem 1rem', borderRadius: 10, border: '1px solid var(--border-card)', marginBottom: '1.25rem' }}>
                <div style={{ fontSize: '0.76rem', textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: 800, color: 'var(--text-muted)', marginBottom: '0.4rem' }}>
                  Available Dynamic Placeholders (Click to insert):
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                  {AVAILABLE_PLACEHOLDERS.map((p) => (
                    <button
                      key={p.tag}
                      type="button"
                      onClick={() => handleInsertPlaceholder(p.tag, notificationTab === 'whatsapp' ? 'whatsapp' : 'email_body')}
                      style={{
                        padding: '0.2rem 0.55rem',
                        borderRadius: 6,
                        border: '1px solid var(--border-card)',
                        background: 'var(--bg-card)',
                        color: 'var(--accent-primary)',
                        fontSize: '0.76rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        fontFamily: 'monospace'
                      }}
                      title={`Click to append ${p.tag} to ${notificationTab === 'whatsapp' ? 'WhatsApp message' : 'Email content'}`}
                    >
                      + {p.tag} <span style={{ color: 'var(--text-muted)', fontWeight: 500, fontFamily: 'inherit' }}>({p.label})</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* WhatsApp Editor & Live Chat Preview */}
              {notificationTab === 'whatsapp' && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.5rem' }}>
                  {/* Textarea Editor */}
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                      <label style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                        WhatsApp Message Template:
                      </label>
                      <button
                        type="button"
                        onClick={() => handleResetTemplate('whatsapp')}
                        style={{ background: 'none', border: 'none', color: '#e11d48', fontSize: '0.78rem', cursor: 'pointer', textDecoration: 'underline', fontWeight: 700 }}
                      >
                        ↩️ Reset to Default
                      </button>
                    </div>
                    <textarea
                      rows={14}
                      value={orderNotifyWhatsappTemplate}
                      onChange={(e) => setOrderNotifyWhatsappTemplate(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '0.85rem',
                        borderRadius: 10,
                        border: '1.5px solid var(--border-card)',
                        background: 'var(--bg-card)',
                        color: 'var(--text-primary)',
                        fontSize: '0.86rem',
                        fontFamily: 'monospace',
                        lineHeight: 1.5,
                        resize: 'vertical',
                        boxSizing: 'border-box',
                        outline: 'none'
                      }}
                    />
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
                      💡 Use <code>*bold*</code>, <code>_italic_</code>, and bullet points for WhatsApp text styling.
                    </div>
                  </div>

                  {/* Live WhatsApp Bubble Preview */}
                  <div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <span>📱</span>
                      <span>Live WhatsApp Recipient Preview</span>
                    </div>

                    <div style={{
                      borderRadius: 14,
                      overflow: 'hidden',
                      border: '1px solid #cbd5e1',
                      boxShadow: '0 4px 16px rgba(0,0,0,0.1)'
                    }}>
                      {/* WhatsApp Header Bar */}
                      <div style={{
                        background: '#075e54',
                        color: '#ffffff',
                        padding: '0.65rem 1rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.65rem'
                      }}>
                        <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#25d366', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, color: '#ffffff', fontSize: '0.9rem' }}>
                          💬
                        </div>
                        <div>
                          <div style={{ fontWeight: 800, fontSize: '0.88rem' }}>WALLDEC Luxury Decor</div>
                          <div style={{ fontSize: '0.7rem', color: '#a7f3d0' }}>Official WhatsApp Verified Business</div>
                        </div>
                      </div>

                      {/* Chat Area Wallpaper */}
                      <div style={{
                        background: isDark ? '#0b141a' : '#efeae2',
                        padding: '1.25rem 1rem',
                        minHeight: 280,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'flex-start'
                      }}>
                        {/* WhatsApp Message Bubble */}
                        <div style={{
                          maxWidth: '92%',
                          background: isDark ? '#005c4b' : '#d9fdd3',
                          color: isDark ? '#e9edef' : '#111b21',
                          padding: '0.75rem 1rem',
                          borderRadius: '8px 8px 8px 0px',
                          boxShadow: '0 1px 2px rgba(0,0,0,0.15)',
                          alignSelf: 'flex-start',
                          position: 'relative'
                        }}>
                          <div style={{
                            whiteSpace: 'pre-wrap',
                            fontSize: '0.84rem',
                            lineHeight: 1.5,
                            wordBreak: 'break-word',
                            fontFamily: 'system-ui, -apple-system, sans-serif'
                          }}>
                            {renderSamplePreview(orderNotifyWhatsappTemplate)}
                          </div>
                          <div style={{
                            textAlign: 'right',
                            fontSize: '0.68rem',
                            color: isDark ? '#8696a0' : '#667781',
                            marginTop: '0.35rem',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'flex-end',
                            gap: '0.25rem'
                          }}>
                            <span>03:00 am</span>
                            <span style={{ color: '#53bdeb' }}>✓✓</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Email Editor & Live HTML Preview */}
              {notificationTab === 'email' && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.5rem' }}>
                  {/* Email Inputs */}
                  <div>
                    <div style={{ marginBottom: '1rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                        <label style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                          Email Subject:
                        </label>
                        <button
                          type="button"
                          onClick={() => handleResetTemplate('email_subject')}
                          style={{ background: 'none', border: 'none', color: '#e11d48', fontSize: '0.74rem', cursor: 'pointer', textDecoration: 'underline', fontWeight: 700 }}
                        >
                          Reset Subject
                        </button>
                      </div>
                      <input
                        type="text"
                        value={orderNotifyEmailSubject}
                        onChange={(e) => setOrderNotifyEmailSubject(e.target.value)}
                        style={{
                          width: '100%',
                          padding: '0.6rem 0.85rem',
                          borderRadius: 8,
                          border: '1.5px solid var(--border-card)',
                          background: 'var(--bg-card)',
                          color: 'var(--text-primary)',
                          fontSize: '0.88rem',
                          fontWeight: 600,
                          boxSizing: 'border-box'
                        }}
                      />
                    </div>

                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                        <label style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                          Email HTML Content / Body:
                        </label>
                        <button
                          type="button"
                          onClick={() => handleResetTemplate('email_body')}
                          style={{ background: 'none', border: 'none', color: '#e11d48', fontSize: '0.74rem', cursor: 'pointer', textDecoration: 'underline', fontWeight: 700 }}
                        >
                          ↩️ Reset to Default HTML
                        </button>
                      </div>
                      <textarea
                        rows={12}
                        value={orderNotifyEmailTemplate}
                        onChange={(e) => setOrderNotifyEmailTemplate(e.target.value)}
                        style={{
                          width: '100%',
                          padding: '0.85rem',
                          borderRadius: 10,
                          border: '1.5px solid var(--border-card)',
                          background: 'var(--bg-card)',
                          color: 'var(--text-primary)',
                          fontSize: '0.84rem',
                          fontFamily: 'monospace',
                          lineHeight: 1.45,
                          resize: 'vertical',
                          boxSizing: 'border-box',
                          outline: 'none'
                        }}
                      />
                    </div>
                  </div>

                  {/* Live Email Preview Box */}
                  <div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <span>✉️</span>
                      <span>Live Rendered Email Preview</span>
                    </div>

                    <div style={{
                      borderRadius: 12,
                      overflow: 'hidden',
                      border: '1px solid #cbd5e1',
                      background: 'var(--bg-card)',
                      boxShadow: '0 4px 16px rgba(0,0,0,0.08)'
                    }}>
                      {/* Email Top Browser Header */}
                      <div style={{ background: 'var(--bg-card-subtle)', padding: '0.75rem 1rem', borderBottom: '1px solid #e2e8f0', color: 'var(--text-heading)' }}>
                        <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-heading)' }}>
                          Subject: {renderSamplePreview(orderNotifyEmailSubject)}
                        </div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                          From: <strong>WALLDEC Orders</strong> &lt;no-reply@walldec.local&gt;
                        </div>
                      </div>

                      {/* Rendered HTML Container */}
                      <div
                        style={{
                          padding: '1rem',
                          maxHeight: 400,
                          overflowY: 'auto',
                          background: 'var(--bg-card-subtle)'
                        }}
                        dangerouslySetInnerHTML={{ __html: renderSamplePreview(orderNotifyEmailTemplate) }}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Test Notification Dispatch Tool */}
            <div style={{
              marginTop: '1.75rem',
              borderTop: '1px dashed var(--border-card)',
              paddingTop: '1.25rem',
              background: 'var(--bg-card-subtle)',
              borderRadius: 12,
              padding: '1.25rem'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.75rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <span style={{ fontSize: '1.2rem' }}>🚀</span>
                  <strong style={{ fontSize: '0.92rem', color: 'var(--text-primary)' }}>
                    Instant Test Send (Send Sample Order Notification)
                  </strong>
                </div>
                <div style={{ display: 'flex', gap: '0.35rem' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setTestChannel('whatsapp');
                      if (orderNotifyAdminPhones) {
                        setTestTarget(orderNotifyAdminPhones.split(',')[0].trim());
                      }
                    }}
                    style={{
                      padding: '0.3rem 0.75rem',
                      borderRadius: 6,
                      border: '1px solid var(--border-card)',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      background: testChannel === 'whatsapp' ? '#16a34a' : 'var(--bg-card)',
                      color: testChannel === 'whatsapp' ? '#ffffff' : 'var(--text-primary)'
                    }}
                  >
                    💬 Test WhatsApp
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTestChannel('email');
                      if (orderNotifyAdminEmails) {
                        setTestTarget(orderNotifyAdminEmails.split(',')[0].trim());
                      }
                    }}
                    style={{
                      padding: '0.3rem 0.75rem',
                      borderRadius: 6,
                      border: '1px solid var(--border-card)',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      background: testChannel === 'email' ? '#2563eb' : 'var(--bg-card)',
                      color: testChannel === 'email' ? '#ffffff' : 'var(--text-primary)'
                    }}
                  >
                    ✉️ Test Email
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: 260 }}>
                  <input
                    type="text"
                    placeholder={testChannel === 'whatsapp' ? 'Enter recipient phone with country code (e.g. 919751574228)' : 'Enter recipient email address (e.g. yourname@gmail.com)'}
                    value={testTarget}
                    onChange={(e) => setTestTarget(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.65rem 0.85rem',
                      borderRadius: 8,
                      border: '1px solid var(--border-card)',
                      background: 'var(--bg-card)',
                      color: 'var(--text-primary)',
                      fontSize: '0.88rem',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>

                <button
                  type="button"
                  disabled={testingNotification}
                  onClick={handleTestDispatch}
                  style={{
                    background: testChannel === 'whatsapp' ? '#16a34a' : '#2563eb',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: 8,
                    padding: '0.65rem 1.4rem',
                    fontWeight: 800,
                    fontSize: '0.86rem',
                    cursor: testingNotification ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                  }}
                >
                  {testingNotification ? '⏳ Sending...' : `Send Test ${testChannel === 'whatsapp' ? 'WhatsApp' : 'Email'}`}
                </button>
              </div>

              {testFeedback && (
                <div style={{
                  marginTop: '0.75rem',
                  padding: '0.6rem 0.85rem',
                  borderRadius: 8,
                  fontSize: '0.84rem',
                  fontWeight: 700,
                  background: testFeedback.success ? '#dcfce7' : '#fee2e2',
                  color: testFeedback.success ? '#166534' : '#991b1b',
                  border: `1px solid ${testFeedback.success ? '#86efac' : '#fca5a5'}`
                }}>
                  {testFeedback.success ? '✓' : '⚠️'} {testFeedback.message}
                </div>
              )}
            </div>
          </div>

          {/* Save All Settings Button */}
          <div style={{ marginTop: '1.75rem', display: 'flex', justifyContent: 'flex-start' }}>
            <button
              type="submit"
              disabled={saving}
              style={{
                background: saving ? '#93c5fd' : 'var(--accent-primary)',
                color: '#ffffff',
                border: 'none',
                borderRadius: 8,
                padding: '0.85rem 2.25rem',
                fontSize: '1rem',
                fontWeight: 700,
                cursor: saving ? 'not-allowed' : 'pointer',
                boxShadow: '0 4px 14px rgba(37, 99, 235, 0.35)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                transition: 'background-color 0.15s, transform 0.1s'
              }}
            >
              {saving ? (
                <>
                  <span
                    style={{
                      width: 16,
                      height: 16,
                      border: '2px solid #ffffff',
                      borderTopColor: 'transparent',
                      borderRadius: '50%',
                      animation: 'spin 0.6s linear infinite'
                    }}
                  />
                  Saving Settings...
                </>
              ) : (
                <>
                  <span>💾</span>
                  <span>Save Settings</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
