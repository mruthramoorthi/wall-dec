import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { getCompany } from '../api/company.js';
import { getImageUrl } from '../utils/apiConfig.js';
import LegalModal from './LegalModal.jsx';

export default function AppFooter({ company: propCompany = null }) {
  const location = useLocation();

  const [company, setCompany] = useState(() => {
    if (propCompany) return propCompany;
    try {
      const stored = localStorage.getItem('cached_company_info');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const [legalModalOpen, setLegalModalOpen] = useState(false);
  const [legalModalTab, setLegalModalTab] = useState('privacy');

  // Load latest company data from DB and keep synchronized
  useEffect(() => {
    let isMounted = true;

    const fetchCompanyData = async () => {
      try {
        const res = await getCompany();
        if (isMounted && res?.data) {
          setCompany(res.data);
          try {
            localStorage.setItem('cached_company_info', JSON.stringify(res.data));
          } catch {}
        }
      } catch {
        // Fallback to cached or defaults
      }
    };

    fetchCompanyData();

    // Listen for custom company update events (e.g. from CompanyRegistration page)
    const handleCompanyUpdate = (e) => {
      if (e?.detail) {
        setCompany(e.detail);
        try {
          localStorage.setItem('cached_company_info', JSON.stringify(e.detail));
        } catch {}
      } else {
        fetchCompanyData();
      }
    };

    window.addEventListener('company_updated', handleCompanyUpdate);
    return () => {
      isMounted = false;
      window.removeEventListener('company_updated', handleCompanyUpdate);
    };
  }, []);

  const isDashboard = location.pathname === '/dashboard' || location.pathname === '/';
  const companyName = company?.company_name || 'A3 Wall Decor';
  const poweredBy = company?.powered_by_name || 'RUDS';
  const poweredByUrl = company?.powered_by_url || 'https://ruds.in';
  const poweredByLogo = company?.powered_by_logo;
  const version = company?.software_version || 'v1.0.0';
  const currentYear = new Date().getFullYear();
  const copyright = company?.copyright_text || `© ${currentYear} ${companyName}. All rights reserved.`;

  const openLegal = (tab) => {
    setLegalModalTab(tab);
    setLegalModalOpen(true);
  };

  const renderRudsLogo = () => (
    <svg width="20" height="20" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ flexShrink: 0, borderRadius: '4px' }}>
      <rect width="40" height="40" rx="10" fill="url(#rudsGradFooter)" />
      <path d="M12 28V12H21C24.5 12 27 14 27 17.5C27 20 25.5 21.8 23 22.5L28 28H23.2L19 23H16V28H12ZM16 19.5H20.5C22 19.5 23 18.7 23 17.5C23 16.3 22 15.5 20.5 15.5H16V19.5Z" fill="#FFFFFF" />
      <defs>
        <linearGradient id="rudsGradFooter" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop stopColor="#2563EB" />
          <stop offset="1" stopColor="#4F46E5" />
        </linearGradient>
      </defs>
    </svg>
  );

  const poweredByContent = (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', verticalAlign: 'middle' }}>
      {poweredByLogo ? (
        <img
          src={getImageUrl(poweredByLogo, 'icon')}
          alt={poweredBy}
          style={{
            height: '22px',
            maxWidth: '85px',
            objectFit: 'contain',
            borderRadius: '3px',
            display: 'inline-block'
          }}
          onError={(e) => { e.currentTarget.style.display = 'none'; }}
        />
      ) : poweredBy?.toUpperCase() === 'RUDS' ? (
        renderRudsLogo()
      ) : (
        <span style={{ fontSize: '0.95rem', lineHeight: 1 }}>⚡</span>
      )}
      <span style={{ fontWeight: 800, color: 'var(--text-heading, #1e293b)', letterSpacing: '0.02em' }}>
        {poweredBy}
      </span>
      {poweredByUrl && (
        <span style={{ fontSize: '0.72rem', color: 'var(--accent-primary, #2563eb)', opacity: 0.7 }}>↗</span>
      )}
    </div>
  );

  const poweredByLink = poweredByUrl ? (
    <a
      href={poweredByUrl.startsWith('http') ? poweredByUrl : `https://${poweredByUrl}`}
      target="_blank"
      rel="noopener noreferrer"
      style={{
        textDecoration: 'none',
        display: 'inline-flex',
        alignItems: 'center',
        transition: 'transform 0.15s ease'
      }}
      title={`Powered by ${poweredBy}`}
      onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-1px)'; }}
      onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; }}
    >
      {poweredByContent}
    </a>
  ) : (
    poweredByContent
  );

  return (
    <>
      {/* ── Fixed ERP Global Bottom Footer (1 cm attached, non-scrollable) ── */}
      <footer className="erp-fixed-footer">
        {/* Left: Copyright & Version */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', overflow: 'hidden', whiteSpace: 'nowrap' }}>
          <span style={{ fontWeight: 600, color: 'var(--text-secondary, #334155)' }}>
            {copyright}
          </span>
          <span
            style={{
              fontSize: '0.72rem',
              background: 'var(--bg-card-subtle, #f1f5f9)',
              color: 'var(--text-secondary, #475569)',
              padding: '0.1rem 0.45rem',
              borderRadius: '999px',
              fontWeight: 700,
              border: '1px solid var(--border-card, #e2e8f0)'
            }}
          >
            ERP {version}
          </span>
          <button
            type="button"
            className="mobile-only-legal-btn"
            onClick={() => openLegal('privacy')}
            style={{
              background: 'none',
              border: 'none',
              padding: 0,
              color: 'var(--accent-primary, #2563eb)',
              cursor: 'pointer',
              fontSize: '0.75rem',
              textDecoration: 'underline'
            }}
          >
            Legal
          </button>
        </div>

        {/* Center: Legal Policies & Links (hidden on mobile) */}
        <div className="erp-fixed-footer-center" style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <button
            type="button"
            onClick={() => openLegal('privacy')}
            style={{
              background: 'none',
              border: 'none',
              padding: '0.2rem 0.4rem',
              color: 'var(--text-secondary, #475569)',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '0.8rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.25rem',
              borderRadius: '4px',
              transition: 'color 0.15s'
            }}
            onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--accent-primary, #2563eb)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--text-secondary, #475569)'; }}
          >
            <span>🔒</span>
            <span>Privacy Policy</span>
          </button>
          <span style={{ color: 'var(--border-input, #cbd5e1)' }}>•</span>
          <button
            type="button"
            onClick={() => openLegal('terms')}
            style={{
              background: 'none',
              border: 'none',
              padding: '0.2rem 0.4rem',
              color: 'var(--text-secondary, #475569)',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '0.8rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.25rem',
              borderRadius: '4px',
              transition: 'color 0.15s'
            }}
            onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--accent-primary, #2563eb)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--text-secondary, #475569)'; }}
          >
            <span>📜</span>
            <span>Terms of Service</span>
          </button>
        </div>

        {/* Right: Powered by Company badge with logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexShrink: 0 }}>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted, #64748b)' }}>Powered by</span>
          {poweredByLink}
        </div>
      </footer>

      {/* Interactive Legal Documents Dialog */}
      <LegalModal
        isOpen={legalModalOpen}
        onClose={() => setLegalModalOpen(false)}
        company={company}
        initialTab={legalModalTab}
      />
    </>
  );
}
