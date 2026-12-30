import { getCurrentPageId } from '../utils/pageContext';

// Thin fetch wrapper shared by every resource module in src/api/.
const BASE = '/api';

async function request(path, { method = 'GET', body, isForm, headers = {} } = {}) {
  const opts = { method, headers: { ...headers } };

  // Attach JWT auth token when available (required by admin-protected routes)
  if (typeof localStorage !== 'undefined' && !opts.headers['Authorization']) {
    const token = localStorage.getItem('auth_token');
    if (token) {
      opts.headers['Authorization'] = `Bearer ${token}`;
    }
  }

  // Automatically attach active screen / page ID
  const pageId = getCurrentPageId();
  if (pageId) {
    opts.headers['X-Page-Id'] = String(pageId);
  }

  if (body !== undefined) {
    if (isForm || (typeof FormData !== 'undefined' && body instanceof FormData)) {
      if (pageId && typeof FormData !== 'undefined' && body instanceof FormData && !body.has('page_id')) {
        body.append('page_id', String(pageId));
      }
      opts.body = body; // FormData - browser sets the multipart boundary header
    } else {
      opts.headers['Content-Type'] = 'application/json';
      let payload = body;
      if (pageId && payload && typeof payload === 'object' && !Array.isArray(payload) && payload.page_id === undefined) {
        payload = { ...payload, page_id: pageId };
      }
      opts.body = JSON.stringify(payload);
    }
  }
  // Check offline status before attempting request
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('app_network_offline', {
        detail: { message: 'No internet connection detected.' }
      }));
    }
    const err = new Error('No internet connection. Please check your network and try again.');
    err.isOffline = true;
    throw err;
  }

  let res;
  try {
    res = await fetch(`${BASE}${path}`, opts);
  } catch (fetchErr) {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('app_network_offline', {
        detail: { message: fetchErr.message || 'Network fetch failed.' }
      }));
    }
    const err = new Error('Unable to connect to the server. Please check your internet connection.');
    err.isOffline = true;
    err.originalError = fetchErr;
    throw err;
  }

  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = data?.error?.message || `Request failed (${res.status})`;
    const err = new Error(message);
    err.field = data?.error?.field || null;
    err.status = res.status;
    throw err;
  }
  return data;
}

export default request;
