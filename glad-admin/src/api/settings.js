import { USE_MOCK, request, simulate } from './client.js';
import {
  MOCK_PASSWORD,
  orderNotificationEmail,
  setMockPassword,
  setOrderNotificationEmail,
} from '../data/mockDb.js';

export async function getAdminSettings() {
  if (!USE_MOCK) return request('/admin/settings');
  return simulate({ orderNotificationEmail });
}

export async function saveOrderNotificationEmail(email) {
  if (!USE_MOCK) {
    return request('/admin/settings/notification-email', {
      method: 'PUT',
      body: { email: email || null },
    });
  }
  setOrderNotificationEmail(email);
  return simulate({ orderNotificationEmail: email });
}

export async function changeAdminPassword(currentPassword, newPassword) {
  if (!USE_MOCK) {
    return request('/admin/settings/password', {
      method: 'PUT',
      body: { currentPassword, newPassword },
    });
  }
  await simulate(null, 300);
  if (currentPassword !== MOCK_PASSWORD) throw new Error('Current password is incorrect.');
  setMockPassword(newPassword);
}
