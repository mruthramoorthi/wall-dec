import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getCompany, saveCompany, getWhatsappStatus, reconnectWhatsapp, resetWhatsapp, toggleWhatsappService, testWhatsapp } from '../../api/company.js';
import { triggerWhatsappOnline } from '../../api/whatsapp.js';
import { testSmtpConnection } from '../../api/screen.js';
import SearchableSelect from '../../components/SearchableSelect.jsx';
import FloatingField from '../../components/FloatingField.jsx';
import { STATES, CITIES_BY_STATE, AREAS_BY_CITY, lookupPincode } from '../../data/locationData.js';
import { getImageUrl } from '../../utils/apiConfig.js';
import {
  getDefaultPrivacyPolicy,
  getDefaultTerms,
  DEFAULT_POWERED_BY,
  DEFAULT_POWERED_BY_URL,
  DEFAULT_SOFTWARE_VERSION
} from '../../data/legalDefaults.js';

export default function CompanyRegistration() {
  const [loading, setLoading]       = useState(true);
  const [saving, setSaving]         = useState(false);
  const [error, setError]           = useState(null);
  const [success, setSuccess]       = useState(null);
  const [hasCompany, setHasCompany] = useState(false);

  // Mandatory fields
  const [companyName, setCompanyName] = useState('');
  const [mobile, setMobile]           = useState('');
  const [address, setAddress]         = useState('');
  const [pincode, setPincode]         = useState('');
  const [state, setState]             = useState('Tamil Nadu');
  const [city, setCity]               = useState('');
  const [area, setArea]               = useState('');

  // Optional fields
  const [email, setEmail]     = useState('');
  const [website, setWebsite] = useState('');

  // Logo fields
  const [companyLogo, setCompanyLogo]                 = useState('');
  const [companyLogoFile, setCompanyLogoFile]         = useState(null);
  const [companyLogoPreview, setCompanyLogoPreview]   = useState(null);

  // GST fields
  const [isGst, setIsGst]         = useState(false);
  const [gstin, setGstin]         = useState('');
  const [cgst, setCgst]           = useState('');
  const [sgst, setSgst]           = useState('');
  const [igst, setIgst]           = useState('');

  // SMTP Mail fields
  const [smtpHost, setSmtpHost]         = useState('');
  const [smtpPort, setSmtpPort]         = useState('587');
  const [smtpUser, setSmtpUser]         = useState('');
  const [smtpPass, setSmtpPass]         = useState('');
  const [smtpFromName, setSmtpFromName] = useState('');
  const [testingSmtp, setTestingSmtp]   = useState(false);
  const [smtpTestMsg, setSmtpTestMsg]   = useState(null);

  // WhatsApp fields & state
  const [isWhatsappEnabled, setIsWhatsappEnabled]       = useState(true);
  const [togglingWa, setTogglingWa]                     = useState(false);
  const [whatsappSourceMobile, setWhatsappSourceMobile] = useState('');
  const [whatsappDestMobile, setWhatsappDestMobile]     = useState('');
  const [waStatus, setWaStatus]                         = useState({ connected: false, status: 'disconnected', qr_data_url: null });
  const [reconnectingWa, setReconnectingWa]             = useState(false);
  const [testingWa, setTestingWa]                       = useState(false);
  const [waTestMsg, setWaTestMsg]                       = useState(null);

  // Legal & System Branding fields
  const [poweredByName, setPoweredByName]             = useState(DEFAULT_POWERED_BY);
  const [poweredByUrl, setPoweredByUrl]               = useState(DEFAULT_POWERED_BY_URL);
  const [poweredByLogo, setPoweredByLogo]             = useState('');
  const [poweredByLogoFile, setPoweredByLogoFile]     = useState(null);
  const [poweredByLogoPreview, setPoweredByLogoPreview] = useState(null);
  const [softwareVersion, setSoftwareVersion]         = useState(DEFAULT_SOFTWARE_VERSION);
  const [copyrightText, setCopyrightText]             = useState('');
  const [privacyPolicy, setPrivacyPolicy]             = useState('');
  const [termsAndConditions, setTermsAndConditions]   = useState('');

  const availableCities = CITIES_BY_STATE[state] || ['Chennai', 'Coimbatore', 'Madurai', 'Bengaluru', 'Mumbai', 'Hyderabad'];
  const availableAreas  = AREAS_BY_CITY[city]    || ['Main Market', 'Industrial Area', 'Town Centre', 'Ring Road'];

  const fetchWaStatus = async () => {
    try {
      const s = await getWhatsappStatus();
      if (s) setWaStatus(s);
    } catch (_) {}
  };

  useEffect(() => {
    (async () => {
      try {
        const res = await getCompany();
        const c = res.data;
        if (c) {
          setHasCompany(true);
          setCompanyName(c.company_name || '');
          setMobile(c.mobile_number || '');
          setAddress(c.address || '');
          setPincode(c.pincode || '');
          setState(c.state || 'Tamil Nadu');
          setCity(c.city || '');
          setArea(c.area || '');
          setEmail(c.email || '');
          setWebsite(c.website || '');
          setIsGst(Boolean(c.is_gst_registered));
          setGstin(c.gstin || '');
          setCgst(c.cgst_percent != null ? String(c.cgst_percent) : '');
          setSgst(c.sgst_percent != null ? String(c.sgst_percent) : '');
          setIgst(c.igst_percent != null ? String(c.igst_percent) : '');
          setSmtpHost(c.smtp_host || '');
          setSmtpPort(c.smtp_port ? String(c.smtp_port) : '587');
          setSmtpUser(c.smtp_user || '');
          setSmtpPass(c.smtp_pass || '');
          setSmtpFromName(c.smtp_from_name || '');
          setWhatsappSourceMobile(c.whatsapp_source_mobile || '');
          setWhatsappDestMobile(c.whatsapp_dest_mobile || '');
          setIsWhatsappEnabled(c.is_whatsapp_enabled !== undefined ? Boolean(c.is_whatsapp_enabled) : true);

          setPoweredByName(c.powered_by_name || DEFAULT_POWERED_BY);
          setPoweredByUrl(c.powered_by_url || DEFAULT_POWERED_BY_URL);
          setPoweredByLogo(c.powered_by_logo || '');
          setPoweredByLogoFile(null);
          setPoweredByLogoPreview(null);
          setCompanyLogo(c.logo_filename || '');
          setCompanyLogoFile(null);
          setCompanyLogoPreview(null);
          setSoftwareVersion(c.software_version || DEFAULT_SOFTWARE_VERSION);
          setCopyrightText(c.copyright_text || `© ${new Date().getFullYear()} ${c.company_name || 'Wall Dec'}. All rights reserved.`);
          setPrivacyPolicy(c.privacy_policy || getDefaultPrivacyPolicy(c.company_name));
          setTermsAndConditions(c.terms_and_conditions || getDefaultTerms(c.company_name));
        }
      } catch { /* no company yet */ }
      finally { setLoading(false); }
    })();

    // Initial WhatsApp status check and poll every 4s
    fetchWaStatus();
    const interval = setInterval(fetchWaStatus, 4000);
    return () => clearInterval(interval);
  }, []);

  const handlePincodeChange = (val) => {
    const clean = val.replace(/\D/g, '').slice(0, 6);
    setPincode(clean);
    if (clean.length === 6) {
      const match = lookupPincode(clean);
      if (match) {
        if (match.state) setState(match.state);
        if (match.city)  setCity(match.city);
        if (match.area)  setArea(match.area);
      }
    }
  };

  const clampTax = (val) => {
    const n = parseFloat(val);
    if (isNaN(n)) return val;
    return String(Math.min(100, Math.max(0, n)));
  };

  const handleTestSmtp = async () => {
    setTestingSmtp(true);
    setSmtpTestMsg(null);
    try {
      const res = await testSmtpConnection({
        smtp_host: smtpHost.trim() || undefined,
        smtp_port: smtpPort ? Number(smtpPort) : 587,
        smtp_user: smtpUser.trim() || undefined,
        smtp_pass: smtpPass.trim() || undefined,
        smtp_from_name: smtpFromName.trim() || companyName.trim() || undefined
      });
      setSmtpTestMsg({ type: 'success', text: res.message || 'SMTP Connection Verified Successfully!' });
    } catch (err) {
      setSmtpTestMsg({ type: 'error', text: err.message || 'SMTP Connection Failed. Please check credentials.' });
    } finally {
      setTestingSmtp(false);
    }
  };

  const handleToggleWhatsappService = async () => {
    const nextVal = !isWhatsappEnabled;
    setTogglingWa(true);
    setWaTestMsg(null);
    try {
      const res = await toggleWhatsappService(nextVal);
      setIsWhatsappEnabled(Boolean(res.is_whatsapp_enabled));
      setWaTestMsg({
        type: 'success',
        text: `WhatsApp automated service turned ${res.is_whatsapp_enabled ? 'ON' : 'OFF'}. ${
          res.is_whatsapp_enabled
            ? 'When disconnected or waiting for connection, an alert email will be sent every 1 hour.'
            : 'Alert email will be sent only 1 time after a disconnection.'
        }`
      });
    } catch (err) {
      setWaTestMsg({ type: 'error', text: err.message || 'Failed to toggle WhatsApp service.' });
    } finally {
      setTogglingWa(false);
    }
  };

  const handleTriggerOnlineWa = async () => {
    setReconnectingWa(true);
    setWaTestMsg(null);
    try {
      const res = await triggerWhatsappOnline();
      await fetchWaStatus();
      setWaTestMsg({ type: 'success', text: res.message || 'Triggered online presence! Status synced.' });
    } catch (err) {
      setWaTestMsg({ type: 'error', text: err.message || 'Failed to trigger online.' });
    } finally {
      setReconnectingWa(false);
    }
  };

  const handleReconnectWa = async () => {
    setReconnectingWa(true);
    setWaTestMsg(null);
    try {
      await reconnectWhatsapp();
      await fetchWaStatus();
      setWaTestMsg({ type: 'success', text: 'Reconnection initiated. Checking status...' });
    } catch (err) {
      setWaTestMsg({ type: 'error', text: err.message || 'Failed to reconnect.' });
    } finally {
      setReconnectingWa(false);
    }
  };

  const handleResetWa = async () => {
    if (!window.confirm('Reset WhatsApp session? You will need to scan a new QR code to link your phone.')) return;
    setReconnectingWa(true);
    setWaTestMsg(null);
    try {
      await resetWhatsapp();
      await fetchWaStatus();
      setWaTestMsg({ type: 'success', text: 'WhatsApp session reset. Generating fresh QR code...' });
    } catch (err) {
      setWaTestMsg({ type: 'error', text: err.message || 'Failed to reset WhatsApp session.' });
    } finally {
      setReconnectingWa(false);
    }
  };

  const handleTestWa = async () => {
    const dest = whatsappDestMobile.trim();
    if (!dest) {
      setWaTestMsg({ type: 'error', text: 'Please enter a Destination WhatsApp Mobile Number first.' });
      return;
    }
    setTestingWa(true);
    setWaTestMsg(null);
    try {
      const res = await testWhatsapp({ to: dest });
      if (res.success) {
        setWaTestMsg({ type: 'success', text: `Sample WhatsApp message delivered to ${dest}! (ID: ${res.messageId})` });
      } else {
        setWaTestMsg({ type: 'error', text: res.error || 'Failed to send WhatsApp message.' });
      }
    } catch (err) {
      setWaTestMsg({ type: 'error', text: err.message || 'Error communicating with WhatsApp server.' });
    } finally {
      setTestingWa(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    // Validate mandatory
    if (!companyName.trim()) return setError('Company name is required.');
    if (!/^\d{10}$/.test(mobile)) return setError('Mobile must be 10 digits.');
    if (!address.trim()) return setError('Address is required.');
    if (!pincode.trim()) return setError('Pincode is required.');
    if (!state) return setError('State is required.');
    if (!city) return setError('City is required.');
    if (!area) return setError('Area is required.');

    if (isGst) {
      if (!gstin.trim()) return setError('GSTIN is required for GST-registered company.');
      if (cgst === '' || sgst === '' || igst === '') return setError('CGST, SGST, and IGST percentages are required when GST registered.');
      if (Number(cgst) > 100 || Number(sgst) > 100 || Number(igst) > 100) return setError('Tax percentage cannot exceed 100%.');
    }

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('company_name', companyName.trim());
      formData.append('mobile_number', mobile.trim());
      formData.append('address', address.trim());
      formData.append('pincode', pincode.trim());
      formData.append('state', state);
      formData.append('city', city);
      formData.append('area', area);
      if (email.trim()) formData.append('email', email.trim());
      if (website.trim()) formData.append('website', website.trim());
      formData.append('is_gst_registered', isGst ? 1 : 0);
      if (isGst) {
        formData.append('gstin', gstin.trim().toUpperCase());
        formData.append('cgst_percent', Number(cgst) || 0);
        formData.append('sgst_percent', Number(sgst) || 0);
        formData.append('igst_percent', Number(igst) || 0);
      }
      if (smtpHost.trim()) formData.append('smtp_host', smtpHost.trim());
      formData.append('smtp_port', smtpPort ? Number(smtpPort) : 587);
      if (smtpUser.trim()) formData.append('smtp_user', smtpUser.trim());
      if (smtpPass.trim()) formData.append('smtp_pass', smtpPass.trim());
      if (smtpFromName.trim()) formData.append('smtp_from_name', smtpFromName.trim());

      if (whatsappSourceMobile.trim()) formData.append('whatsapp_source_mobile', whatsappSourceMobile.trim());
      if (whatsappDestMobile.trim()) formData.append('whatsapp_dest_mobile', whatsappDestMobile.trim());
      formData.append('is_whatsapp_enabled', isWhatsappEnabled ? 1 : 0);

      formData.append('powered_by_name', poweredByName.trim() || DEFAULT_POWERED_BY);
      formData.append('powered_by_url', poweredByUrl.trim());
      formData.append('software_version', softwareVersion.trim() || DEFAULT_SOFTWARE_VERSION);
      if (copyrightText.trim()) formData.append('copyright_text', copyrightText.trim());
      if (privacyPolicy.trim()) formData.append('privacy_policy', privacyPolicy.trim());
      if (termsAndConditions.trim()) formData.append('terms_and_conditions', termsAndConditions.trim());

      if (poweredByLogoFile) {
        formData.append('powered_by_logo', poweredByLogoFile);
      } else if (poweredByLogo === '') {
        formData.append('powered_by_logo', '');
      }

      if (companyLogoFile) {
        formData.append('logo', companyLogoFile);
      } else if (companyLogo === '') {
        formData.append('logo_filename', '');
      }

      const res = await saveCompany(formData);
      setHasCompany(true);
      if (res?.data) {
        if (res.data.powered_by_logo !== undefined) setPoweredByLogo(res.data.powered_by_logo || '');
        if (res.data.logo_filename !== undefined) setCompanyLogo(res.data.logo_filename || '');
        setPoweredByLogoFile(null);
        setCompanyLogoFile(null);
        try {
          localStorage.setItem('cached_company_info', JSON.stringify(res.data));
        } catch {}
        window.dispatchEvent(new CustomEvent('company_updated', { detail: res.data }));
      }

      if (res?.whatsapp) {
        if (res.whatsapp.success) {
          setSuccess(`✓ Company saved! Sample WhatsApp message has been dispatched to ${whatsappDestMobile.trim()}!`);
        } else {
          setSuccess(`✓ Company saved! WhatsApp Note: ${res.whatsapp.error}`);
        }
      } else {
        setSuccess('Company details, branding, logos & legal policies saved successfully!');
      }
      setTimeout(() => setSuccess(null), 5000);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="page"><p style={{ color: '#64748b' }}>Loading…</p></div>;

  return (
    <div className="page">
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.25rem' }}>
        <h1 style={{ margin: 0 }}>Company Registration</h1>
        {hasCompany && (
          <span style={{ fontSize: '0.78rem', background: 'rgba(34,197,94,0.15)', color: 'var(--accent-emerald)', border: '1px solid #bbf7d0', padding: '0.2rem 0.6rem', borderRadius: 5, fontWeight: 700 }}>
            ✓ Company registered
          </span>
        )}
        {!hasCompany && (
          <span style={{ fontSize: '0.78rem', background: '#fef9c3', color: '#854d0e', border: '1px solid #fde68a', padding: '0.2rem 0.6rem', borderRadius: 5, fontWeight: 700 }}>
            ⚠ Not yet registered
          </span>
        )}
      </div>

      <div style={{ background: '#e0f2fe', border: '1px solid #7dd3fc', color: '#0369a1', padding: '0.65rem 1rem', borderRadius: 8, marginBottom: '1.25rem', fontSize: '0.88rem', fontWeight: 500 }}>
        ℹ Only <strong>one company</strong> is allowed. Saving will update the existing company details.
      </div>

      <form onSubmit={handleSubmit}>

        {/* ── Basic Info (mandatory) ── */}
        <div className="card" style={{ marginBottom: '1rem' }}>
          <h3 style={{ marginTop: 0 }}>🏢 Company Details <span style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 400 }}>(Mandatory)</span></h3>

          <div className="form-grid" style={{ marginBottom: '0.85rem' }}>
            <FloatingField
              label="Company Name"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              required
            />
            <FloatingField
              label="Mobile Number (10 Digits)"
              maxLength={10}
              value={mobile}
              onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
              required
            />
            <FloatingField
              label="Pincode (6 Digits)"
              maxLength={6}
              value={pincode}
              onChange={(e) => handlePincodeChange(e.target.value)}
              required
              helperText="Auto-fills location"
            />
          </div>

          <FloatingField
            label="Street Address (Door No, Street name, Landmark)"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            required
            style={{ marginBottom: '0.85rem' }}
          />

          <div className="form-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginBottom: 0 }}>
            <label>
              State <span style={{ color: '#ef4444' }}>*</span>
              <div style={{ marginTop: '0.3rem' }}>
                <SearchableSelect options={STATES} value={state} onChange={(v) => { setState(v); setCity(''); setArea(''); }} placeholder="Search state…" />
              </div>
            </label>
            <label>
              City <span style={{ color: '#ef4444' }}>*</span>
              <div style={{ marginTop: '0.3rem' }}>
                <SearchableSelect options={availableCities} value={city} onChange={(v) => { setCity(v); setArea(''); }} placeholder="Search city…" />
              </div>
            </label>
            <label>
              Area <span style={{ color: '#ef4444' }}>*</span>
              <div style={{ marginTop: '0.3rem' }}>
                <SearchableSelect options={availableAreas} value={area} onChange={setArea} placeholder="Search area…" />
              </div>
            </label>
          </div>

          {/* Main Business Logo */}
          <div style={{ marginTop: '1rem', padding: '0.85rem 1rem', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
            <label style={{ display: 'block', fontWeight: 700, color: '#334155', marginBottom: '0.35rem', fontSize: '0.85rem' }}>
              🏢 Business Brand Logo
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
              {(companyLogoPreview || companyLogo) && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', background: '#fff', padding: '0.4rem 0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1' }}>
                  <img
                    src={companyLogoPreview || getImageUrl(companyLogo, 'thumb')}
                    alt="Company Logo"
                    style={{ maxHeight: '35px', maxWidth: '100px', objectFit: 'contain' }}
                    onError={(e) => { e.currentTarget.style.display = 'none'; }}
                  />
                  <button
                    type="button"
                    onClick={() => { setCompanyLogoFile(null); setCompanyLogoPreview(null); setCompanyLogo(''); }}
                    style={{ background: '#fee2e2', color: '#b91c1c', border: 'none', borderRadius: '4px', padding: '0.25rem 0.45rem', fontSize: '0.72rem', cursor: 'pointer', fontWeight: 700 }}
                  >
                    Remove
                  </button>
                </div>
              )}
              <label style={{ background: '#fff', border: '1px dashed #64748b', color: '#475569', padding: '0.45rem 0.85rem', borderRadius: '6px', cursor: 'pointer', fontWeight: 600, fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                <span>📁</span>
                <span>{(companyLogoPreview || companyLogo) ? 'Change Business Logo' : 'Upload Business Logo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setCompanyLogoFile(file);
                      setCompanyLogoPreview(URL.createObjectURL(file));
                    }
                  }}
                />
              </label>
            </div>
          </div>
        </div>

        {/* ── Optional Info ── */}
        <div className="card" style={{ marginBottom: '1rem' }}>
          <h3 style={{ marginTop: 0 }}>📋 Additional Details <span style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 400 }}>(Optional)</span></h3>
          <div className="form-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
            <FloatingField
              type="email"
              label="Email Address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <FloatingField
              type="url"
              label="Website"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </div>
        </div>

        {/* ── GST / Tax ── */}
        <div className="card" style={{ marginBottom: '1rem', border: isGst ? '1.5px solid #86efac' : '1px solid #e2e8f0' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', marginBottom: isGst ? '1rem' : 0 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', margin: 0, userSelect: 'none' }}>
              <input
                type="checkbox"
                checked={isGst}
                onChange={(e) => {
                  setIsGst(e.target.checked);
                  if (!e.target.checked) { setGstin(''); setCgst(''); setSgst(''); setIgst(''); }
                }}
                style={{ width: 16, height: 16, accentColor: '#16a34a' }}
              />
              <span style={{ fontWeight: 700, fontSize: '1rem', color: isGst ? '#15803d' : '#475569' }}>
                GST Registered Company
              </span>
            </label>
            {!isGst && (
              <span style={{ fontSize: '0.82rem', color: '#94a3b8' }}>
                (Uncheck = No tax in billing)
              </span>
            )}
            {isGst && (
              <span style={{ fontSize: '0.78rem', background: 'rgba(34,197,94,0.15)', color: 'var(--accent-emerald)', border: '1px solid #bbf7d0', padding: '0.15rem 0.5rem', borderRadius: 5, fontWeight: 700 }}>
                ✓ Tax will apply in billing
              </span>
            )}
          </div>

          {isGst && (
            <div>
              <FloatingField
                label="GSTIN (15-character)"
                maxLength={15}
                value={gstin}
                onChange={(e) => setGstin(e.target.value.toUpperCase())}
                required
                inputStyle={{ textTransform: 'uppercase', fontWeight: 600, fontFamily: 'monospace', letterSpacing: '0.05em' }}
                style={{ maxWidth: 320, marginBottom: '0.85rem' }}
              />

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '1rem' }}>
                <FloatingField
                  type="number"
                  min={0}
                  max={100}
                  step={0.01}
                  label="CGST %"
                  value={cgst}
                  onChange={(e) => setCgst(clampTax(e.target.value))}
                  required
                  helperText="Intra-state: Central GST"
                  suffix={<span style={{ fontWeight: 700, color: '#475569' }}>%</span>}
                />
                <FloatingField
                  type="number"
                  min={0}
                  max={100}
                  step={0.01}
                  label="SGST %"
                  value={sgst}
                  onChange={(e) => setSgst(clampTax(e.target.value))}
                  required
                  helperText="Intra-state: State GST"
                  suffix={<span style={{ fontWeight: 700, color: '#475569' }}>%</span>}
                />
                <FloatingField
                  type="number"
                  min={0}
                  max={100}
                  step={0.01}
                  label="IGST %"
                  value={igst}
                  onChange={(e) => setIgst(clampTax(e.target.value))}
                  required
                  helperText="Inter-state Customer"
                  suffix={<span style={{ fontWeight: 700, color: '#475569' }}>%</span>}
                />
              </div>

              {cgst && sgst && igst && (
                <div style={{ marginTop: '0.75rem', fontSize: '0.85rem', color: '#475569', background: '#f8fafc', padding: '0.5rem 0.85rem', borderRadius: 6, border: '1px solid #e2e8f0' }}>
                  Same-state customers → CGST ({cgst}%) + SGST ({sgst}%) = {(Number(cgst || 0) + Number(sgst || 0)).toFixed(2)}% &nbsp;&nbsp;|&nbsp;&nbsp;
                  Other-state customers → IGST ({igst}%)
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── WhatsApp Automated Messaging & Alerts ── */}
        <div className="card" style={{ marginBottom: '1rem', border: '1px solid #cbd5e1' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexWrap: 'wrap' }}>
              <h3 style={{ margin: 0 }}>📱 WhatsApp Automated Messaging</h3>

              {/* Service ON / OFF Toggle Button */}
              <button
                type="button"
                onClick={handleToggleWhatsappService}
                disabled={togglingWa}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  background: isWhatsappEnabled
                    ? 'linear-gradient(135deg, #059669 0%, #10b981 100%)'
                    : 'linear-gradient(135deg, #64748b 0%, #475569 100%)',
                  color: '#ffffff',
                  border: isWhatsappEnabled ? '1px solid #047857' : '1px solid #334155',
                  borderRadius: 20,
                  padding: '4px 12px 4px 6px',
                  cursor: togglingWa ? 'not-allowed' : 'pointer',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  boxShadow: isWhatsappEnabled ? '0 2px 6px rgba(16,185,129,0.35)' : '0 1px 3px rgba(0,0,0,0.15)',
                  transition: 'all 0.2s ease',
                  opacity: togglingWa ? 0.7 : 1
                }}
                title={isWhatsappEnabled ? 'WhatsApp Service is ON. Click to turn OFF.' : 'WhatsApp Service is OFF. Click to turn ON.'}
              >
                <span
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: '50%',
                    background: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '11px',
                    fontWeight: 900,
                    color: isWhatsappEnabled ? '#059669' : '#475569',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.25)'
                  }}
                >
                  {isWhatsappEnabled ? '✓' : '✕'}
                </span>
                <span>{togglingWa ? 'Updating…' : (isWhatsappEnabled ? 'Service ON' : 'Service OFF')}</span>
              </button>
            </div>

            {/* Connection Status Badge */}
            {waStatus.connected ? (
              <span style={{ fontSize: '0.8rem', background: 'rgba(34,197,94,0.15)', color: 'var(--accent-emerald)', border: '1px solid #86efac', padding: '0.25rem 0.65rem', borderRadius: 20, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#22c55e' }}></span>
                Connected (+{waStatus.source_number || whatsappSourceMobile || 'Linked'})
              </span>
            ) : waStatus.status === 'qr_ready' ? (
              <span style={{ fontSize: '0.8rem', background: '#fef3c7', color: '#b45309', border: '1px solid #fde68a', padding: '0.25rem 0.65rem', borderRadius: 20, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#f59e0b' }}></span>
                Scan QR Code to Link
              </span>
            ) : waStatus.status === 'phone_offline' ? (
              <span style={{ fontSize: '0.8rem', background: '#ffedd5', color: '#c2410c', border: '1px solid #fdba74', padding: '0.25rem 0.65rem', borderRadius: 20, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#f97316' }}></span>
                Phone Offline / Waiting for Network
              </span>
            ) : waStatus.status === 'logged_out' ? (
              <span style={{ fontSize: '0.8rem', background: '#fee2e2', color: '#b91c1c', border: '1px solid #fca5a5', padding: '0.25rem 0.65rem', borderRadius: 20, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#ef4444' }}></span>
                Account Logged Out / Deleted
              </span>
            ) : (
              <span style={{ fontSize: '0.8rem', background: '#f1f5f9', color: '#475569', border: '1px solid #cbd5e1', padding: '0.25rem 0.65rem', borderRadius: 20, fontWeight: 600 }}>
                ⚪ Disconnected
              </span>
            )}
          </div>

          {/* Alert Notification Policy Banner */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              fontSize: '0.8rem',
              color: isWhatsappEnabled ? '#065f46' : '#475569',
              background: isWhatsappEnabled ? '#ecfdf5' : '#f8fafc',
              border: `1px solid ${isWhatsappEnabled ? '#a7f3d0' : '#e2e8f0'}`,
              padding: '0.45rem 0.8rem',
              borderRadius: 6,
              marginBottom: '0.85rem',
              lineHeight: 1.45
            }}
          >
            <span style={{ fontSize: '1rem', flexShrink: 0 }}>{isWhatsappEnabled ? '⏰' : '🔕'}</span>
            <span>
              {isWhatsappEnabled ? (
                <>
                  <strong>Service ON:</strong> When WhatsApp is disconnected or ready to connect (QR code active), an alert email is dispatched <strong>every 1 hour</strong> (<em>"Connect your WhatsApp to receive seamless notifications for your business"</em>).
                </>
              ) : (
                <>
                  <strong>Service OFF:</strong> An alert email is sent <strong>only 1 time</strong> after a disconnection (no hourly reminders).
                </>
              )}
            </span>
          </div>

          <p style={{ margin: '0 0 1rem 0', color: '#64748b', fontSize: '0.84rem' }}>
            Enter your WhatsApp mobile numbers below. After saving, a <strong>sample message</strong> will automatically be dispatched from your <strong>Source</strong> to the <strong>Destination</strong> number.
          </p>

          {/* 2 WhatsApp Fields */}
          <div className="form-grid" style={{ gridTemplateColumns: '1fr 1fr', marginBottom: '1rem' }}>
            <FloatingField
              label="Source WhatsApp Mobile Number"
              placeholder="e.g. 9489890471"
              maxLength={15}
              value={whatsappSourceMobile}
              onChange={(e) => setWhatsappSourceMobile(e.target.value.replace(/\D/g, ''))}
              helperText="Phone scanning the QR code / sending automated messages"
            />
            <FloatingField
              label="Destination WhatsApp Mobile Number"
              placeholder="e.g. 9876543210"
              maxLength={15}
              value={whatsappDestMobile}
              onChange={(e) => setWhatsappDestMobile(e.target.value.replace(/\D/g, ''))}
              helperText="Target phone receiving sample verification & alert messages"
            />
          </div>

          {/* QR Code Container */}
          {waStatus.status === 'qr_ready' && waStatus.qr_data_url && (
            <div style={{ background: '#f8fafc', border: '1.5px dashed #94a3b8', borderRadius: 10, padding: '1.25rem', marginBottom: '1rem', textAlign: 'center' }}>
              <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#1e293b', marginBottom: '0.5rem' }}>
                📷 Scan QR Code to Link Device
              </div>
              <p style={{ fontSize: '0.84rem', color: '#64748b', margin: '0 auto 1rem', maxWidth: 480, lineHeight: 1.5 }}>
                1. Open WhatsApp on your phone ({whatsappSourceMobile || 'Source device'}).<br/>
                2. Tap <strong>Linked Devices</strong> &rarr; <strong>Link a Device</strong>.<br/>
                3. Point your camera at this QR code to authenticate.
              </p>
              <div style={{ display: 'inline-block', background: '#ffffff', padding: '10px', borderRadius: 12, boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}>
                <img
                  src={waStatus.qr_data_url}
                  alt="WhatsApp Web QR Code"
                  style={{ width: 220, height: 220, display: 'block', borderRadius: 6 }}
                />
              </div>
              <div style={{ marginTop: '0.75rem', fontSize: '0.78rem', color: '#94a3b8' }}>
                QR code updates live. Once scanned, the status will automatically change to Connected.
              </div>
            </div>
          )}

          {/* Phone Offline alert */}
          {waStatus.status === 'phone_offline' && (
            <div style={{ background: '#fff7ed', border: '1px solid #fdba74', color: '#9a3412', padding: '0.75rem 1rem', borderRadius: 8, marginBottom: '1rem', fontSize: '0.85rem' }}>
              <strong>⚠ Phone Offline / Network Issue:</strong> The linked phone is currently offline or unreachable. Once the phone gets back to the internet, messages will resume. You can also click <strong>"🔄 Reconnect / Re-run"</strong> below.
            </div>
          )}

          {/* Logged Out / Account Deleted alert */}
          {waStatus.status === 'logged_out' && (
            <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', color: '#991b1b', padding: '0.75rem 1rem', borderRadius: 8, marginBottom: '1rem', fontSize: '0.85rem' }}>
              <strong>⛔ WhatsApp Account Unlinked or Deleted:</strong> The phone logged out or the account was deleted. Click <strong>"🔁 Reset Session & New QR"</strong> below to generate a new QR code.
            </div>
          )}

          {/* Feedback message banner */}
          {waTestMsg && (
            <div
              style={{
                padding: '0.6rem 0.9rem',
                borderRadius: 6,
                fontSize: '0.85rem',
                fontWeight: 600,
                marginBottom: '0.85rem',
                background: waTestMsg.type === 'success' ? '#dcfce7' : '#fee2e2',
                color: waTestMsg.type === 'success' ? '#15803d' : '#b91c1c',
                border: waTestMsg.type === 'success' ? '1px solid #86efac' : '1px solid #fca5a5'
              }}
            >
              {waTestMsg.type === 'success' ? '✓ ' : '✕ '} {waTestMsg.text}
            </div>
          )}

          {/* Actions */}
          <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <button
              type="button"
              onClick={handleTestWa}
              disabled={testingWa}
              style={{
                background: '#2563eb',
                color: '#ffffff',
                border: 'none',
                padding: '0.45rem 1.1rem',
                borderRadius: 6,
                fontSize: '0.85rem',
                fontWeight: 600,
                cursor: testingWa ? 'not-allowed' : 'pointer'
              }}
            >
              {testingWa ? '⚡ Sending Sample Message…' : '⚡ Test WhatsApp Message Now'}
            </button>

            <button
              type="button"
              onClick={handleTriggerOnlineWa}
              disabled={reconnectingWa}
              style={{
                background: '#16a34a',
                color: '#ffffff',
                border: 'none',
                padding: '0.45rem 1rem',
                borderRadius: 6,
                fontSize: '0.85rem',
                fontWeight: 700,
                cursor: reconnectingWa ? 'not-allowed' : 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4
              }}
              title="Sends presence ping to ensure session is actively online"
            >
              ⚡ Trigger Online
            </button>

            <button
              type="button"
              onClick={handleReconnectWa}
              disabled={reconnectingWa}
              style={{
                background: '#f8fafc',
                color: '#334155',
                border: '1px solid #cbd5e1',
                padding: '0.45rem 0.9rem',
                borderRadius: 6,
                fontSize: '0.85rem',
                fontWeight: 600,
                cursor: reconnectingWa ? 'not-allowed' : 'pointer'
              }}
            >
              {reconnectingWa ? '🔄 Reconnecting…' : '🔄 Reconnect / Re-run'}
            </button>

            <button
              type="button"
              onClick={handleResetWa}
              disabled={reconnectingWa}
              style={{
                background: '#fff1f2',
                color: '#be123c',
                border: '1px solid #fecdd3',
                padding: '0.45rem 0.9rem',
                borderRadius: 6,
                fontSize: '0.85rem',
                fontWeight: 600,
                cursor: reconnectingWa ? 'not-allowed' : 'pointer'
              }}
            >
              🔁 Reset Session & New QR
            </button>

            <Link
              to="/whatsapp-control"
              style={{
                background: '#eff6ff',
                color: '#1d4ed8',
                border: '1px solid #bfdbfe',
                padding: '0.45rem 0.9rem',
                borderRadius: 6,
                fontSize: '0.85rem',
                fontWeight: 700,
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4
              }}
            >
              📊 WhatsApp Control & Logs ↗
            </Link>
          </div>
        </div>

        {/* ── SMTP Mail Configuration ── */}
        <div className="card" style={{ marginBottom: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.5rem' }}>
            <h3 style={{ margin: 0 }}>📧 SMTP Mail Server Settings <span style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 400 }}>(Optional)</span></h3>
            <span style={{ fontSize: '0.78rem', background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', padding: '0.2rem 0.55rem', borderRadius: 5, fontWeight: 600 }}>
              Fallback to .env enabled
            </span>
          </div>
          <p style={{ margin: '0 0 1rem 0', color: '#64748b', fontSize: '0.84rem' }}>
            Configure your custom outgoing email credentials (e.g. for registration OTPs and notifications). If left blank, the system automatically uses the server <code>.env</code> settings.
          </p>

          <div className="form-grid" style={{ gridTemplateColumns: '2fr 1fr', marginBottom: '0.85rem' }}>
            <FloatingField
              label="SMTP Host / Server"
              value={smtpHost}
              onChange={(e) => setSmtpHost(e.target.value)}
            />
            <FloatingField
              type="number"
              label="SMTP Port"
              value={smtpPort}
              onChange={(e) => setSmtpPort(e.target.value)}
            />
          </div>

          <div className="form-grid" style={{ gridTemplateColumns: '1fr 1fr', marginBottom: '0.85rem' }}>
            <FloatingField
              label="SMTP Email / Username"
              value={smtpUser}
              onChange={(e) => setSmtpUser(e.target.value)}
            />
            <FloatingField
              type="password"
              label="SMTP Password / App Password"
              value={smtpPass}
              onChange={(e) => setSmtpPass(e.target.value)}
            />
          </div>

          <div className="form-grid" style={{ gridTemplateColumns: '1fr', marginBottom: '0.85rem' }}>
            <FloatingField
              label="Sender Display Name"
              value={smtpFromName}
              onChange={(e) => setSmtpFromName(e.target.value)}
            />
          </div>

          {smtpTestMsg && (
            <div
              style={{
                padding: '0.6rem 0.9rem',
                borderRadius: 6,
                fontSize: '0.85rem',
                fontWeight: 600,
                marginBottom: '0.85rem',
                background: smtpTestMsg.type === 'success' ? '#dcfce7' : '#fee2e2',
                color: smtpTestMsg.type === 'success' ? '#15803d' : '#b91c1c',
                border: smtpTestMsg.type === 'success' ? '1px solid #86efac' : '1px solid #fca5a5'
              }}
            >
              {smtpTestMsg.type === 'success' ? '✓ ' : '✕ '} {smtpTestMsg.text}
            </div>
          )}

          <button
            type="button"
            onClick={handleTestSmtp}
            disabled={testingSmtp}
            style={{
              background: '#f8fafc',
              color: '#334155',
              border: '1px solid #cbd5e1',
              padding: '0.45rem 1rem',
              borderRadius: 6,
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: testingSmtp ? 'not-allowed' : 'pointer'
            }}
          >
            {testingSmtp ? '⚡ Testing Connection…' : '⚡ Test SMTP Connection'}
          </button>
        </div>

        {/* ── Section 4: Legal & System Branding ── */}
        <div className="card" style={{ marginBottom: '1.5rem', borderLeft: '4px solid #8b5cf6' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '1.25rem' }}>⚖️</span>
            <h2 style={{ fontSize: '1.1rem', margin: 0, color: '#1e293b' }}>
              Legal & System Branding (Powered by RUDS & Policies)
            </h2>
          </div>
          <p style={{ color: '#64748b', fontSize: '0.84rem', marginTop: 0, marginBottom: '1.25rem' }}>
            Configure software attribution, copyright notices, and legal compliance policies displayed in system footers.
          </p>

          <div className="form-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', marginBottom: '1rem' }}>
            <label>
              Powered By (Company / Developer Name)
              <input
                type="text"
                value={poweredByName}
                onChange={(e) => setPoweredByName(e.target.value)}
                placeholder="e.g. RUDS"
              />
            </label>

            <label>
              Powered By Website / Link URL
              <input
                type="text"
                value={poweredByUrl}
                onChange={(e) => setPoweredByUrl(e.target.value)}
                placeholder="e.g. https://ruds.in"
              />
            </label>

            <label>
              ERP System Version
              <input
                type="text"
                value={softwareVersion}
                onChange={(e) => setSoftwareVersion(e.target.value)}
                placeholder="e.g. v1.0.0"
              />
            </label>
          </div>

          {/* Powered By Logo Upload */}
          <div style={{ marginBottom: '1.25rem', padding: '1rem', background: '#f8fafc', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
            <label style={{ display: 'block', fontWeight: 700, color: '#334155', marginBottom: '0.35rem', fontSize: '0.88rem' }}>
              🖼️ Powered By Company Logo (RUDS Logo)
            </label>
            <p style={{ margin: '0 0 0.85rem 0', fontSize: '0.8rem', color: '#64748b' }}>
              Upload the company/developer logo to appear dynamically in the dashboard footer and all page footers next to &quot;Powered by {poweredByName}&quot;.
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
              {(poweredByLogoPreview || poweredByLogo) ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', background: '#ffffff', padding: '0.5rem 0.85rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
                  <img
                    src={poweredByLogoPreview || getImageUrl(poweredByLogo, 'thumb')}
                    alt="Powered By Logo"
                    style={{ maxHeight: '38px', maxWidth: '120px', objectFit: 'contain' }}
                    onError={(e) => { e.currentTarget.style.display = 'none'; }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setPoweredByLogoFile(null);
                      setPoweredByLogoPreview(null);
                      setPoweredByLogo('');
                    }}
                    style={{ background: '#fee2e2', color: '#b91c1c', border: 'none', borderRadius: '4px', padding: '0.3rem 0.6rem', fontSize: '0.75rem', cursor: 'pointer', fontWeight: 700 }}
                  >
                    Remove Logo
                  </button>
                </div>
              ) : (
                <div style={{ fontSize: '0.82rem', color: '#94a3b8', fontStyle: 'italic' }}>
                  No logo uploaded yet. Default symbol and text will be displayed.
                </div>
              )}
              <label
                style={{
                  background: '#ffffff',
                  border: '1px dashed #3b82f6',
                  color: '#2563eb',
                  padding: '0.5rem 0.95rem',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '0.82rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  transition: 'background 0.15s'
                }}
              >
                <span>📁</span>
                <span>{(poweredByLogoPreview || poweredByLogo) ? 'Change Logo Image' : 'Upload Logo Image'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setPoweredByLogoFile(file);
                      setPoweredByLogoPreview(URL.createObjectURL(file));
                    }
                  }}
                />
              </label>
            </div>
          </div>

          <div className="form-grid" style={{ gridTemplateColumns: '1fr', marginBottom: '1.25rem' }}>
            <label>
              Copyright Notice
              <input
                type="text"
                value={copyrightText}
                onChange={(e) => setCopyrightText(e.target.value)}
                placeholder={`e.g. © ${new Date().getFullYear()} ${companyName || 'Wall Dec'}. All rights reserved.`}
              />
            </label>
          </div>

          {/* Privacy Policy */}
          <div style={{ marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.4rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <label style={{ margin: 0, fontWeight: 700, color: '#334155', fontSize: '0.88rem' }}>
                🔒 Privacy Policy Document
              </label>
              <button
                type="button"
                onClick={() => setPrivacyPolicy(getDefaultPrivacyPolicy(companyName || 'Our Company'))}
                style={{
                  background: '#f1f5f9',
                  border: '1px solid #cbd5e1',
                  borderRadius: 6,
                  padding: '0.25rem 0.6rem',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  color: '#475569',
                  cursor: 'pointer'
                }}
              >
                📄 Reset to Standard Template
              </button>
            </div>
            <textarea
              rows={8}
              value={privacyPolicy}
              onChange={(e) => setPrivacyPolicy(e.target.value)}
              placeholder="Enter official ERP privacy policy text..."
              style={{
                width: '100%',
                padding: '0.75rem',
                borderRadius: 8,
                border: '1px solid #cbd5e1',
                fontFamily: 'monospace',
                fontSize: '0.85rem',
                lineHeight: 1.5,
                boxSizing: 'border-box'
              }}
            />
          </div>

          {/* Terms of Service */}
          <div style={{ marginBottom: '0.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.4rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <label style={{ margin: 0, fontWeight: 700, color: '#334155', fontSize: '0.88rem' }}>
                📜 Terms of Service & Usage
              </label>
              <button
                type="button"
                onClick={() => setTermsAndConditions(getDefaultTerms(companyName || 'Our Company'))}
                style={{
                  background: '#f1f5f9',
                  border: '1px solid #cbd5e1',
                  borderRadius: 6,
                  padding: '0.25rem 0.6rem',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  color: '#475569',
                  cursor: 'pointer'
                }}
              >
                📜 Reset to Standard Template
              </button>
            </div>
            <textarea
              rows={8}
              value={termsAndConditions}
              onChange={(e) => setTermsAndConditions(e.target.value)}
              placeholder="Enter official ERP terms and conditions..."
              style={{
                width: '100%',
                padding: '0.75rem',
                borderRadius: 8,
                border: '1px solid #cbd5e1',
                fontFamily: 'monospace',
                fontSize: '0.85rem',
                lineHeight: 1.5,
                boxSizing: 'border-box'
              }}
            />
          </div>
        </div>

        {error && <div className="field-error">{error}</div>}
        {success && <div className="success">{success}</div>}

        <button
          type="submit"
          disabled={saving}
          style={{ background: '#16a34a', color: '#fff', padding: '0.65rem 1.5rem', fontWeight: 700, fontSize: '0.95rem', borderRadius: 6, marginTop: '0.5rem', cursor: 'pointer' }}
        >
          {saving ? 'Saving…' : hasCompany ? '💾 Update Company Details' : '✅ Register Company'}
        </button>
      </form>
    </div>
  );
}
