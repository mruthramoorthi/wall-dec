import { useState, useEffect, useCallback, useRef } from 'react';

/**
 * Pings public internet probes using no-cors HEAD requests.
 * In any browser, if there is real WAN internet, this succeeds.
 * If offline or no WAN route, fetch throws a TypeError / NetworkError.
 */
async function testClientInternet(timeoutMs = 3000) {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return false;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    await Promise.any([
      fetch('https://www.google.com/generate_204', {
        method: 'HEAD',
        mode: 'no-cors',
        cache: 'no-store',
        signal: controller.signal
      }),
      fetch('https://www.gstatic.com/generate_204', {
        method: 'HEAD',
        mode: 'no-cors',
        cache: 'no-store',
        signal: controller.signal
      }),
      fetch('https://cloudflare.com/cdn-cgi/trace', {
        method: 'HEAD',
        mode: 'no-cors',
        cache: 'no-store',
        signal: controller.signal
      })
    ]);
    clearTimeout(timeoutId);
    return true;
  } catch {
    clearTimeout(timeoutId);
    return false;
  }
}

/**
 * Pings backend /api/health which also performs a server-side DNS resolution
 * to test if the server environment can reach the internet.
 */
async function testBackendHealth(timeoutMs = 3000) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`/api/health?_t=${Date.now()}`, {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal
    });
    clearTimeout(timeoutId);
    if (!res.ok) return { reachable: false, internet: false };
    const data = await res.json().catch(() => ({}));
    return { reachable: true, internet: data.internet === true };
  } catch {
    clearTimeout(timeoutId);
    return { reachable: false, internet: false };
  }
}

/**
 * NetworkStatusNotifier
 * Detects true internet connectivity across both browser events, public WAN probes,
 * and server-side reachability.
 */
export default function NetworkStatusNotifier() {
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));
  const [showBanner, setShowBanner] = useState(() => (typeof navigator !== 'undefined' ? !navigator.onLine : false));
  const [isRestored, setIsRestored] = useState(false);
  const [checking, setChecking] = useState(false);
  const [checkFeedback, setCheckFeedback] = useState('');
  const [isMinimized, setIsMinimized] = useState(false);
  const [shake, setShake] = useState(false);
  const restoreTimerRef = useRef(null);

  const triggerShake = () => {
    setShake(true);
    setTimeout(() => setShake(false), 500);
  };

  const checkConnectivity = useCallback(async () => {
    setChecking(true);
    setCheckFeedback('');

    // Step 1: Immediate check against browser hardware / network state
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setIsOnline(false);
      setIsRestored(false);
      setShowBanner(true);
      setCheckFeedback('No internet connection. Your device or Wi-Fi is currently offline.');
      setChecking(false);
      triggerShake();
      return;
    }

    // Step 2: Probe actual external internet connectivity concurrently
    const [clientHasInternet, backendStatus] = await Promise.all([
      testClientInternet(3000),
      testBackendHealth(3000)
    ]);

    // To be considered online, either the browser can reach public internet probes,
    // or the backend confirms live external internet access.
    // If neither has internet access, it is offline.
    const hasRealInternet = clientHasInternet || backendStatus.internet;

    if (hasRealInternet) {
      setIsOnline(true);
      setIsRestored(true);
      setShowBanner(true);
      setIsMinimized(false);
      setCheckFeedback('');

      if (restoreTimerRef.current) clearTimeout(restoreTimerRef.current);
      restoreTimerRef.current = setTimeout(() => {
        setShowBanner(false);
        setIsRestored(false);
      }, 3500);
    } else {
      // STILL OFFLINE: Keep red banner visible! Do NOT show green restored state!
      setIsOnline(false);
      setIsRestored(false);
      setShowBanner(true);
      setCheckFeedback('No internet connection detected. Please verify your Wi-Fi, Ethernet, or mobile data.');
      triggerShake();
    }

    setChecking(false);
  }, []);

  useEffect(() => {
    const handleOnline = () => {
      // Browser triggered 'online' event (e.g. Wi-Fi reconnected).
      // Validate that real internet traffic is actually flowing before showing restored!
      checkConnectivity();
    };

    const handleOffline = () => {
      if (restoreTimerRef.current) clearTimeout(restoreTimerRef.current);
      setIsOnline(false);
      setIsRestored(false);
      setShowBanner(true);
      setIsMinimized(false);
      setCheckFeedback('Internet disconnected. You are currently offline.');
    };

    const handleAppNetworkOffline = (e) => {
      if (restoreTimerRef.current) clearTimeout(restoreTimerRef.current);
      setIsOnline(false);
      setIsRestored(false);
      setShowBanner(true);
      if (e?.detail?.message) {
        setCheckFeedback(e.detail.message);
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('app_network_offline', handleAppNetworkOffline);

    // Initial check if opened offline
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setIsOnline(false);
      setShowBanner(true);
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('app_network_offline', handleAppNetworkOffline);
      if (restoreTimerRef.current) clearTimeout(restoreTimerRef.current);
    };
  }, [checkConnectivity]);

  if (!showBanner) return null;

  // Minimized badge shown when user closed full banner but is still offline
  if (isMinimized && !isOnline) {
    return (
      <div
        onClick={() => setIsMinimized(false)}
        role="button"
        tabIndex={0}
        title="Click to check internet connection status"
        style={{
          position: 'fixed',
          top: 12,
          right: 16,
          zIndex: 99999,
          background: '#dc2626',
          color: '#ffffff',
          padding: '0.45rem 0.95rem',
          borderRadius: 20,
          boxShadow: '0 4px 14px rgba(220, 38, 38, 0.45)',
          display: 'flex',
          alignItems: 'center',
          gap: '0.45rem',
          fontSize: '0.8rem',
          fontWeight: 700,
          cursor: 'pointer',
          letterSpacing: '0.02em',
          animation: 'netPulse 2s infinite'
        }}
      >
        <span style={{ fontSize: '0.92rem' }}>⚠️</span>
        <span>Offline — Tap to Retry</span>
        <style>{`
          @keyframes netPulse {
            0%, 100% { opacity: 1; transform: scale(1); }
            50% { opacity: 0.85; transform: scale(0.97); }
          }
        `}</style>
      </div>
    );
  }

  const isSuccess = isOnline && isRestored;

  return (
    <div
      role="alert"
      aria-live="assertive"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 99999,
        background: isSuccess
          ? 'linear-gradient(90deg, #15803d 0%, #16a34a 100%)'
          : 'linear-gradient(90deg, #991b1b 0%, #dc2626 50%, #b91c1c 100%)',
        color: '#ffffff',
        boxShadow: isSuccess
          ? '0 3px 12px rgba(22, 163, 74, 0.35)'
          : '0 4px 18px rgba(220, 38, 38, 0.5)',
        padding: '0.75rem 1.25rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '0.75rem',
        fontSize: '0.86rem',
        animation: shake ? 'netShake 0.45s ease-in-out' : 'netSlideDown 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
        fontFamily: 'inherit'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1, minWidth: 260 }}>
        {/* Status Icon */}
        <div
          style={{
            width: 34,
            height: 34,
            borderRadius: '50%',
            background: 'rgba(255, 255, 255, 0.22)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}
        >
          {isSuccess ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          ) : (
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
              <line x1="1" y1="1" x2="23" y2="23" />
              <path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55" />
              <path d="M5 12.55a10.94 10.94 0 0 1 5.17-2.39" />
              <path d="M10.71 5.05A16 16 0 0 1 22.58 9" />
              <path d="M1.42 9a15.91 15.91 0 0 1 4.7-2.88" />
              <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
              <line x1="12" y1="20" x2="12.01" y2="20" />
            </svg>
          )}
        </div>

        {/* Text Details */}
        <div>
          <div style={{ fontWeight: 800, fontSize: '0.92rem', letterSpacing: '0.01em', lineHeight: 1.25 }}>
            {isSuccess ? 'Internet Connection Restored' : 'No Internet Connection'}
          </div>
          <div style={{ fontSize: '0.79rem', opacity: 0.94, marginTop: 2 }}>
            {isSuccess
              ? 'You are back online. All data synchronization is active.'
              : checkFeedback || 'You are currently offline. Please check your network or Wi-Fi. New changes cannot be saved.'}
          </div>
        </div>
      </div>

      {/* Action Controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
        {!isSuccess && (
          <button
            type="button"
            onClick={checkConnectivity}
            disabled={checking}
            style={{
              background: '#ffffff',
              color: '#b91c1c',
              border: 'none',
              borderRadius: 6,
              padding: '0.45rem 0.95rem',
              fontSize: '0.8rem',
              fontWeight: 800,
              cursor: checking ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              boxShadow: '0 2px 6px rgba(0, 0, 0, 0.2)',
              opacity: checking ? 0.75 : 1,
              transition: 'all 0.15s ease'
            }}
          >
            {checking ? (
              <>
                <span
                  style={{
                    display: 'inline-block',
                    width: 13,
                    height: 13,
                    border: '2px solid #b91c1c',
                    borderTopColor: 'transparent',
                    borderRadius: '50%',
                    animation: 'netSpin 0.6s linear infinite'
                  }}
                />
                <span>Verifying Internet...</span>
              </>
            ) : (
              <>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="23 4 23 10 17 10" />
                  <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
                </svg>
                <span>Retry Connection</span>
              </>
            )}
          </button>
        )}

        {/* Close / Minimize button */}
        <button
          type="button"
          onClick={() => {
            if (isSuccess) {
              setShowBanner(false);
              setIsRestored(false);
            } else {
              setIsMinimized(true);
            }
          }}
          title={isSuccess ? 'Dismiss' : 'Minimize alert'}
          aria-label="Dismiss banner"
          style={{
            background: 'rgba(255, 255, 255, 0.22)',
            border: 'none',
            color: '#ffffff',
            borderRadius: 6,
            width: 30,
            height: 30,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '0.95rem',
            lineHeight: 1
          }}
        >
          ✕
        </button>
      </div>

      <style>{`
        @keyframes netSlideDown {
          from {
            transform: translateY(-100%);
            opacity: 0;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }
        @keyframes netSpin {
          to { transform: rotate(360deg); }
        }
        @keyframes netShake {
          0%, 100% { transform: translateX(0); }
          20%, 60% { transform: translateX(-8px); }
          40%, 80% { transform: translateX(8px); }
        }
      `}</style>
    </div>
  );
}
