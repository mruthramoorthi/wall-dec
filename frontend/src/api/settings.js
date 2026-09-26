import request from './client.js';

export async function getSettings() {
  return request('/settings');
}

export async function updateSettings(settings) {
  return request('/settings', {
    method: 'PUT',
    body: settings
  });
}

export async function testOrderNotification(payload) {
  return request('/settings/test-order-notification', {
    method: 'POST',
    body: payload
  });
}
