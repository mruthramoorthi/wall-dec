import { useEffect, useState } from 'react';
import {
  getTestingBotConfig,
  updateTestingBotConfig,
  listRegisteredSoftware,
  createRegisteredSoftware,
  updateRegisteredSoftware,
  rotateSoftwareSecret,
  verifySoftwareHandshake,
  deleteRegisteredSoftware,
  listTestSessions,
  createTestSession,
  getSessionMessages,
  sendTestMessage,
  getTestingAuditLogs
} from '../../api/testingBot.js';
import './TestingChatbotPanel.css';

const QUICK_PROMPTS = [
  'Check health endpoint and audit HTTP security headers',
  'Verify all registered read-only GET endpoints return expected status',
  'Test authentication and RBAC protection on admin API endpoints',
  'Run smoke test on the selected page actions and check latency'
];

export default function TestingChatbotPanel({ pages = [], selectedPageCode = '', onClose }) {
  const [subTab, setSubTab] = useState('chat'); // 'chat' | 'software' | 'settings' | 'audit'
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [oneTimeSecret, setOneTimeSecret] = useState(null);

  // Config state
  const [config, setConfig] = useState(null);
  const [configForm, setConfigForm] = useState({
    model_name: 'gemini-2.0-flash',
    gemini_api_key: '',
    max_requests_per_min: 15,
    max_prompt_chars: 2000,
    strict_testing_only: true,
    allow_live_execution: true
  });
  const [savingConfig, setSavingConfig] = useState(false);

  // Registered software state
  const [softwareList, setSoftwareList] = useState([]);
  const [swForm, setSwForm] = useState({
    software_code: '',
    software_name: '',
    description: '',
    base_url: 'http://localhost:4000',
    health_path: '/api/health',
    environment: 'LOCAL',
    auth_type: 'HMAC_SHA256',
    api_key_value: '',
    allowed_origins: '',
    allowed_ips: '',
    tls_enforce: true,
    allow_mutating_actions: false
  });
  const [savingSw, setSavingSw] = useState(false);
  const [handshakingId, setHandshakingId] = useState(null);

  // Chat state
  const [selectedSoftwareId, setSelectedSoftwareId] = useState('');
  const [scopePageCode, setScopePageCode] = useState(selectedPageCode || '');
  const [executeLive, setExecuteLive] = useState(true);
  const [sessions, setSessions] = useState([]);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [promptText, setPromptText] = useState('');
  const [sending, setSending] = useState(false);

  // Audit logs
  const [auditLogs, setAuditLogs] = useState([]);
  const [auditFilter, setAuditFilter] = useState('');

  const flashError = (msg) => {
    setSuccess('');
    setError(msg || 'Request failed.');
  };

  const flashSuccess = (msg) => {
    setError('');
    setSuccess(msg);
  };

  const loadInitial = async () => {
    try {
      const [cfgRes, swRes, sessRes] = await Promise.all([
        getTestingBotConfig(),
        listRegisteredSoftware(),
        listTestSessions()
      ]);
      if (cfgRes?.data) {
        setConfig(cfgRes.data);
        setConfigForm({
          model_name: cfgRes.data.model_name || 'gemini-2.0-flash',
          gemini_api_key: '',
          max_requests_per_min: cfgRes.data.max_requests_per_min || 15,
          max_prompt_chars: cfgRes.data.max_prompt_chars || 2000,
          strict_testing_only: Boolean(cfgRes.data.strict_testing_only),
          allow_live_execution: Boolean(cfgRes.data.allow_live_execution)
        });
      }
      const list = swRes?.data || [];
      setSoftwareList(list);
      if (list.length > 0 && !selectedSoftwareId) {
        setSelectedSoftwareId(String(list[0].id));
      }
      setSessions(sessRes?.data || []);
    } catch (err) {
      flashError(err.message);
    }
  };

  useEffect(() => {
    loadInitial();
  }, []);

  useEffect(() => {
    if (selectedPageCode) setScopePageCode(selectedPageCode);
  }, [selectedPageCode]);

  useEffect(() => {
    if (subTab === 'audit') {
      loadAuditLogs(auditFilter);
    }
  }, [subTab, auditFilter]);

  const loadAuditLogs = async (status = '') => {
    try {
      const res = await getTestingAuditLogs(status ? { status } : {});
      setAuditLogs(res?.data || []);
    } catch (err) {
      flashError(err.message);
    }
  };

  const openSession = async (sessionId) => {
    setActiveSessionId(sessionId);
    try {
      const res = await getSessionMessages(sessionId);
      setMessages(res?.data || []);
    } catch (err) {
      flashError(err.message);
    }
  };

  const handleCreateSession = async () => {
    if (!selectedSoftwareId) {
      flashError('Please register and select a software first.');
      return;
    }
    try {
      const res = await createTestSession({
        software_id: Number(selectedSoftwareId),
        page_code: scopePageCode || null
      });
      const created = res.data;
      setSessions((prev) => [created, ...prev]);
      setActiveSessionId(created.id);
      setMessages([]);
      flashSuccess('New testing session started.');
    } catch (err) {
      flashError(err.message);
    }
  };

  const handleSend = async (customText = null) => {
    const text = (customText !== null ? customText : promptText).trim();
    if (!text) return;
    if (!activeSessionId) {
      if (!selectedSoftwareId) {
        flashError('Please select or register a target software first.');
        return;
      }
      try {
        const res = await createTestSession({
          software_id: Number(selectedSoftwareId),
          page_code: scopePageCode || null
        });
        const newSession = res.data;
        setSessions((prev) => [newSession, ...prev]);
        setActiveSessionId(newSession.id);
        await dispatchMessage(newSession.id, text);
      } catch (err) {
        flashError(err.message);
      }
      return;
    }
    await dispatchMessage(activeSessionId, text);
  };

  const dispatchMessage = async (sessionId, text) => {
    setSending(true);
    setError('');
    setPromptText('');
    const tempUserMsg = { id: `tmp_${Date.now()}`, role: 'USER', content: text, intent_verdict: 'ALLOWED_TEST' };
    setMessages((prev) => [...prev, tempUserMsg]);
    try {
      const res = await sendTestMessage(sessionId, { message: text, execute_live: executeLive });
      if (res?.data) {
        setMessages((prev) => [...prev, res.data]);
      }
    } catch (err) {
      flashError(err.message);
    } finally {
      setSending(false);
    }
  };

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    setSavingConfig(true);
    try {
      const payload = {
        model_name: configForm.model_name,
        max_requests_per_min: Number(configForm.max_requests_per_min),
        max_prompt_chars: Number(configForm.max_prompt_chars),
        strict_testing_only: configForm.strict_testing_only,
        allow_live_execution: configForm.allow_live_execution
      };
      if (configForm.gemini_api_key.trim()) {
        payload.gemini_api_key = configForm.gemini_api_key.trim();
      }
      await updateTestingBotConfig(payload);
      setConfigForm((prev) => ({ ...prev, gemini_api_key: '' }));
      await loadInitial();
      flashSuccess('Gemini API key and VAPT guardrails saved (encrypted AES-256-GCM).');
    } catch (err) {
      flashError(err.message);
    } finally {
      setSavingConfig(false);
    }
  };

  const handleRegisterSoftware = async (e) => {
    e.preventDefault();
    setSavingSw(true);
    try {
      const res = await createRegisteredSoftware(swForm);
      if (res?.one_time_signing_secret) {
        setOneTimeSecret({
          label: `${res.data.software_code} (Key ID: ${res.data.api_key_id})`,
          value: res.one_time_signing_secret
        });
      }
      setSwForm({
        software_code: '',
        software_name: '',
        description: '',
        base_url: 'http://localhost:4000',
        health_path: '/api/health',
        environment: 'LOCAL',
        auth_type: 'HMAC_SHA256',
        api_key_value: '',
        allowed_origins: '',
        allowed_ips: '',
        tls_enforce: true,
        allow_mutating_actions: false
      });
      await loadInitial();
      flashSuccess('Software registered with encrypted VAPT connector.');
    } catch (err) {
      flashError(err.message);
    } finally {
      setSavingSw(false);
    }
  };

  const handleHandshake = async (id) => {
    setHandshakingId(id);
    try {
      const res = await verifySoftwareHandshake(id);
      const hs = res.data;
      if (hs.ok) flashSuccess(hs.message);
      else flashError(hs.message);
      await loadInitial();
    } catch (err) {
      flashError(err.message);
    } finally {
      setHandshakingId(null);
    }
  };

  const handleRotateSecret = async (sw) => {
    try {
      const res = await rotateSoftwareSecret(sw.id);
      setOneTimeSecret({
        label: `ROTATED ${sw.software_code} (New Key ID: ${res.api_key_id})`,
        value: res.one_time_signing_secret
      });
      flashSuccess('Signing secret rotated. Copy and update your target software now.');
      await loadInitial();
    } catch (err) {
      flashError(err.message);
    }
  };

  const handleToggleStatus = async (sw) => {
    try {
      await updateRegisteredSoftware(sw.id, {
        status: sw.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE'
      });
      await loadInitial();
    } catch (err) {
      flashError(err.message);
    }
  };

  const handleDeleteSoftware = async (sw) => {
    try {
      await deleteRegisteredSoftware(sw.id);
      if (String(sw.id) === selectedSoftwareId) setSelectedSoftwareId('');
      await loadInitial();
      flashSuccess(`Removed ${sw.software_code}.`);
    } catch (err) {
      flashError(err.message);
    }
  };

  return (
    <div className="tbot-wrapper">
      <div className="tbot-header">
        <div className="tbot-title-group">
          <h2 className="tbot-title">AI Testing Chatbot (Admin VAPT Console)</h2>
          <span className="tbot-badge tbot-badge-strict">Testing Only Guard Active</span>
          <span className="tbot-badge tbot-badge-vapt">AES-256-GCM + HMAC-SHA256</span>
          {config && !config.gemini_key_configured && (
            <span className="tbot-badge tbot-badge-warn">Gemini Key Not Set</span>
          )}
        </div>
        {onClose && (
          <button className="tbot-btn tbot-btn-secondary" onClick={onClose}>
            Back to Brain View
          </button>
        )}
      </div>

      <div className="tbot-subtabs">
        <button className={`tbot-subtab ${subTab === 'chat' ? 'active' : ''}`} onClick={() => setSubTab('chat')}>
          AI Testing Chat
        </button>
        <button className={`tbot-subtab ${subTab === 'software' ? 'active' : ''}`} onClick={() => setSubTab('software')}>
          Registered Software ({softwareList.length})
        </button>
        <button className={`tbot-subtab ${subTab === 'settings' ? 'active' : ''}`} onClick={() => setSubTab('settings')}>
          Gemini & Security Settings
        </button>
        <button className={`tbot-subtab ${subTab === 'audit' ? 'active' : ''}`} onClick={() => setSubTab('audit')}>
          VAPT Audit Logs
        </button>
      </div>

      {error && (
        <div className="tbot-alert tbot-alert-error">
          <span>{error}</span>
          <button className="tbot-btn tbot-btn-secondary" onClick={() => setError('')}>Dismiss</button>
        </div>
      )}
      {success && (
        <div className="tbot-alert tbot-alert-success">
          <span>{success}</span>
          <button className="tbot-btn tbot-btn-secondary" onClick={() => setSuccess('')}>Dismiss</button>
        </div>
      )}
      {oneTimeSecret && (
        <div className="tbot-alert tbot-alert-secret">
          <div><strong>One-Time Signing Secret — {oneTimeSecret.label}</strong> (Store securely now; it will never be shown again.)</div>
          <div className="tbot-secret-code">{oneTimeSecret.value}</div>
          <button className="tbot-btn tbot-btn-secondary" onClick={() => setOneTimeSecret(null)}>I have saved this secret</button>
        </div>
      )}

      {/* ---------------- CHAT TAB ---------------- */}
      {subTab === 'chat' && (
        <div className="tbot-chat-grid">
          <div className="tbot-sidebar">
            <div>
              <label className="tbot-label">Registered Software</label>
              <select
                className="tbot-select"
                value={selectedSoftwareId}
                onChange={(e) => setSelectedSoftwareId(e.target.value)}
              >
                <option value="">-- Select Software --</option>
                {softwareList.map((sw) => (
                  <option key={sw.id} value={sw.id}>
                    {sw.software_name} ({sw.environment}) [{sw.status}]
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="tbot-label">Target Page Scope (optional)</label>
              <select
                className="tbot-select"
                value={scopePageCode}
                onChange={(e) => setScopePageCode(e.target.value)}
              >
                <option value="">All Registered Pages</option>
                {pages.map((p) => (
                  <option key={p.page_code} value={p.page_code}>
                    {p.page_code} — {p.page_name}
                  </option>
                ))}
              </select>
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.78rem', fontWeight: 600 }}>
              <input
                type="checkbox"
                checked={executeLive}
                onChange={(e) => setExecuteLive(e.target.checked)}
              />
              Execute Live HTTP Checks
            </label>
            <button className="tbot-btn tbot-btn-primary" onClick={handleCreateSession}>
              + New Test Session
            </button>

            <div className="tbot-label" style={{ marginTop: '0.4rem' }}>Recent Sessions</div>
            <div className="tbot-session-list">
              {sessions.length === 0 && (
                <div style={{ fontSize: '0.75rem', color: '#64748b' }}>No sessions yet.</div>
              )}
              {sessions.map((s) => (
                <button
                  key={s.id}
                  className={`tbot-session-item ${activeSessionId === s.id ? 'active' : ''}`}
                  onClick={() => openSession(s.id)}
                >
                  <div>{s.title}</div>
                  <div style={{ fontSize: '0.68rem', opacity: 0.75 }}>{s.software_code}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="tbot-chat-main">
            <div className="tbot-messages">
              {messages.length === 0 && (
                <div style={{ color: '#64748b', fontSize: '0.84rem', textAlign: 'center', marginTop: '2.5rem' }}>
                  <strong>Strict Testing-Only AI Chatbot</strong>
                  <p>Ask to test web pages, API actions, CRUD flows, auth/RBAC, or HTTP security headers on your registered software. Non-testing chats and prompt injections are automatically blocked.</p>
                </div>
              )}
              {messages.map((m) => (
                <div key={m.id} className={`tbot-msg tbot-msg-${m.role}`}>
                  <div style={{ fontSize: '0.68rem', fontWeight: 800, marginBottom: '0.25rem', opacity: 0.8 }}>
                    {m.role === 'BLOCKED' ? `BLOCKED (${m.intent_verdict})` : m.role}
                    {m.latency_ms ? ` • ${m.latency_ms}ms` : ''}
                  </div>
                  <div>{m.content}</div>

                  {Array.isArray(m.execution_result) && m.execution_result.length > 0 && (
                    <table className="tbot-result-table">
                      <thead>
                        <tr>
                          <th>Check</th>
                          <th>Method</th>
                          <th>Path</th>
                          <th>HTTP</th>
                          <th>Headers</th>
                          <th>Latency</th>
                          <th>Result</th>
                        </tr>
                      </thead>
                      <tbody>
                        {m.execution_result.map((r, idx) => (
                          <tr key={idx}>
                            <td>{r.name}</td>
                            <td>{r.method}</td>
                            <td><code>{r.path}</code></td>
                            <td>{r.http_status || '-'}</td>
                            <td>{r.security_headers?.score || '-'}</td>
                            <td>{r.latency_ms ? `${r.latency_ms}ms` : '-'}</td>
                            <td className={r.passed ? 'tbot-pass' : r.status === 'SKIPPED' ? 'tbot-skip' : 'tbot-fail'}>
                              {r.status}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}

                  {Array.isArray(m.test_plan) && m.test_plan.length > 0 && !m.execution_result && (
                    <table className="tbot-result-table">
                      <thead>
                        <tr>
                          <th>Planned Test</th>
                          <th>Method</th>
                          <th>Path</th>
                          <th>Expected</th>
                          <th>Risk</th>
                        </tr>
                      </thead>
                      <tbody>
                        {m.test_plan.map((tc, idx) => (
                          <tr key={idx}>
                            <td>{tc.name}</td>
                            <td>{tc.method}</td>
                            <td><code>{tc.path}</code></td>
                            <td>{tc.expected_status}</td>
                            <td>{tc.risk_level}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              ))}
            </div>

            <div className="tbot-chips">
              {QUICK_PROMPTS.map((q) => (
                <button key={q} className="tbot-chip" disabled={sending} onClick={() => handleSend(q)}>
                  {q}
                </button>
              ))}
            </div>

            <div className="tbot-composer">
              <input
                className="tbot-input"
                type="text"
                value={promptText}
                onChange={(e) => setPromptText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && !sending && handleSend()}
                placeholder="Enter a web page or action testing command only (e.g., Test /api/health security headers)..."
                disabled={sending}
              />
              <button className="tbot-btn tbot-btn-primary" disabled={sending} onClick={() => handleSend()}>
                {sending ? 'Testing...' : 'Run Test'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---------------- REGISTERED SOFTWARE TAB ---------------- */}
      {subTab === 'software' && (
        <div>
          <form className="tbot-card" onSubmit={handleRegisterSoftware}>
            <h3 style={{ marginTop: 0, fontSize: '0.95rem' }}>Register Target Software (VAPT-Secured Connector)</h3>
            <div className="tbot-form-grid">
              <div>
                <label className="tbot-label">Software Code *</label>
                <input className="tbot-input" required placeholder="WALL_DEC_ERP" value={swForm.software_code}
                  onChange={(e) => setSwForm({ ...swForm, software_code: e.target.value })} />
              </div>
              <div>
                <label className="tbot-label">Software Name *</label>
                <input className="tbot-input" required placeholder="Wall-Dec ERP Local" value={swForm.software_name}
                  onChange={(e) => setSwForm({ ...swForm, software_name: e.target.value })} />
              </div>
              <div>
                <label className="tbot-label">Base URL *</label>
                <input className="tbot-input" required placeholder="http://localhost:4000" value={swForm.base_url}
                  onChange={(e) => setSwForm({ ...swForm, base_url: e.target.value })} />
              </div>
              <div>
                <label className="tbot-label">Health Check Path</label>
                <input className="tbot-input" placeholder="/api/health" value={swForm.health_path}
                  onChange={(e) => setSwForm({ ...swForm, health_path: e.target.value })} />
              </div>
              <div>
                <label className="tbot-label">Environment</label>
                <select className="tbot-select" value={swForm.environment}
                  onChange={(e) => setSwForm({ ...swForm, environment: e.target.value })}>
                  <option value="LOCAL">LOCAL</option>
                  <option value="DEV">DEV</option>
                  <option value="STAGING">STAGING</option>
                  <option value="PROD">PROD</option>
                </select>
              </div>
              <div>
                <label className="tbot-label">Auth Protocol</label>
                <select className="tbot-select" value={swForm.auth_type}
                  onChange={(e) => setSwForm({ ...swForm, auth_type: e.target.value })}>
                  <option value="HMAC_SHA256">HMAC-SHA256 Signed Requests</option>
                  <option value="BEARER_TOKEN">Bearer Token</option>
                  <option value="API_KEY">API Key Header</option>
                </select>
              </div>
              {swForm.auth_type !== 'HMAC_SHA256' && (
                <div>
                  <label className="tbot-label">Token / API Key (Stored Encrypted)</label>
                  <input className="tbot-input" type="password" value={swForm.api_key_value}
                    onChange={(e) => setSwForm({ ...swForm, api_key_value: e.target.value })} />
                </div>
              )}
              <div>
                <label className="tbot-label">Allowed IPs (optional, comma-separated)</label>
                <input className="tbot-input" placeholder="127.0.0.1, 10.0.0.5" value={swForm.allowed_ips}
                  onChange={(e) => setSwForm({ ...swForm, allowed_ips: e.target.value })} />
              </div>
              <div>
                <label className="tbot-label">Allowed Origins (optional)</label>
                <input className="tbot-input" placeholder="https://app.example.com" value={swForm.allowed_origins}
                  onChange={(e) => setSwForm({ ...swForm, allowed_origins: e.target.value })} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: '1.25rem', flexWrap: 'wrap', marginBottom: '0.8rem', fontSize: '0.8rem' }}>
              <label><input type="checkbox" checked={swForm.tls_enforce}
                onChange={(e) => setSwForm({ ...swForm, tls_enforce: e.target.checked })} /> Enforce HTTPS/TLS (non-local)</label>
              <label><input type="checkbox" checked={swForm.allow_mutating_actions}
                onChange={(e) => setSwForm({ ...swForm, allow_mutating_actions: e.target.checked })} /> Allow mutating HTTP actions (POST/PUT/DELETE)</label>
            </div>
            <button className="tbot-btn tbot-btn-primary" type="submit" disabled={savingSw}>
              {savingSw ? 'Registering...' : 'Register Secure Software'}
            </button>
          </form>

          <div className="tbot-sw-grid">
            {softwareList.map((sw) => (
              <div key={sw.id} className="tbot-sw-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>{sw.software_name}</strong>
                  <span className={`tbot-badge ${sw.status === 'ACTIVE' ? 'tbot-badge-vapt' : 'tbot-badge-warn'}`}>
                    {sw.status}
                  </span>
                </div>
                <div style={{ fontSize: '0.76rem', color: '#475569' }}>
                  Code: <code>{sw.software_code}</code> • Env: <strong>{sw.environment}</strong> • Auth: <strong>{sw.auth_type}</strong>
                </div>
                <div style={{ fontSize: '0.76rem' }}>URL: <code>{sw.base_url}{sw.health_path}</code></div>
                <div style={{ fontSize: '0.74rem', color: '#475569' }}>Key ID: <code>{sw.api_key_id}</code></div>
                <div style={{ fontSize: '0.74rem' }}>
                  Last Handshake: <strong>{sw.last_handshake_status || 'NEVER'}</strong>
                  {sw.last_handshake_message ? ` — ${sw.last_handshake_message}` : ''}
                </div>
                <div className="tbot-sw-actions">
                  <button className="tbot-btn tbot-btn-success" disabled={handshakingId === sw.id}
                    onClick={() => handleHandshake(sw.id)}>
                    {handshakingId === sw.id ? 'Checking...' : 'Verify Handshake'}
                  </button>
                  <button className="tbot-btn tbot-btn-secondary" onClick={() => handleRotateSecret(sw)}>
                    Rotate Secret
                  </button>
                  <button className="tbot-btn tbot-btn-secondary" onClick={() => handleToggleStatus(sw)}>
                    {sw.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                  </button>
                  <button className="tbot-btn tbot-btn-danger" onClick={() => handleDeleteSoftware(sw)}>
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ---------------- SETTINGS TAB ---------------- */}
      {subTab === 'settings' && (
        <form className="tbot-card" onSubmit={handleSaveConfig}>
          <h3 style={{ marginTop: 0, fontSize: '0.95rem' }}>Gemini API & VAPT Security Settings (Admin Only)</h3>
          <div style={{ fontSize: '0.78rem', marginBottom: '0.85rem', color: '#475569' }}>
            Gemini Key Status:{' '}
            {config?.gemini_key_configured ? (
              <strong style={{ color: '#15803d' }}>Configured ({config.gemini_key_hint}) — Encrypted with AES-256-GCM</strong>
            ) : (
              <strong style={{ color: '#b91c1c' }}>Not Configured</strong>
            )}
            {' • '}
            Master Key Env: {config?.master_key_env_configured ? 'Set' : 'Using derived local key (set TESTING_BOT_MASTER_KEY for production)'}
          </div>
          <div className="tbot-form-grid">
            <div>
              <label className="tbot-label">New Gemini API Key (write-only, never shown again)</label>
              <input className="tbot-input" type="password" placeholder="AIza..."
                value={configForm.gemini_api_key}
                onChange={(e) => setConfigForm({ ...configForm, gemini_api_key: e.target.value })} />
            </div>
            <div>
              <label className="tbot-label">Gemini Model</label>
              <select className="tbot-select" value={configForm.model_name}
                onChange={(e) => setConfigForm({ ...configForm, model_name: e.target.value })}>
                <option value="gemini-2.0-flash">gemini-2.0-flash</option>
                <option value="gemini-2.5-flash">gemini-2.5-flash</option>
                <option value="gemini-2.5-pro">gemini-2.5-pro</option>
              </select>
            </div>
            <div>
              <label className="tbot-label">Max Requests / Min (Rate Limit)</label>
              <input className="tbot-input" type="number" min="1" max="120"
                value={configForm.max_requests_per_min}
                onChange={(e) => setConfigForm({ ...configForm, max_requests_per_min: e.target.value })} />
            </div>
            <div>
              <label className="tbot-label">Max Prompt Length (Chars)</label>
              <input className="tbot-input" type="number" min="100" max="8000"
                value={configForm.max_prompt_chars}
                onChange={(e) => setConfigForm({ ...configForm, max_prompt_chars: e.target.value })} />
            </div>
          </div>
          <div style={{ display: 'flex', gap: '1.25rem', flexWrap: 'wrap', marginBottom: '0.85rem', fontSize: '0.8rem' }}>
            <label><input type="checkbox" checked={configForm.strict_testing_only}
              onChange={(e) => setConfigForm({ ...configForm, strict_testing_only: e.target.checked })} /> Strict Testing-Only Mode (block non-testing chats)</label>
            <label><input type="checkbox" checked={configForm.allow_live_execution}
              onChange={(e) => setConfigForm({ ...configForm, allow_live_execution: e.target.checked })} /> Allow Live HTTP Test Execution</label>
          </div>
          <button className="tbot-btn tbot-btn-primary" type="submit" disabled={savingConfig}>
            {savingConfig ? 'Saving...' : 'Save Secure Settings'}
          </button>
        </form>
      )}

      {/* ---------------- AUDIT LOGS TAB ---------------- */}
      {subTab === 'audit' && (
        <div className="tbot-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
            <h3 style={{ margin: 0, fontSize: '0.95rem' }}>VAPT Security Audit Logs</h3>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <select className="tbot-select" style={{ width: '150px' }} value={auditFilter}
                onChange={(e) => setAuditFilter(e.target.value)}>
                <option value="">All Statuses</option>
                <option value="SUCCESS">SUCCESS</option>
                <option value="BLOCKED">BLOCKED</option>
                <option value="DENIED">DENIED</option>
                <option value="ERROR">ERROR</option>
              </select>
              <button className="tbot-btn tbot-btn-secondary" onClick={() => loadAuditLogs(auditFilter)}>
                Refresh
              </button>
            </div>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table className="tbot-result-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Actor</th>
                  <th>Action</th>
                  <th>Status</th>
                  <th>IP</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td>{new Date(log.created_at).toLocaleString()}</td>
                    <td>{log.actor_username || '-'}</td>
                    <td><code>{log.action}</code></td>
                    <td className={log.status === 'SUCCESS' ? 'tbot-pass' : log.status === 'BLOCKED' ? 'tbot-skip' : 'tbot-fail'}>
                      {log.status}
                    </td>
                    <td>{log.ip_address || '-'}</td>
                    <td style={{ maxWidth: '340px', wordBreak: 'break-word' }}>
                      {log.details ? JSON.stringify(log.details) : '-'}
                    </td>
                  </tr>
                ))}
                {auditLogs.length === 0 && (
                  <tr><td colSpan="6" style={{ textAlign: 'center', color: '#64748b' }}>No audit entries yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
