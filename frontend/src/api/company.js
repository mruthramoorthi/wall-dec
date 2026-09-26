import request from './client.js';

export const getCompany        = ()     => request('/company');
export const saveCompany       = (data) => request('/company', { method: 'POST', body: data });
export const getWhatsappStatus = ()     => request('/company/whatsapp-status');
export const reconnectWhatsapp = ()     => request('/company/whatsapp-reconnect', { method: 'POST' });
export const resetWhatsapp     = ()     => request('/company/whatsapp-reset', { method: 'POST' });
export const toggleWhatsappService = (enabled) => request('/company/whatsapp-toggle', { method: 'POST', body: { enabled } });
export const testWhatsapp      = (data) => request('/company/test-whatsapp', { method: 'POST', body: data });
