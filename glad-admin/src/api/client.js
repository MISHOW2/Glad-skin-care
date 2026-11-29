// Tiny fetch wrapper used by every api/*.js module when VITE_USE_MOCK=false.

export const USE_MOCK = import.meta.env.DEV && import.meta.env.VITE_USE_MOCK === 'true';
export const API_URL = import.meta.env.VITE_API_URL || '/api';
export const ASSET_URL = import.meta.env.VITE_ASSET_URL || '';

// Pretend to be a network call in mock mode (so loading skeletons are visible).
export const simulate = (value, ms = 450) =>
  new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), ms));

export async function request(path, { method = 'GET', body, redirectOnUnauthorized = true } = {}) {
  const token = localStorage.getItem('glad_admin_token');

  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await response.json().catch(() => null);
  if (response.status === 401 && redirectOnUnauthorized) {
    window.dispatchEvent(new Event('admin:unauthorized'));
  }
  if (!response.ok) throw new Error(data?.error || 'Something went wrong');
  return data;
}
