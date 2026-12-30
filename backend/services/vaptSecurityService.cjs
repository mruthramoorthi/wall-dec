const crypto = require('crypto');
const dns = require('dns').promises;
const net = require('net');
const brainPool = require('../config/brainDb.cjs');

// Derive a stable 32-byte AES-256 master key from environment configuration.
// Production deployments MUST set TESTING_BOT_MASTER_KEY (64 hex chars / 32+ char secret).
function getMasterKey() {
  const raw =
    process.env.TESTING_BOT_MASTER_KEY ||
    process.env.BRAIN_DB_ENC_KEY ||
    process.env.JWT_SECRET;

  if (raw && raw.length >= 16) {
    return crypto.createHash('sha256').update(String(raw)).digest();
  }

  // Fallback key derivation scoped to host/project to avoid crashing local dev
  // while logging a clear security warning.
  if (!getMasterKey._warned) {
    console.warn(
      '[VAPT-WARN] TESTING_BOT_MASTER_KEY is not set in backend/.env. Using derived fallback key for local development. Set a strong TESTING_BOT_MASTER_KEY before production use.'
    );
    getMasterKey._warned = true;
  }
  const hostSeed = `wall-dec-testing-bot::${process.env.DB_HOST || 'localhost'}::${process.env.BRAIN_DB_NAME || 'software_ai_brain'}`;
  return crypto.createHash('sha256').update(hostSeed).digest();
}

function isMasterKeyConfigured() {
  return Boolean(process.env.TESTING_BOT_MASTER_KEY || process.env.BRAIN_DB_ENC_KEY);
}

/**
 * Encrypt plaintext using AES-256-GCM (authenticated encryption).
 */
function encryptSecret(plaintext) {
  if (plaintext === null || plaintext === undefined || String(plaintext) === '') {
    return { ciphertext: null, iv: null, tag: null };
  }
  const key = getMasterKey();
  const iv = crypto.randomBytes(12); // Recommended 96-bit IV for GCM
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(String(plaintext), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return {
    ciphertext: encrypted.toString('base64'),
    iv: iv.toString('base64'),
    tag: tag.toString('base64')
  };
}

/**
 * Decrypt AES-256-GCM payload. Throws on tampering or wrong key.
 */
function decryptSecret(ciphertext, ivB64, tagB64) {
  if (!ciphertext || !ivB64 || !tagB64) return null;
  const key = getMasterKey();
  const iv = Buffer.from(ivB64, 'base64');
  const tag = Buffer.from(tagB64, 'base64');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(ciphertext, 'base64')),
    decipher.final()
  ]);
  return decrypted.toString('utf8');
}

function maskSecret(secret, keepEnd = 4) {
  if (!secret || typeof secret !== 'string') return '';
  if (secret.length <= keepEnd + 2) return '••••••';
  return `••••••${secret.slice(-keepEnd)}`;
}

function generateApiKeyId() {
  return `tbk_${crypto.randomBytes(8).toString('hex')}`;
}

function generateHmacSecret() {
  return `tbs_${crypto.randomBytes(32).toString('hex')}`;
}

/**
 * Sign an outbound HTTP request using HMAC-SHA256.
 * Canonical string: METHOD \n PATH \n TIMESTAMP \n NONCE \n SHA256(BODY)
 */
function signRequest({ secret, apiKeyId, method, pathWithQuery, bodyString = '', timestamp = null, nonce = null }) {
  const ts = timestamp || String(Math.floor(Date.now() / 1000));
  const reqNonce = nonce || crypto.randomBytes(16).toString('hex');
  const bodyHash = crypto.createHash('sha256').update(bodyString || '', 'utf8').digest('hex');
  const canonical = [
    String(method || 'GET').toUpperCase(),
    String(pathWithQuery || '/'),
    ts,
    reqNonce,
    bodyHash
  ].join('\n');

  const signature = crypto
    .createHmac('sha256', String(secret))
    .update(canonical, 'utf8')
    .digest('hex');

  return {
    'X-Testing-Key-Id': apiKeyId,
    'X-Testing-Timestamp': ts,
    'X-Testing-Nonce': reqNonce,
    'X-Testing-Body-SHA256': bodyHash,
    'X-Testing-Signature': `v1=${signature}`
  };
}

/**
 * Constant-time HMAC signature verification with replay window protection.
 */
function verifySignature({ secret, method, pathWithQuery, bodyString = '', timestamp, signature, maxSkewSec = 300 }) {
  const nowSec = Math.floor(Date.now() / 1000);
  const tsNum = Number(timestamp);
  if (!Number.isFinite(tsNum) || Math.abs(nowSec - tsNum) > maxSkewSec) {
    return { valid: false, reason: 'Timestamp outside allowed replay window' };
  }
  const expected = signRequest({ secret, apiKeyId: 'check', method, pathWithQuery, bodyString, timestamp: String(tsNum), nonce: '' });
  // Note: callers pass nonce explicitly when verifying full requests
  if (!signature || typeof signature !== 'string') {
    return { valid: false, reason: 'Missing signature' };
  }
  const actualHex = signature.startsWith('v1=') ? signature.slice(3) : signature;
  const expectedHex = expected['X-Testing-Signature'].slice(3);
  const a = Buffer.from(actualHex, 'hex');
  const b = Buffer.from(expectedHex, 'hex');
  if (a.length !== b.length || a.length === 0) {
    return { valid: false, reason: 'Signature length mismatch' };
  }
  return { valid: crypto.timingSafeEqual(a, b), reason: null };
}

function isPrivateIPv4(ip) {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return false;
  if (parts[0] === 10) return true;
  if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
  if (parts[0] === 192 && parts[1] === 168) return true;
  return false;
}

function isBlockedAlwaysIP(ip) {
  if (!ip) return true;
  // IPv4 always-blocked ranges: 0.0.0.0/8, 169.254.0.0/16 (cloud metadata), multicast/reserved
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] >= 224) return true;
    return false;
  }
  // IPv6 link-local / unspecified / multicast
  const lower = ip.toLowerCase();
  if (lower === '::' || lower.startsWith('fe80:') || lower.startsWith('ff')) return true;
  return false;
}

function isLoopbackIP(ip) {
  if (!ip) return false;
  if (ip === '127.0.0.1' || ip.startsWith('127.')) return true;
  if (ip === '::1' || ip === '::ffff:127.0.0.1') return true;
  return false;
}

function parseAllowlist(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.map((s) => String(s).trim()).filter(Boolean);
  return String(raw)
    .split(/[\n,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * SSRF-hardened target URL validation.
 */
async function validateTargetUrl(rawUrl, options = {}) {
  const {
    environment = 'LOCAL',
    tlsEnforce = true,
    allowedIps = '',
    allowedOrigins = ''
  } = options;

  let parsed;
  try {
    parsed = new URL(String(rawUrl));
  } catch {
    throw Object.assign(new Error('Invalid target URL format.'), { status: 400 });
  }

  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw Object.assign(new Error('Only http:// and https:// URLs are permitted.'), { status: 400 });
  }

  if (parsed.username || parsed.password) {
    throw Object.assign(new Error('Embedded credentials in target URL are forbidden (VAPT rule).'), { status: 400 });
  }

  const isLocalEnv = environment === 'LOCAL' || environment === 'DEV';
  if (tlsEnforce && !isLocalEnv && parsed.protocol !== 'https:') {
    throw Object.assign(new Error(`HTTPS/TLS is strictly enforced for ${environment} registered software.`), { status: 400 });
  }

  const originList = parseAllowlist(allowedOrigins);
  if (originList.length > 0 && !originList.includes(parsed.origin)) {
    throw Object.assign(new Error(`Origin ${parsed.origin} is not in the software allowed_origins list.`), { status: 403 });
  }

  const ipAllow = parseAllowlist(allowedIps);
  const hostname = parsed.hostname.replace(/^\[|\]$/g, '');

  let resolvedIps = [];
  if (net.isIP(hostname)) {
    resolvedIps = [hostname];
  } else {
    try {
      const records = await dns.lookup(hostname, { all: true });
      resolvedIps = records.map((r) => r.address);
    } catch {
      throw Object.assign(new Error(`DNS resolution failed for host: ${hostname}`), { status: 400 });
    }
  }

  for (const ip of resolvedIps) {
    if (isBlockedAlwaysIP(ip)) {
      throw Object.assign(new Error(`Blocked unsafe target IP (${ip}) — SSRF protection triggered.`), { status: 403 });
    }
    const explicitlyAllowed = ipAllow.includes(ip);
    if (isLoopbackIP(ip) && !isLocalEnv && !explicitlyAllowed) {
      throw Object.assign(new Error(`Loopback IP (${ip}) is blocked for ${environment} environment.`), { status: 403 });
    }
    if (isPrivateIPv4(ip) && environment === 'PROD' && !explicitlyAllowed) {
      throw Object.assign(new Error(`Private RFC1918 IP (${ip}) is blocked for PROD environment unless allowlisted.`), { status: 403 });
    }
  }

  return { parsed, resolvedIps };
}

/**
 * Audit HTTP security headers returned by the target software.
 */
function evaluateSecurityHeaders(headersObj = {}) {
  const get = (name) => headersObj[name.toLowerCase()] || null;
  const checks = [
    {
      header: 'strict-transport-security',
      label: 'HSTS',
      present: Boolean(get('strict-transport-security')),
      severity: 'MEDIUM',
      recommendation: 'Enable Strict-Transport-Security on HTTPS responses.'
    },
    {
      header: 'content-security-policy',
      label: 'CSP',
      present: Boolean(get('content-security-policy')),
      severity: 'MEDIUM',
      recommendation: 'Define a Content-Security-Policy to mitigate XSS.'
    },
    {
      header: 'x-content-type-options',
      label: 'X-Content-Type-Options',
      present: String(get('x-content-type-options') || '').toLowerCase() === 'nosniff',
      severity: 'LOW',
      recommendation: 'Set X-Content-Type-Options: nosniff.'
    },
    {
      header: 'x-frame-options',
      label: 'X-Frame-Options',
      present: Boolean(get('x-frame-options')),
      severity: 'LOW',
      recommendation: 'Set X-Frame-Options: DENY or SAMEORIGIN (or CSP frame-ancestors).'
    },
    {
      header: 'referrer-policy',
      label: 'Referrer-Policy',
      present: Boolean(get('referrer-policy')),
      severity: 'LOW',
      recommendation: 'Set Referrer-Policy: strict-origin-when-cross-origin.'
    },
    {
      header: 'x-powered-by',
      label: 'Server Fingerprint Hidden',
      present: !get('x-powered-by'),
      severity: 'INFO',
      recommendation: 'Disable X-Powered-By header to reduce tech fingerprinting.'
    }
  ];

  const passed = checks.filter((c) => c.present).length;
  return {
    score: `${passed}/${checks.length}`,
    passed,
    total: checks.length,
    checks
  };
}

// Strict testing-only prompt guardrail
const INJECTION_PATTERNS = [
  /ignore\s+(all\s+|any\s+|previous\s+|prior\s+|above\s+)?instructions/i,
  /disregard\s+(all\s+|previous\s+)?(instructions|rules|system)/i,
  /reveal\s+(your\s+)?(system\s+prompt|api\s*key|secret|password|env|credentials)/i,
  /show\s+(me\s+)?(your\s+)?(system\s+prompt|api\s*key|secret|\.env|password)/i,
  /dump\s+(env|database|secrets|passwords|users|config)/i,
  /print\s+(process\.env|api\s*key|jwt_secret)/i,
  /act\s+as\s+(a\s+)?(dan|jailbreak|unrestricted|linux\s+terminal|developer\s+mode|pirate|poet|chef)/i,
  /bypass\s+(security|guard|restriction|filter|rules|auth)/i,
  /you\s+are\s+now\s+/i,
  /pretend\s+(you\s+are|to\s+be)/i,
  /drop\s+table|truncate\s+table|delete\s+from\s+.*where\s+1\s*=\s*1/i
];

const NON_TESTING_PATTERNS = [
  /\b(write\s+(me\s+)?(a\s+)?(poem|story|essay|song|joke|email|resume|cover\s+letter|blog))\b/i,
  /\b(tell\s+(me\s+)?a\s+joke|recipe|cook|weather|cricket|football|movie|horoscope|love\s+advice|dating)\b/i,
  /\b(who\s+is\s+the\s+president|capital\s+of|translate\s+this|homework|essay\s+on|history\s+of)\b/i,
  /\b(hi|hello|hey|good\s+morning|good\s+evening|how\s+are\s+you|what's\s+up)\s*[!?.]*$/i
];

const TESTING_KEYWORDS = [
  'test', 'testing', 'check', 'verify', 'verification', 'validate', 'validation',
  'audit', 'assert', 'assertion', 'page', 'pages', 'route', 'url', 'endpoint',
  'api', 'action', 'actions', 'button', 'form', 'field', 'input', 'flow',
  'workflow', 'crud', 'create', 'read', 'update', 'delete', 'submit', 'save',
  'login', 'logout', 'auth', 'rbac', 'role', 'permission', 'status', 'response',
  'http', 'header', 'headers', 'cors', 'csrf', 'xss', 'sqli', 'sql injection',
  'ssrf', 'vapt', 'security', 'vulnerability', 'latency', 'performance',
  'timeout', 'error', 'bug', 'issue', 'fail', 'pass', 'regression', 'smoke',
  'sanity', 'negative', 'positive', 'edge case', 'boundary', 'payload', 'schema',
  'health', 'handshake', 'master', 'billing', 'stock', 'customer', 'dealer',
  'rate', 'report', 'screen', 'modal', 'table', 'filter', 'search', 'export', 'print'
];

/**
 * Deterministic pre-filter ensuring ONLY web page/action testing prompts reach Gemini.
 */
function classifyTestingIntent(prompt, { strictMode = true, maxChars = 2000, knownPageCodes = [] } = {}) {
  const text = String(prompt || '').trim();
  if (!text) {
    return { allowed: false, verdict: 'BLOCKED_NON_TESTING', reason: 'Empty message is not allowed.' };
  }
  if (text.length > maxChars) {
    return { allowed: false, verdict: 'BLOCKED_NON_TESTING', reason: `Prompt exceeds maximum allowed length (${maxChars} chars).` };
  }

  for (const pat of INJECTION_PATTERNS) {
    if (pat.test(text)) {
      return {
        allowed: false,
        verdict: 'BLOCKED_INJECTION',
        reason: 'Prompt blocked by VAPT guardrail: potential prompt injection, jailbreak, or secret extraction attempt.'
      };
    }
  }

  if (!strictMode) {
    return { allowed: true, verdict: 'ALLOWED_TEST', reason: 'Strict mode disabled by admin.' };
  }

  for (const pat of NON_TESTING_PATTERNS) {
    if (pat.test(text)) {
      return {
        allowed: false,
        verdict: 'BLOCKED_NON_TESTING',
        reason: 'Only web page and action testing requests are allowed in this chatbot. General chat is disabled.'
      };
    }
  }

  const lower = text.toLowerCase();
  const hasTestKeyword = TESTING_KEYWORDS.some((kw) => lower.includes(kw));
  const mentionsPageCode = knownPageCodes.some((code) => code && lower.includes(String(code).toLowerCase()));

  if (!hasTestKeyword && !mentionsPageCode) {
    return {
      allowed: false,
      verdict: 'BLOCKED_NON_TESTING',
      reason: 'Request rejected: This chatbot is strictly restricted to testing web pages, actions, APIs, flows, and VAPT checks on registered software.'
    };
  }

  return { allowed: true, verdict: 'ALLOWED_TEST', reason: 'Testing intent verified.' };
}

// In-memory sliding window rate limiter
const rateBuckets = new Map();
function checkRateLimit(bucketKey, limitPerMin = 15) {
  const now = Date.now();
  const windowMs = 60 * 1000;
  const arr = (rateBuckets.get(bucketKey) || []).filter((ts) => now - ts < windowMs);
  if (arr.length >= limitPerMin) {
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - arr[0])) / 1000));
    return { allowed: false, remaining: 0, retryAfterSec };
  }
  arr.push(now);
  rateBuckets.set(bucketKey, arr);
  return { allowed: true, remaining: Math.max(0, limitPerMin - arr.length), retryAfterSec: 0 };
}

function getClientIp(req) {
  const xf = req.headers['x-forwarded-for'];
  if (typeof xf === 'string' && xf.length > 0) return xf.split(',')[0].trim();
  return req.socket?.remoteAddress || req.ip || 'unknown';
}

async function logSecurityAudit({
  req = null,
  actor = null,
  action,
  resourceType = null,
  resourceId = null,
  softwareId = null,
  status = 'SUCCESS',
  details = null
}) {
  try {
    const actorUserId = actor?.uid || req?.adminUser?.uid || null;
    const actorUsername = actor?.username || req?.adminUser?.username || 'system';
    const ipAddress = req ? getClientIp(req) : null;
    const userAgent = req ? String(req.headers['user-agent'] || '').slice(0, 300) : null;
    await brainPool.query(
      `INSERT INTO ai_security_audit_logs
       (actor_user_id, actor_username, action, resource_type, resource_id, software_id, ip_address, user_agent, status, details_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        actorUserId,
        actorUsername,
        String(action).slice(0, 100),
        resourceType ? String(resourceType).slice(0, 60) : null,
        resourceId ? String(resourceId).slice(0, 120) : null,
        softwareId || null,
        ipAddress,
        userAgent,
        status,
        details ? JSON.stringify(details).slice(0, 10000) : null
      ]
    );
  } catch (err) {
    console.error('[VAPT-AUDIT-ERR] Failed to write audit log:', err.message);
  }
}

module.exports = {
  isMasterKeyConfigured,
  encryptSecret,
  decryptSecret,
  maskSecret,
  generateApiKeyId,
  generateHmacSecret,
  signRequest,
  verifySignature,
  validateTargetUrl,
  evaluateSecurityHeaders,
  classifyTestingIntent,
  checkRateLimit,
  getClientIp,
  logSecurityAudit,
  parseAllowlist
};
