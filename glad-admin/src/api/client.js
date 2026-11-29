// Tiny fetch wrapper used by every api/*.js module when VITE_USE_MOCK=false.

export const USE_MOCK = import.meta.env.DEV && import.meta.env.VITE_USE_MOCK === 'true';
const defaultApiUrl = import.meta.env.DEV
  ? 'http://localhost:3000/api/admin'
  : '/api/admin';
const configuredApiUrl = (import.meta.env.VITE_API_URL || defaultApiUrl).replace(/\/+$/, '');
export const API_URL = configuredApiUrl.endsWith('/api/admin')
  ? configuredApiUrl
  : configuredApiUrl.endsWith('/api')
    ? `${configuredApiUrl}/admin`
    : `${configuredApiUrl}/api/admin`;
export const ASSET_URL = import.meta.env.VITE_ASSET_URL || '';

// Pretend to be a network call in mock mode (so loading skeletons are visible).
export const simulate = (value, ms = 450) =>
  new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), ms));

export async function request(path, { method = 'GET', body, redirectOnUnauthorized = true } = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    method,
    credentials: 'include',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  let data = null;
  let invalidJson = false;
  try {
    data = await response.json();
  } catch {
    invalidJson = true;
  }
  if (response.status === 401 && redirectOnUnauthorized) {
    window.dispatchEvent(new Event('admin:unauthorized'));
  }
  if (!response.ok) {
    const error = new Error(
      data?.error || (invalidJson ? 'The API returned a non-JSON error response.' : 'Something went wrong')
    );
    error.status = response.status;
    throw error;
  }
  if (invalidJson || data === null) {
    const error = new Error('The API returned no JSON data. Check VITE_API_URL and the server route.');
    error.status = response.status;
    throw error;
  }
  return data;
}
