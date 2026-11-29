import { USE_MOCK, request, simulate } from './client.js';
import { settings, setSettings } from '../data/mockDb.js';

// Expected API:  GET /settings  /  PUT /settings

export async function getSettings() {
  if (!USE_MOCK) return request('/settings');
  return simulate(settings);
}

export async function saveSettings(next) {
  if (!USE_MOCK) return request('/settings', { method: 'PUT', body: next });
  setSettings(next);
  return simulate(next);
}
