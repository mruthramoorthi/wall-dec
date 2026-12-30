import request from './client.js';

const BASE = '/brain/testing-bot';

// Admin Gemini & Security Config
export const getTestingBotConfig = () => request(`${BASE}/config`);
export const updateTestingBotConfig = (data) =>
  request(`${BASE}/config`, { method: 'PUT', body: data });

// Registered Software Connectors
export const listRegisteredSoftware = () => request(`${BASE}/software`);
export const createRegisteredSoftware = (data) =>
  request(`${BASE}/software`, { method: 'POST', body: data });
export const updateRegisteredSoftware = (id, data) =>
  request(`${BASE}/software/${id}`, { method: 'PUT', body: data });
export const rotateSoftwareSecret = (id) =>
  request(`${BASE}/software/${id}/rotate-secret`, { method: 'POST' });
export const verifySoftwareHandshake = (id) =>
  request(`${BASE}/software/${id}/handshake`, { method: 'POST' });
export const deleteRegisteredSoftware = (id) =>
  request(`${BASE}/software/${id}`, { method: 'DELETE' });

// Testing-Only AI Chat Sessions & Messages
export const listTestSessions = (softwareId = null) =>
  request(`${BASE}/sessions${softwareId ? `?software_id=${softwareId}` : ''}`);
export const createTestSession = (data) =>
  request(`${BASE}/sessions`, { method: 'POST', body: data });
export const getSessionMessages = (sessionId) =>
  request(`${BASE}/sessions/${sessionId}/messages`);
export const sendTestMessage = (sessionId, data) =>
  request(`${BASE}/sessions/${sessionId}/messages`, { method: 'POST', body: data });

// VAPT Audit Logs
export const getTestingAuditLogs = (params = {}) => {
  const qs = new URLSearchParams(params).toString();
  return request(`${BASE}/audit-logs${qs ? `?${qs}` : ''}`);
};
