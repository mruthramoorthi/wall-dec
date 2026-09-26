import request from './client.js';

export const getWhatsappStatus = () => request('/whatsapp/status');

export const triggerWhatsappOnline = () => request('/whatsapp/trigger-online', { method: 'POST' });

export const reconnectWhatsapp = () => request('/whatsapp/reconnect', { method: 'POST' });

export const resetWhatsapp = () => request('/whatsapp/reset', { method: 'POST' });

export const getWhatsappLogs = (params = {}) => {
  const cleanParams = Object.entries(params).reduce((acc, [k, v]) => {
    if (v !== undefined && v !== null && v !== '') acc[k] = v;
    return acc;
  }, {});
  const query = new URLSearchParams(cleanParams).toString();
  return request(`/whatsapp/logs${query ? `?${query}` : ''}`);
};

export const sendWhatsappMessage = (data) => request('/whatsapp/send', { method: 'POST', body: data });

export const sendWhatsappImage = (data) => request('/whatsapp/send-image', { method: 'POST', body: data });

export const retryWhatsappLog = (id) => request(`/whatsapp/retry/${id}`, { method: 'POST' });

export const deleteWhatsappLog = (id) => request(`/whatsapp/logs/${id}`, { method: 'DELETE' });

export const clearWhatsappLogs = () => request('/whatsapp/logs', { method: 'DELETE' });

export const getWhatsappContacts = (params = {}) => {
  const cleanParams = Object.entries(params).reduce((acc, [k, v]) => {
    if (v !== undefined && v !== null && v !== '') acc[k] = v;
    return acc;
  }, {});
  const query = new URLSearchParams(cleanParams).toString();
  return request(`/whatsapp/contacts${query ? `?${query}` : ''}`);
};

export const syncWhatsappContacts = () => request('/whatsapp/contacts/sync', { method: 'POST' });

export const importWhatsappContacts = (formData) => request('/whatsapp/contacts/import', {
  method: 'POST',
  body: formData,
  isForm: true
});

export const parseWhatsappContactsFile = (formData) => request('/whatsapp/parse-contacts-file', {
  method: 'POST',
  body: formData,
  isForm: true
});

export const sendBulkWhatsapp = (data) => request('/whatsapp/send-bulk', {
  method: 'POST',
  body: data
});

export const getWhatsappTemplateUrl = (format = 'xlsx') => `/api/whatsapp/download-template?format=${format}`;

