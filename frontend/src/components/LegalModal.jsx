import { useState, useEffect } from 'react';
import { getDefaultPrivacyPolicy, getDefaultTerms } from '../data/legalDefaults.js';
import { getImageUrl } from '../utils/apiConfig.js';

export default function LegalModal({
  isOpen,
  onClose,
  company = null,
  initialTab = 'privacy'
}) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setCopied(false);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const companyName = company?.company_name || 'Our Company';
  const poweredBy = company?.powered_by_name || 'RUDS';
  const poweredByUrl = company?.powered_by_url || 'https://ruds.in';
  const version = company?.software_version || 'v1.0.0';

  const privacyText = company?.privacy_policy || getDefaultPrivacyPolicy(companyName);
  const termsText = company?.terms_and_conditions || getDefaultTerms(companyName);

  const currentContent = activeTab === 'privacy' ? privacyText : termsText;
  const currentTitle = activeTab === 'privacy' ? 'Privacy Policy' : 'Terms of Service';

  const handleCopy = () => {
    navigator.clipboard.writeText(currentContent).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  };

  const handlePrint = () => {
    const printWin = window.open('', '_blank', 'width=800,height=700');
    if (!printWin) return;
    printWin.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${companyName} - ${currentTitle}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; line-height: 1.6; color: #1e293b; padding: 2rem; max-width: 800px; margin: auto; }
            h1 { font-size: 1.4rem; color: #0f172a; border-bottom: 2px solid #e2e8f0; padding-bottom: 0.5rem; }
            .meta { font-size: 0.85rem; color: #64748b; margin-bottom: 1.5rem; }
            pre { white-space: pre-wrap; font-family: inherit; font-size: 0.95rem; }
            .footer { margin-top: 2rem; border-top: 1px solid #e2e8f0; padding-top: 1rem; font-size: 0.8rem; color: #94a3b8; display: flex; justify-content: space-between; }
          </style>
        </head>
        <body>
          <h1>${companyName} - ${currentTitle}</h1>
          <div class="meta">ERP Software ${version} | Confidential Internal Operations</div>
          <pre>${currentContent}</pre>
          <div class="footer">
            <span>Powered by ${poweredBy}</span>
            <span>Printed on ${new Date().toLocaleDateString()}</span>
          </div>
          <script>
            window.onload = function() { window.print(); window.close(); }
          </script>
        </body>
      </html>
    `);
    printWin.document.close();
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.72)',
        backdropFilter: 'blur(4px)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
        animation: 'legalFadeIn 0.18s ease-out'
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={{
          background: '#ffffff',
          borderRadius: '16px',
          width: '100%',
          maxWidth: '780px',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
          overflow: 'hidden',
          border: '1px solid #e2e8f0'
        }}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: '1.25rem 1.5rem',
            borderBottom: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'linear-gradient(to right, #f8fafc, #ffffff)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: '10px',
                background: '#eff6ff',
                color: '#2563eb',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.25rem',
                border: '1px solid #bfdbfe'
              }}
            >
              ⚖️
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.15rem', color: '#0f172a', fontWeight: 800 }}>
                Legal & Compliance Documents
              </h2>
              <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                {companyName} • ERP {version}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: '#f1f5f9',
              border: 'none',
              borderRadius: '8px',
              width: 32,
              height: 32,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1rem',
              color: '#64748b',
              cursor: 'pointer',
              transition: 'background 0.15s'
            }}
            title="Close (Esc)"
          >
            ✕
          </button>
        </div>

        {/* Tab Navigation */}
        <div
          style={{
            display: 'flex',
            borderBottom: '1px solid #e2e8f0',
            background: '#f8fafc',
            padding: '0 1.5rem'
          }}
        >
          <button
            type="button"
            onClick={() => setActiveTab('privacy')}
            style={{
              padding: '0.85rem 1.25rem',
              background: 'none',
              border: 'none',
              borderBottom: activeTab === 'privacy' ? '3px solid #2563eb' : '3px solid transparent',
              color: activeTab === 'privacy' ? '#2563eb' : '#64748b',
              fontWeight: activeTab === 'privacy' ? 700 : 500,
              fontSize: '0.9rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              transition: 'all 0.15s'
            }}
          >
            <span>🔒</span>
            <span>Privacy Policy</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('terms')}
            style={{
              padding: '0.85rem 1.25rem',
              background: 'none',
              border: 'none',
              borderBottom: activeTab === 'terms' ? '3px solid #2563eb' : '3px solid transparent',
              color: activeTab === 'terms' ? '#2563eb' : '#64748b',
              fontWeight: activeTab === 'terms' ? 700 : 500,
              fontSize: '0.9rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              transition: 'all 0.15s'
            }}
          >
            <span>📜</span>
            <span>Terms of Service</span>
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div
          style={{
            padding: '1.5rem',
            overflowY: 'auto',
            flex: 1,
            backgroundColor: '#ffffff',
            lineHeight: 1.7,
            color: '#334155',
            fontSize: '0.92rem'
          }}
        >
          <div
            style={{
              whiteSpace: 'pre-wrap',
              fontFamily: 'inherit',
              wordBreak: 'break-word',
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: '10px',
              padding: '1.25rem'
            }}
          >
            {currentContent}
          </div>
        </div>

        {/* Modal Footer */}
        <div
          style={{
            padding: '1rem 1.5rem',
            borderTop: '1px solid #e2e8f0',
            background: '#f8fafc',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
            flexWrap: 'wrap'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.82rem', color: '#64748b' }}>
            <span>Powered by</span>
            {company?.powered_by_logo ? (
              <img
                src={getImageUrl(company.powered_by_logo, 'icon')}
                alt={poweredBy}
                style={{ height: '20px', maxWidth: '75px', objectFit: 'contain' }}
                onError={(e) => { e.currentTarget.style.display = 'none'; }}
              />
            ) : poweredBy?.toUpperCase() === 'RUDS' ? (
              <svg width="18" height="18" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ flexShrink: 0, borderRadius: '3px' }}>
                <rect width="40" height="40" rx="10" fill="#2563EB" />
                <path d="M12 28V12H21C24.5 12 27 14 27 17.5C27 20 25.5 21.8 23 22.5L28 28H23.2L19 23H16V28H12ZM16 19.5H20.5C22 19.5 23 18.7 23 17.5C23 16.3 22 15.5 20.5 15.5H16V19.5Z" fill="#FFFFFF" />
              </svg>
            ) : null}
            {poweredByUrl ? (
              <a
                href={poweredByUrl.startsWith('http') ? poweredByUrl : `https://${poweredByUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  fontWeight: 700,
                  color: '#2563eb',
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.2rem'
                }}
              >
                <span>{poweredBy}</span>
                <span style={{ fontSize: '0.75rem' }}>↗</span>
              </a>
            ) : (
              <span style={{ fontWeight: 700, color: '#0f172a' }}>{poweredBy}</span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <button
              type="button"
              onClick={handleCopy}
              style={{
                background: '#ffffff',
                border: '1px solid #cbd5e1',
                borderRadius: '8px',
                padding: '0.45rem 0.85rem',
                fontSize: '0.82rem',
                fontWeight: 600,
                color: '#334155',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem'
              }}
              title="Copy text to clipboard"
            >
              <span>{copied ? '✓' : '📋'}</span>
              <span>{copied ? 'Copied!' : 'Copy Text'}</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              style={{
                background: '#ffffff',
                border: '1px solid #cbd5e1',
                borderRadius: '8px',
                padding: '0.45rem 0.85rem',
                fontSize: '0.82rem',
                fontWeight: 600,
                color: '#334155',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem'
              }}
              title="Print document"
            >
              <span>🖨️</span>
              <span>Print</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              style={{
                background: '#2563eb',
                border: 'none',
                borderRadius: '8px',
                padding: '0.45rem 1.15rem',
                fontSize: '0.82rem',
                fontWeight: 700,
                color: '#ffffff',
                cursor: 'pointer'
              }}
            >
              Close
            </button>
          </div>
        </div>
      </div>
      <style>{`
        @keyframes legalFadeIn {
          from { opacity: 0; transform: scale(0.98); }
          to { opacity: 1; transform: scale(1); }
        }
      `}</style>
    </div>
  );
}
