const jwt = require('jsonwebtoken');
const { logSecurityAudit } = require('../services/vaptSecurityService.cjs');

const JWT_SECRET = process.env.JWT_SECRET || 'inventory_erp_jwt_secret_key_2026_safe';

const ALLOWED_ADMIN_ROLES = new Set(['admin', 'superadmin', 'super_admin']);

/**
 * Enforces strict JWT authentication and Admin RBAC for all AI Testing Chatbot endpoints.
 * Logs denied/unauthorized attempts to ai_security_audit_logs.
 */
async function requireBrainAdmin(req, res, next) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    await logSecurityAudit({
      req,
      action: 'AUTH_MISSING_TOKEN',
      resourceType: 'TESTING_BOT_API',
      resourceId: req.originalUrl,
      status: 'DENIED',
      details: { reason: 'Missing Bearer Authorization header' }
    });
    return res.status(401).json({
      error: { field: 'authorization', message: 'Admin authentication required. Please log in as an Admin.' }
    });
  }

  const token = authHeader.slice(7).trim();
  let decoded;
  try {
    decoded = jwt.verify(token, JWT_SECRET);
  } catch (err) {
    await logSecurityAudit({
      req,
      action: 'AUTH_INVALID_TOKEN',
      resourceType: 'TESTING_BOT_API',
      resourceId: req.originalUrl,
      status: 'DENIED',
      details: { reason: err.name }
    });
    return res.status(401).json({
      error: { field: 'authorization', message: 'Invalid or expired session token. Please log in again.' }
    });
  }

  const role = String(decoded.role || '').toLowerCase();
  const rolePosition = String(decoded.role_position || '').toLowerCase();
  const isAdmin =
    ALLOWED_ADMIN_ROLES.has(role) ||
    rolePosition.includes('admin') ||
    rolePosition.includes('super');

  if (!isAdmin) {
    await logSecurityAudit({
      req,
      actor: { uid: decoded.uid, username: decoded.username || decoded.email || decoded.uid },
      action: 'RBAC_ADMIN_DENIED',
      resourceType: 'TESTING_BOT_API',
      resourceId: req.originalUrl,
      status: 'DENIED',
      details: { role, role_position: decoded.role_position || null }
    });
    return res.status(403).json({
      error: { field: 'role', message: 'Forbidden: Only Admin users can access the AI Testing Chatbot and VAPT controls.' }
    });
  }

  req.adminUser = {
    uid: decoded.uid || decoded.id || null,
    username: decoded.username || decoded.name || decoded.email || 'admin',
    role,
    role_position: decoded.role_position || 'Admin'
  };

  // Attach VAPT defensive response headers
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Cache-Control', 'no-store');

  next();
}

module.exports = { requireBrainAdmin };
