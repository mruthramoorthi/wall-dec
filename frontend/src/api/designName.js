import { API_BASE } from '../utils/apiConfig.js';

export async function listDesignNames(page = 1, pageSize = 20, opts = {}) {
  const params = new URLSearchParams({ page, pageSize });
  if (opts.search || opts.q) params.set('search', opts.search || opts.q);
  if (opts.sortBy) params.set('sortBy', opts.sortBy);
  if (opts.sortDir) params.set('sortDir', opts.sortDir);
  if (opts.product_name_uid) params.set('product_name_uid', opts.product_name_uid);
  if (opts.isActive !== undefined && opts.isActive !== null && opts.isActive !== '') {
    params.set('isActive', opts.isActive);
  }
  if (opts.all) params.set('all', 'true');

  const res = await fetch(`${API_BASE}/api/design-name?${params.toString()}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to list design names');
  }
  return res.json();
}

export async function getDesignName(uid) {
  const res = await fetch(`${API_BASE}/api/design-name/${uid}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to fetch design name');
  }
  return res.json();
}

export async function createDesignName(data) {
  const res = await fetch(`${API_BASE}/api/design-name`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to create design name');
  }
  return res.json();
}

export async function updateDesignName(uid, data) {
  const res = await fetch(`${API_BASE}/api/design-name/${uid}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to update design name');
  }
  return res.json();
}

export async function deleteDesignName(uid) {
  const res = await fetch(`${API_BASE}/api/design-name/${uid}`, {
    method: 'DELETE',
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to delete design name');
  }
  return res.json();
}
