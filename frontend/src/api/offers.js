import request from './client.js';

export const listOffers = (page = 1, pageSize = 15, { search = '', sortBy = '', sortDir = '', isActive = '', targetType = '' } = {}) =>
  request(`/offers?page=${page}&pageSize=${pageSize}&search=${encodeURIComponent(search)}&sortBy=${sortBy}&sortDir=${sortDir}&isActive=${isActive}&targetType=${targetType}`);

export const getActiveOffers = () => request('/offers/active');

export const getOffer = (uid) => request(`/offers/${uid}`);

export const createOffer = (data) => request('/offers', { method: 'POST', body: data });

export const updateOffer = (uid, data) => request(`/offers/${uid}`, { method: 'PUT', body: data });

export const deleteOffer = (uid) => request(`/offers/${uid}`, { method: 'DELETE' });

export const toggleOfferActive = (uid, is_active) =>
  request(`/offers/${uid}/toggle`, { method: 'PATCH', body: { is_active } });

export const uploadOfferMedia = async (file) => {
  const formData = new FormData();
  formData.append('file', file);
  return request('/offers/upload-media', {
    method: 'POST',
    body: formData
  });
};
