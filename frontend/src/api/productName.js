import { API_BASE } from '../utils/apiConfig.js';

export async function listProductNames(page = 1, pageSize = 20, opts = {}) {
  const params = new URLSearchParams({ page, pageSize });
  if (opts.search || opts.q) params.set('search', opts.search || opts.q);
  if (opts.sortBy) params.set('sortBy', opts.sortBy);
  if (opts.sortDir) params.set('sortDir', opts.sortDir);
  if (opts.isActive !== undefined && opts.isActive !== null && opts.isActive !== '') {
    params.set('isActive', opts.isActive);
  }
  if (opts.all) params.set('all', 'true');

  const res = await fetch(`${API_BASE}/api/product-name?${params.toString()}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to list product names');
  }
  return res.json();
}

export async function getProductName(uid) {
  const res = await fetch(`${API_BASE}/api/product-name/${uid}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to fetch product name');
  }
  return res.json();
}

export async function createProductName(data) {
  const res = await fetch(`${API_BASE}/api/product-name`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to create product name');
  }
  return res.json();
}

export async function updateProductName(uid, data) {
  const res = await fetch(`${API_BASE}/api/product-name/${uid}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to update product name');
  }
  return res.json();
}

export async function deleteProductName(uid) {
  const res = await fetch(`${API_BASE}/api/product-name/${uid}`, {
    method: 'DELETE',
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to delete product name');
  }
  return res.json();
}
