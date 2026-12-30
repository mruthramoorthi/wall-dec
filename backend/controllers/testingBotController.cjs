const crypto = require('crypto');
const brainPool = require('../config/brainDb.cjs');
const {
  isMasterKeyConfigured,
  encryptSecret,
  maskSecret,
  generateApiKeyId,
  generateHmacSecret,
  validateTargetUrl,
  classifyTestingIntent,
  checkRateLimit,
  logSecurityAudit
} = require('../services/vaptSecurityService.cjs');
const {
  executeScopedHttpCheck,
  performHandshake,
  loadPageBrainContext,
  callGeminiTestingPlanner
} = require('../services/testingChatbotService.cjs');

function sanitizeSoftwareRow(row) {
  return {
    id: row.id,
    software_code: row.software_code,
    software_name: row.software_name,
    description: row.description,
    base_url: row.base_url,
    health_path: row.health_path,
    environment: row.environment,
    auth_type: row.auth_type,
    api_key_id: row.api_key_id,
    has_hmac_secret: Boolean(row.encrypted_secret),
    has_api_key: Boolean(row.encrypted_api_key),
    allowed_origins: row.allowed_origins || '',
    allowed_ips: row.allowed_ips || '',
    tls_enforce: Boolean(row.tls_enforce),
    allow_mutating_actions: Boolean(row.allow_mutating_actions),
    status: row.status,
    last_handshake_at: row.last_handshake_at,
    last_handshake_status: row.last_handshake_status,
    last_handshake_message: row.last_handshake_message,
    created_by: row.created_by,
    updated_by: row.updated_by,
    created_at: row.created_at,
    updated_at: row.updated_at
  };
}

// ---------------------------------------------------------------------------
// 1. Admin Gemini & Security Config
// ---------------------------------------------------------------------------
exports.getConfig = async (req, res, next) => {
  try {
    const [[row]] = await brainPool.query('SELECT * FROM ai_chatbot_config WHERE id = 1');
    res.json({
      ok: true,
      data: {
        provider: row?.provider || 'GEMINI',
        model_name: row?.model_name || 'gemini-2.0-flash',
        gemini_key_configured: Boolean(row?.encrypted_api_key),
        gemini_key_hint: row?.api_key_hint || null,
        max_requests_per_min: row?.max_requests_per_min || 15,
        max_prompt_chars: row?.max_prompt_chars || 2000,
        strict_testing_only: row ? Boolean(row.strict_testing_only) : true,
        allow_live_execution: row ? Boolean(row.allow_live_execution) : true,
        master_key_env_configured: isMasterKeyConfigured(),
        updated_by: row?.updated_by || null,
        updated_at: row?.updated_at || null
      }
    });
  } catch (err) {
    next(err);
  }
};

exports.updateConfig = async (req, res, next) => {
  try {
    const {
      model_name,
      gemini_api_key,
      clear_api_key,
      max_requests_per_min,
      max_prompt_chars,
      strict_testing_only,
      allow_live_execution
    } = req.body || {};

    const [[existing]] = await brainPool.query('SELECT * FROM ai_chatbot_config WHERE id = 1');

    let encryptedKey = existing?.encrypted_api_key || null;
    let iv = existing?.api_key_iv || null;
    let tag = existing?.api_key_tag || null;
    let hint = existing?.api_key_hint || null;
    let keyChanged = false;

    if (clear_api_key) {
      encryptedKey = null;
      iv = null;
      tag = null;
      hint = null;
      keyChanged = true;
    } else if (typeof gemini_api_key === 'string' && gemini_api_key.trim().length > 0) {
      const trimmed = gemini_api_key.trim();
      if (trimmed.length < 15) {
        return res.status(400).json({ error: { field: 'gemini_api_key', message: 'Gemini API key looks too short.' } });
      }
      const enc = encryptSecret(trimmed);
      encryptedKey = enc.ciphertext;
      iv = enc.iv;
      tag = enc.tag;
      hint = maskSecret(trimmed, 4);
      keyChanged = true;
    }

    const safeModel = String(model_name || existing?.model_name || 'gemini-2.0-flash').trim().slice(0, 100);
    const safeRate = Math.min(120, Math.max(1, Number(max_requests_per_min ?? existing?.max_requests_per_min ?? 15)));
    const safeMaxChars = Math.min(8000, Math.max(100, Number(max_prompt_chars ?? existing?.max_prompt_chars ?? 2000)));
    const safeStrict = strict_testing_only === undefined ? (existing ? Number(existing.strict_testing_only) : 1) : (strict_testing_only ? 1 : 0);
    const safeLive = allow_live_execution === undefined ? (existing ? Number(existing.allow_live_execution) : 1) : (allow_live_execution ? 1 : 0);

    await brainPool.query(
      `INSERT INTO ai_chatbot_config
       (id, provider, model_name, encrypted_api_key, api_key_iv, api_key_tag, api_key_hint, max_requests_per_min, max_prompt_chars, strict_testing_only, allow_live_execution, updated_by)
       VALUES (1, 'GEMINI', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         model_name = VALUES(model_name),
         encrypted_api_key = VALUES(encrypted_api_key),
         api_key_iv = VALUES(api_key_iv),
         api_key_tag = VALUES(api_key_tag),
         api_key_hint = VALUES(api_key_hint),
         max_requests_per_min = VALUES(max_requests_per_min),
         max_prompt_chars = VALUES(max_prompt_chars),
         strict_testing_only = VALUES(strict_testing_only),
         allow_live_execution = VALUES(allow_live_execution),
         updated_by = VALUES(updated_by)`,
      [safeModel, encryptedKey, iv, tag, hint, safeRate, safeMaxChars, safeStrict, safeLive, req.adminUser.username]
    );

    await logSecurityAudit({
      req,
      action: keyChanged ? 'CONFIG_GEMINI_KEY_UPDATED' : 'CONFIG_UPDATED',
      resourceType: 'AI_CHATBOT_CONFIG',
      resourceId: '1',
      status: 'SUCCESS',
      details: {
        model_name: safeModel,
        key_changed: keyChanged,
        max_requests_per_min: safeRate,
        strict_testing_only: Boolean(safeStrict),
        allow_live_execution: Boolean(safeLive)
      }
    });

    res.json({
      ok: true,
      message: 'Admin AI testing configuration saved securely.',
      data: {
        model_name: safeModel,
        gemini_key_configured: Boolean(encryptedKey),
        gemini_key_hint: hint,
        max_requests_per_min: safeRate,
        max_prompt_chars: safeMaxChars,
        strict_testing_only: Boolean(safeStrict),
        allow_live_execution: Boolean(safeLive)
      }
    });
  } catch (err) {
    next(err);
  }
};

// ---------------------------------------------------------------------------
// 2. Registered Software Management (VAPT Connectors)
// ---------------------------------------------------------------------------
exports.listSoftware = async (req, res, next) => {
  try {
    const [rows] = await brainPool.query('SELECT * FROM registered_software ORDER BY created_at DESC');
    res.json({ ok: true, data: rows.map(sanitizeSoftwareRow) });
  } catch (err) {
    next(err);
  }
};

exports.createSoftware = async (req, res, next) => {
  try {
    const {
      software_code,
      software_name,
      description,
      base_url,
      health_path = '/api/health',
      environment = 'LOCAL',
      auth_type = 'HMAC_SHA256',
      api_key_value,
      allowed_origins = '',
      allowed_ips = '',
      tls_enforce = true,
      allow_mutating_actions = false
    } = req.body || {};

    if (!software_code || !software_name || !base_url) {
      return res.status(400).json({ error: { field: 'software', message: 'software_code, software_name, and base_url are required.' } });
    }

    const safeCode = String(software_code).trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '_').slice(0, 60);
    const safeEnv = ['LOCAL', 'DEV', 'STAGING', 'PROD'].includes(environment) ? environment : 'LOCAL';
    const safeAuth = ['HMAC_SHA256', 'BEARER_TOKEN', 'API_KEY'].includes(auth_type) ? auth_type : 'HMAC_SHA256';
    const cleanBaseUrl = String(base_url).trim().replace(/\/+$/, '');
    const cleanHealthPath = String(health_path || '/api/health').trim().startsWith('/') ? String(health_path).trim() : '/' + String(health_path).trim();

    // Validate SSRF / TLS policy on registration
    await validateTargetUrl(cleanBaseUrl, {
      environment: safeEnv,
      tlsEnforce: Boolean(tls_enforce),
      allowedIps: allowed_ips,
      allowedOrigins: allowed_origins
    });

    const apiKeyId = generateApiKeyId();
    let oneTimeSecret = null;
    let encSecret = { ciphertext: null, iv: null, tag: null };
    let encApiKey = { ciphertext: null, iv: null, tag: null };

    if (safeAuth === 'HMAC_SHA256') {
      oneTimeSecret = generateHmacSecret();
      encSecret = encryptSecret(oneTimeSecret);
    } else if (api_key_value && String(api_key_value).trim()) {
      encApiKey = encryptSecret(String(api_key_value).trim());
    }

    const [insertResult] = await brainPool.query(
      `INSERT INTO registered_software
       (software_code, software_name, description, base_url, health_path, environment, auth_type, api_key_id,
        encrypted_secret, secret_iv, secret_tag, encrypted_api_key, api_key_iv, api_key_tag,
        allowed_origins, allowed_ips, tls_enforce, allow_mutating_actions, status, created_by, updated_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?)`,
      [
        safeCode,
        String(software_name).trim().slice(0, 150),
        description ? String(description).trim().slice(0, 1000) : null,
        cleanBaseUrl,
        cleanHealthPath,
        safeEnv,
        safeAuth,
        apiKeyId,
        encSecret.ciphertext,
        encSecret.iv,
        encSecret.tag,
        encApiKey.ciphertext,
        encApiKey.iv,
        encApiKey.tag,
        allowed_origins ? String(allowed_origins).trim() : null,
        allowed_ips ? String(allowed_ips).trim() : null,
        tls_enforce ? 1 : 0,
        allow_mutating_actions ? 1 : 0,
        req.adminUser.username,
        req.adminUser.username
      ]
    );

    const [[created]] = await brainPool.query('SELECT * FROM registered_software WHERE id = ?', [insertResult.insertId]);

    await logSecurityAudit({
      req,
      action: 'SOFTWARE_REGISTERED',
      resourceType: 'REGISTERED_SOFTWARE',
      resourceId: String(insertResult.insertId),
      softwareId: insertResult.insertId,
      status: 'SUCCESS',
      details: { software_code: safeCode, base_url: cleanBaseUrl, environment: safeEnv, auth_type: safeAuth }
    });

    res.status(201).json({
      ok: true,
      message: 'Software registered with encrypted VAPT connector credentials.',
      data: sanitizeSoftwareRow(created),
      one_time_signing_secret: oneTimeSecret // Shown ONCE on creation; never stored plaintext or returned again
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: { field: 'software_code', message: 'A software with this code is already registered.' } });
    }
    next(err);
  }
};

exports.updateSoftware = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const [[existing]] = await brainPool.query('SELECT * FROM registered_software WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: { message: 'Registered software not found.' } });
    }

    const {
      software_name = existing.software_name,
      description = existing.description,
      base_url = existing.base_url,
      health_path = existing.health_path,
      environment = existing.environment,
      auth_type = existing.auth_type,
      api_key_value,
      allowed_origins = existing.allowed_origins,
      allowed_ips = existing.allowed_ips,
      tls_enforce = existing.tls_enforce,
      allow_mutating_actions = existing.allow_mutating_actions,
      status = existing.status
    } = req.body || {};

    const safeEnv = ['LOCAL', 'DEV', 'STAGING', 'PROD'].includes(environment) ? environment : existing.environment;
    const safeAuth = ['HMAC_SHA256', 'BEARER_TOKEN', 'API_KEY'].includes(auth_type) ? auth_type : existing.auth_type;
    const safeStatus = ['ACTIVE', 'SUSPENDED'].includes(status) ? status : existing.status;
    const cleanBaseUrl = String(base_url).trim().replace(/\/+$/, '');

    await validateTargetUrl(cleanBaseUrl, {
      environment: safeEnv,
      tlsEnforce: Boolean(tls_enforce),
      allowedIps: allowed_ips,
      allowedOrigins: allowed_origins
    });

    let apiKeyCipher = existing.encrypted_api_key;
    let apiKeyIv = existing.api_key_iv;
    let apiKeyTag = existing.api_key_tag;
    if (typeof api_key_value === 'string' && api_key_value.trim().length > 0) {
      const enc = encryptSecret(api_key_value.trim());
      apiKeyCipher = enc.ciphertext;
      apiKeyIv = enc.iv;
      apiKeyTag = enc.tag;
    }

    await brainPool.query(
      `UPDATE registered_software
       SET software_name = ?, description = ?, base_url = ?, health_path = ?, environment = ?,
           auth_type = ?, encrypted_api_key = ?, api_key_iv = ?, api_key_tag = ?,
           allowed_origins = ?, allowed_ips = ?, tls_enforce = ?, allow_mutating_actions = ?,
           status = ?, updated_by = ?
       WHERE id = ?`,
      [
        String(software_name).trim().slice(0, 150),
        description ? String(description).trim().slice(0, 1000) : null,
        cleanBaseUrl,
        String(health_path || '/api/health').trim(),
        safeEnv,
        safeAuth,
        apiKeyCipher,
        apiKeyIv,
        apiKeyTag,
        allowed_origins ? String(allowed_origins).trim() : null,
        allowed_ips ? String(allowed_ips).trim() : null,
        tls_enforce ? 1 : 0,
        allow_mutating_actions ? 1 : 0,
        safeStatus,
        req.adminUser.username,
        id
      ]
    );

    const [[updated]] = await brainPool.query('SELECT * FROM registered_software WHERE id = ?', [id]);
    await logSecurityAudit({
      req,
      action: 'SOFTWARE_UPDATED',
      resourceType: 'REGISTERED_SOFTWARE',
      resourceId: String(id),
      softwareId: id,
      status: 'SUCCESS',
      details: { status: safeStatus, environment: safeEnv, allow_mutating_actions: Boolean(allow_mutating_actions) }
    });

    res.json({ ok: true, data: sanitizeSoftwareRow(updated) });
  } catch (err) {
    next(err);
  }
};

exports.rotateSoftwareSecret = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const [[existing]] = await brainPool.query('SELECT * FROM registered_software WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: { message: 'Registered software not found.' } });
    }
    const newKeyId = generateApiKeyId();
    const newSecret = generateHmacSecret();
    const enc = encryptSecret(newSecret);

    await brainPool.query(
      `UPDATE registered_software
       SET api_key_id = ?, encrypted_secret = ?, secret_iv = ?, secret_tag = ?, updated_by = ?
       WHERE id = ?`,
      [newKeyId, enc.ciphertext, enc.iv, enc.tag, req.adminUser.username, id]
    );

    await logSecurityAudit({
      req,
      action: 'SOFTWARE_SECRET_ROTATED',
      resourceType: 'REGISTERED_SOFTWARE',
      resourceId: String(id),
      softwareId: id,
      status: 'SUCCESS',
      details: { new_api_key_id: newKeyId }
    });

    res.json({
      ok: true,
      message: 'HMAC signing secret rotated. Save this secret now — it will not be shown again.',
      api_key_id: newKeyId,
      one_time_signing_secret: newSecret
    });
  } catch (err) {
    next(err);
  }
};

exports.deleteSoftware = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const [[existing]] = await brainPool.query('SELECT id, software_code FROM registered_software WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ error: { message: 'Registered software not found.' } });
    }
    await brainPool.query('DELETE FROM registered_software WHERE id = ?', [id]);
    await logSecurityAudit({
      req,
      action: 'SOFTWARE_DELETED',
      resourceType: 'REGISTERED_SOFTWARE',
      resourceId: String(id),
      softwareId: id,
      status: 'SUCCESS',
      details: { software_code: existing.software_code }
    });
    res.json({ ok: true, message: 'Registered software removed.' });
  } catch (err) {
    next(err);
  }
};

exports.verifyHandshake = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const [[software]] = await brainPool.query('SELECT * FROM registered_software WHERE id = ?', [id]);
    if (!software) {
      return res.status(404).json({ error: { message: 'Registered software not found.' } });
    }
    const handshake = await performHandshake(software);
    await logSecurityAudit({
      req,
      action: 'SOFTWARE_HANDSHAKE',
      resourceType: 'REGISTERED_SOFTWARE',
      resourceId: String(id),
      softwareId: id,
      status: handshake.ok ? 'SUCCESS' : 'ERROR',
      details: { handshake_status: handshake.handshake_status, message: handshake.message }
    });
    res.json({ ok: true, data: handshake });
  } catch (err) {
    next(err);
  }
};

// ---------------------------------------------------------------------------
// 3. Testing Chatbot Sessions & Messages
// ---------------------------------------------------------------------------
exports.listSessions = async (req, res, next) => {
  try {
    const softwareId = req.query.software_id ? Number(req.query.software_id) : null;
    let sql = `
      SELECT s.*, rs.software_name, rs.software_code
      FROM ai_test_sessions s
      JOIN registered_software rs ON s.software_id = rs.id
    `;
    const params = [];
    if (softwareId) {
      sql += ' WHERE s.software_id = ?';
      params.push(softwareId);
    }
    sql += ' ORDER BY s.started_at DESC LIMIT 50';
    const [rows] = await brainPool.query(sql, params);
    res.json({ ok: true, data: rows });
  } catch (err) {
    next(err);
  }
};

exports.createSession = async (req, res, next) => {
  try {
    const { software_id, page_code = null, title = null } = req.body || {};
    const sid = Number(software_id);
    const [[software]] = await brainPool.query('SELECT * FROM registered_software WHERE id = ?', [sid]);
    if (!software) {
      return res.status(404).json({ error: { message: 'Selected registered software not found.' } });
    }
    if (software.status !== 'ACTIVE') {
      return res.status(403).json({ error: { message: 'This software connector is suspended.' } });
    }

    const sessionUid = `ts_${crypto.randomBytes(12).toString('hex')}`;
    const safeTitle = String(title || `${software.software_code} — ${page_code || 'All Pages'} Test`).slice(0, 200);
    const [result] = await brainPool.query(
      `INSERT INTO ai_test_sessions (session_uid, software_id, page_code, title, admin_user_id, admin_username, status)
       VALUES (?, ?, ?, ?, ?, ?, 'ACTIVE')`,
      [sessionUid, sid, page_code || null, safeTitle, req.adminUser.uid, req.adminUser.username]
    );
    const [[session]] = await brainPool.query('SELECT * FROM ai_test_sessions WHERE id = ?', [result.insertId]);

    await logSecurityAudit({
      req,
      action: 'SESSION_CREATED',
      resourceType: 'AI_TEST_SESSION',
      resourceId: String(result.insertId),
      softwareId: sid,
      status: 'SUCCESS',
      details: { page_code: page_code || null }
    });

    res.status(201).json({ ok: true, data: session });
  } catch (err) {
    next(err);
  }
};

exports.getSessionMessages = async (req, res, next) => {
  try {
    const sessionId = Number(req.params.sessionId);
    const [rows] = await brainPool.query(
      'SELECT * FROM ai_test_messages WHERE session_id = ? ORDER BY id ASC',
      [sessionId]
    );
    const parsed = rows.map((r) => ({
      ...r,
      test_plan: r.test_plan_json ? JSON.parse(r.test_plan_json) : null,
      execution_result: r.execution_result_json ? JSON.parse(r.execution_result_json) : null
    }));
    res.json({ ok: true, data: parsed });
  } catch (err) {
    next(err);
  }
};

exports.sendMessage = async (req, res, next) => {
  const startedAt = Date.now();
  try {
    const sessionId = Number(req.params.sessionId);
    const { message, execute_live = true } = req.body || {};

    const [[session]] = await brainPool.query('SELECT * FROM ai_test_sessions WHERE id = ?', [sessionId]);
    if (!session) {
      return res.status(404).json({ error: { message: 'Testing session not found.' } });
    }

    const [[software]] = await brainPool.query('SELECT * FROM registered_software WHERE id = ?', [session.software_id]);
    if (!software || software.status !== 'ACTIVE') {
      return res.status(403).json({ error: { message: 'Registered software is unavailable or suspended.' } });
    }

    const [[config]] = await brainPool.query('SELECT * FROM ai_chatbot_config WHERE id = 1');

    // Rate limiting per admin user
    const rateKey = `chat:${req.adminUser.uid || req.adminUser.username}`;
    const rate = checkRateLimit(rateKey, config?.max_requests_per_min || 15);
    if (!rate.allowed) {
      await logSecurityAudit({
        req,
        action: 'CHAT_RATE_LIMITED',
        resourceType: 'AI_TEST_SESSION',
        resourceId: String(sessionId),
        softwareId: software.id,
        status: 'BLOCKED',
        details: { retry_after_sec: rate.retryAfterSec }
      });
      return res.status(429).json({
        error: { message: `Rate limit exceeded. Try again in ${rate.retryAfterSec}s.` }
      });
    }

    const [pageRows] = await brainPool.query('SELECT page_code FROM pages');
    const knownPageCodes = pageRows.map((p) => p.page_code);

    // Layer 1: Deterministic Testing-Only & Prompt Injection Guardrail
    const intent = classifyTestingIntent(message, {
      strictMode: config ? Boolean(config.strict_testing_only) : true,
      maxChars: config?.max_prompt_chars || 2000,
      knownPageCodes
    });

    const userText = String(message || '').trim().slice(0, 4000);
    await brainPool.query(
      `INSERT INTO ai_test_messages (session_id, role, content, intent_verdict)
       VALUES (?, 'USER', ?, ?)`,
      [sessionId, userText, intent.verdict]
    );

    if (!intent.allowed) {
      const [blockedInsert] = await brainPool.query(
        `INSERT INTO ai_test_messages (session_id, role, content, intent_verdict, latency_ms)
         VALUES (?, 'BLOCKED', ?, ?, ?)`,
        [sessionId, intent.reason, intent.verdict, Date.now() - startedAt]
      );
      await logSecurityAudit({
        req,
        action: intent.verdict === 'BLOCKED_INJECTION' ? 'PROMPT_INJECTION_BLOCKED' : 'NON_TESTING_CHAT_BLOCKED',
        resourceType: 'AI_TEST_SESSION',
        resourceId: String(sessionId),
        softwareId: software.id,
        status: 'BLOCKED',
        details: { reason: intent.reason, prompt_preview: userText.slice(0, 120) }
      });

      const [[blockedMsg]] = await brainPool.query('SELECT * FROM ai_test_messages WHERE id = ?', [blockedInsert.insertId]);
      return res.json({
        ok: true,
        blocked: true,
        verdict: intent.verdict,
        data: { ...blockedMsg, test_plan: null, execution_result: null }
      });
    }

    // Load Brain metadata for context-aware testing
    const brainContext = await loadPageBrainContext(session.page_code);

    // Layer 2: Gemini AI Planner (with strict testing-only system instruction)
    const plan = await callGeminiTestingPlanner({
      config,
      software,
      brainContext,
      userPrompt: userText
    });

    if (!plan.allowed) {
      const refusal = plan.refusal_reason || 'Blocked by AI Testing Guard: Only web page and action testing requests are allowed.';
      const [blockedInsert] = await brainPool.query(
        `INSERT INTO ai_test_messages (session_id, role, content, intent_verdict, latency_ms)
         VALUES (?, 'BLOCKED', ?, 'BLOCKED_NON_TESTING', ?)`,
        [sessionId, refusal, Date.now() - startedAt]
      );
      await logSecurityAudit({
        req,
        action: 'AI_GUARD_NON_TESTING_BLOCKED',
        resourceType: 'AI_TEST_SESSION',
        resourceId: String(sessionId),
        softwareId: software.id,
        status: 'BLOCKED',
        details: { reason: refusal }
      });
      const [[blockedMsg]] = await brainPool.query('SELECT * FROM ai_test_messages WHERE id = ?', [blockedInsert.insertId]);
      return res.json({
        ok: true,
        blocked: true,
        verdict: 'BLOCKED_NON_TESTING',
        data: { ...blockedMsg, test_plan: null, execution_result: null }
      });
    }

    // Optional Layer 3: Execute live VAPT-scoped HTTP checks
    let executionResults = [];
    const shouldExecute = Boolean(execute_live) && Boolean(config?.allow_live_execution);
    if (shouldExecute && Array.isArray(plan.test_cases) && plan.test_cases.length > 0) {
      for (const tc of plan.test_cases) {
        const resItem = await executeScopedHttpCheck(software, tc);
        executionResults.push(resItem);
      }
    }

    const totalLatency = Date.now() - startedAt;
    const passedCount = executionResults.filter((r) => r.passed).length;
    const summaryText = shouldExecute && executionResults.length > 0
      ? `${plan.summary}\n\nLive Execution: ${passedCount}/${executionResults.length} checks passed.`
      : plan.summary;

    const [assistantInsert] = await brainPool.query(
      `INSERT INTO ai_test_messages
       (session_id, role, content, intent_verdict, test_plan_json, execution_result_json, latency_ms)
       VALUES (?, 'ASSISTANT', ?, 'ALLOWED_TEST', ?, ?, ?)`,
      [
        sessionId,
        summaryText,
        JSON.stringify(plan.test_cases),
        shouldExecute ? JSON.stringify(executionResults) : null,
        totalLatency
      ]
    );

    await logSecurityAudit({
      req,
      action: shouldExecute ? 'TEST_CHAT_LIVE_EXECUTED' : 'TEST_CHAT_PLANNED',
      resourceType: 'AI_TEST_SESSION',
      resourceId: String(sessionId),
      softwareId: software.id,
      status: 'SUCCESS',
      details: {
        page_code: session.page_code,
        planned_checks: plan.test_cases.length,
        executed_checks: executionResults.length,
        passed_checks: passedCount,
        latency_ms: totalLatency
      }
    });

    const [[assistantMsg]] = await brainPool.query('SELECT * FROM ai_test_messages WHERE id = ?', [assistantInsert.insertId]);
    res.json({
      ok: true,
      blocked: false,
      verdict: 'ALLOWED_TEST',
      data: {
        ...assistantMsg,
        test_plan: plan.test_cases,
        execution_result: shouldExecute ? executionResults : null
      }
    });
  } catch (err) {
    next(err);
  }
};

// ---------------------------------------------------------------------------
// 4. Security Audit Logs
// ---------------------------------------------------------------------------
exports.getAuditLogs = async (req, res, next) => {
  try {
    const status = req.query.status && ['SUCCESS', 'DENIED', 'ERROR', 'BLOCKED'].includes(req.query.status)
      ? req.query.status
      : null;
    const limit = Math.min(200, Math.max(10, Number(req.query.limit || 100)));

    let sql = 'SELECT * FROM ai_security_audit_logs';
    const params = [];
    if (status) {
      sql += ' WHERE status = ?';
      params.push(status);
    }
    sql += ' ORDER BY id DESC LIMIT ?';
    params.push(limit);

    const [rows] = await brainPool.query(sql, params);
    res.json({
      ok: true,
      data: rows.map((r) => ({
        ...r,
        details: r.details_json ? JSON.parse(r.details_json) : null
      }))
    });
  } catch (err) {
    next(err);
  }
};
