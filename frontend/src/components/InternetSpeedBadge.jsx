import React, { useState, useEffect, useRef, useCallback } from 'react';
import './InternetSpeedBadge.css';

/**
 * InternetSpeedBadge
 * Displays real-time internet speed & latency telemetry right next to the "Inventory ERP" brand.
 * Supports active speed & ping probing via Cloudflare edge CDN, navigator.connection telemetry,
 * and offline/LAN detection.
 */
export default function InternetSpeedBadge({ compact = false, alignRight = false, className = '' }) {
  const [speed, setSpeed] = useState(() => {
    // Initial guess from Browser Network API if available
    const navConn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    return navConn && navConn.downlink ? Number(navConn.downlink) : null;
  });

  const [ping, setPing] = useState(() => {
    const navConn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    return navConn && navConn.rtt ? Number(navConn.rtt) : null;
  });

  const [effectiveType, setEffectiveType] = useState(() => {
    const navConn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    return navConn && navConn.effectiveType ? navConn.effectiveType : '4g';
  });

  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));
  const [isTesting, setIsTesting] = useState(false);
  const [lastTested, setLastTested] = useState(null);
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const [networkQuality, setNetworkQuality] = useState('good'); // 'excellent' | 'good' | 'fair' | 'poor' | 'offline'

  const containerRef = useRef(null);
  const testInProgressRef = useRef(false);

  // Compute overall network quality
  const evaluateQuality = useCallback((spd, lat, online) => {
    if (!online) return 'offline';
    if (spd !== null) {
      if (spd >= 10 && (lat === null || lat < 120)) return 'excellent';
      if (spd >= 4 && (lat === null || lat < 220)) return 'good';
      if (spd >= 1 || (lat !== null && lat < 400)) return 'fair';
      return 'poor';
    }
    if (lat !== null) {
      if (lat < 80) return 'excellent';
      if (lat < 180) return 'good';
      if (lat < 400) return 'fair';
      return 'poor';
    }
    return 'good';
  }, []);

  // Run a lightweight speed & latency test
  const runSpeedTest = useCallback(async () => {
    if (testInProgressRef.current) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setIsOnline(false);
      setNetworkQuality('offline');
      return;
    }

    testInProgressRef.current = true;
    setIsTesting(true);

    let measuredPing = null;
    let measuredSpeed = null;
    let onlineStatus = true;

    // 1. Measure Latency (0-byte edge probe)
    try {
      const pingController = new AbortController();
      const pingTimeout = setTimeout(() => pingController.abort(), 4000);
      const pingStart = performance.now();

      const pingRes = await fetch(`https://speed.cloudflare.com/__down?bytes=0&t=${Date.now()}`, {
        mode: 'cors',
        cache: 'no-store',
        signal: pingController.signal
      });
      clearTimeout(pingTimeout);

      if (pingRes.ok) {
        measuredPing = Math.round(performance.now() - pingStart);
        setPing(measuredPing);
      }
    } catch {
      // If external probe fails, try local ping fallback to detect if user has local LAN
      try {
        const localPingStart = performance.now();
        await fetch(`/favicon.ico?t=${Date.now()}`, { cache: 'no-store' });
        measuredPing = Math.round(performance.now() - localPingStart);
        setPing(measuredPing);
      } catch {
        onlineStatus = false;
      }
    }

    // 2. Measure Speed (Download throughput with 120KB payload)
    if (onlineStatus) {
      try {
        const speedController = new AbortController();
        const speedTimeout = setTimeout(() => speedController.abort(), 6000);
        const testBytes = 120000; // 120 KB
        const speedStart = performance.now();

        const speedRes = await fetch(`https://speed.cloudflare.com/__down?bytes=${testBytes}&t=${Date.now()}`, {
          mode: 'cors',
          cache: 'no-store',
          signal: speedController.signal
        });
        await speedRes.arrayBuffer();
        clearTimeout(speedTimeout);

        const durationSec = (performance.now() - speedStart) / 1000;
        if (durationSec > 0) {
          const mbps = (testBytes * 8) / (durationSec * 1000000);
          if (mbps > 0 && Number.isFinite(mbps)) {
            measuredSpeed = Number(mbps.toFixed(1));
            setSpeed(measuredSpeed);
          }
        }
      } catch {
        // Fall back to navigator.connection downlink if available
        const navConn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
        if (navConn?.downlink) {
          measuredSpeed = Number(navConn.downlink);
          setSpeed(measuredSpeed);
        }
      }
    }

    // 3. Sync from navigator.connection for effective type
    const navConn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (navConn) {
      if (navConn.effectiveType) setEffectiveType(navConn.effectiveType);
      if (!measuredSpeed && navConn.downlink) setSpeed(Number(navConn.downlink));
      if (!measuredPing && navConn.rtt) setPing(Number(navConn.rtt));
    }

    setIsOnline(onlineStatus);
    setLastTested(new Date());
    setNetworkQuality(evaluateQuality(measuredSpeed ?? speed, measuredPing ?? ping, onlineStatus));
    setIsTesting(false);
    testInProgressRef.current = false;
  }, [evaluateQuality, speed, ping]);

  // Initial test on mount and periodic refresh (every 45s if page is active)
  useEffect(() => {
    runSpeedTest();

    const intervalId = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        runSpeedTest();
      }
    }, 45000);

    const handleOnline = () => {
      setIsOnline(true);
      runSpeedTest();
    };

    const handleOffline = () => {
      setIsOnline(false);
      setNetworkQuality('offline');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const navConn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    const handleConnChange = () => {
      if (navConn) {
        if (navConn.downlink) setSpeed(Number(navConn.downlink));
        if (navConn.rtt) setPing(Number(navConn.rtt));
        if (navConn.effectiveType) setEffectiveType(navConn.effectiveType);
      }
      runSpeedTest();
    };

    if (navConn && navConn.addEventListener) {
      navConn.addEventListener('change', handleConnChange);
    }

    return () => {
      clearInterval(intervalId);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      if (navConn && navConn.removeEventListener) {
        navConn.removeEventListener('change', handleConnChange);
      }
    };
  }, [runSpeedTest]);

  // Close popover when clicking outside
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsPopoverOpen(false);
      }
    };

    if (isPopoverOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
      document.addEventListener('touchstart', handleOutsideClick);
    }

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
    };
  }, [isPopoverOpen]);

  // Display label
  const getQualityText = () => {
    if (!isOnline) return 'Offline';
    switch (networkQuality) {
      case 'excellent':
        return 'Fast & Stable';
      case 'good':
        return 'Good Connection';
      case 'fair':
        return 'Moderate / Jittery';
      case 'poor':
        return 'Slow Network';
      default:
        return 'Connected';
    }
  };

  // Speed badge text
  const renderBadgeText = () => {
    if (!isOnline) {
      return 'Offline';
    }
    if (isTesting && speed === null) {
      return 'Testing...';
    }
    if (speed !== null) {
      if (compact) {
        return `${speed} Mbps`;
      }
      return `${speed} Mbps`;
    }
    if (ping !== null) {
      return `${ping} ms`;
    }
    return 'Online';
  };

  return (
    <div className={`internet-speed-container ${className}`} ref={containerRef}>
      {/* Pill Badge Trigger */}
      <button
        type="button"
        className={`speed-badge-btn status-${networkQuality} ${compact ? 'compact' : ''}`}
        onClick={() => setIsPopoverOpen((prev) => !prev)}
        title={`Internet Status: ${getQualityText()} (${speed ? speed + ' Mbps' : ''}${ping ? (speed ? ', ' : '') + ping + ' ms' : ''}). Click for details.`}
        aria-label="Internet Speed & Network Health Monitor"
      >
        <span className="speed-status-dot" />
        <span className="speed-icon">⚡</span>
        <span className="speed-text">{renderBadgeText()}</span>
        {isTesting && <span className="speed-testing-spinner" />}
      </button>

      {/* Telemetry Popover Card */}
      {isPopoverOpen && (
        <div className={`speed-popover ${alignRight ? 'align-right' : ''}`}>
          <div className="speed-popover-header">
            <div className="speed-popover-title">
              <span>📶</span>
              <span>Network Telemetry</span>
            </div>
            <button
              type="button"
              className="speed-popover-close"
              onClick={() => setIsPopoverOpen(false)}
              aria-label="Close Popover"
            >
              ✕
            </button>
          </div>

          {/* Status banner */}
          <div className={`speed-status-banner status-${networkQuality}`}>
            <span>{isOnline ? '🟢' : '🔴'} {getQualityText()}</span>
            <span style={{ fontSize: '0.7rem', opacity: 0.85 }}>
              {isOnline ? 'Internet Connected' : 'No Connection'}
            </span>
          </div>

          {/* Metrics grid */}
          <div className="speed-metrics-grid">
            <div className="speed-metric-box">
              <div className="speed-metric-label">
                <span>⚡</span> Download
              </div>
              <div className="speed-metric-value">
                {speed !== null ? speed : '--'}
                <small>Mbps</small>
              </div>
            </div>

            <div className="speed-metric-box">
              <div className="speed-metric-label">
                <span>⏱</span> Latency (Ping)
              </div>
              <div className="speed-metric-value">
                {ping !== null ? ping : '--'}
                <small>ms</small>
              </div>
            </div>

            <div className="speed-metric-box">
              <div className="speed-metric-label">
                <span>🌐</span> Network
              </div>
              <div className="speed-metric-value" style={{ fontSize: '0.95rem' }}>
                {effectiveType ? effectiveType.toUpperCase() : 'Wi-Fi'}
              </div>
            </div>

            <div className="speed-metric-box">
              <div className="speed-metric-label">
                <span>📊</span> Quality
              </div>
              <div className="speed-metric-value" style={{ fontSize: '0.9rem', textTransform: 'capitalize' }}>
                {networkQuality}
              </div>
            </div>
          </div>

          {/* Action Row */}
          <div className="speed-actions">
            <span className="speed-last-tested">
              {lastTested
                ? `Checked: ${lastTested.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`
                : 'Measuring...'}
            </span>

            <button
              type="button"
              className="speed-retest-btn"
              onClick={runSpeedTest}
              disabled={isTesting}
            >
              {isTesting ? (
                <>
                  <span className="speed-testing-spinner" />
                  Testing...
                </>
              ) : (
                <>
                  <span>🔄</span> Retest Speed
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
