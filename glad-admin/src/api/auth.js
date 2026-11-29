import { USE_MOCK, request, simulate } from './client.js';
import { MOCK_PASSWORD, mockUser } from '../data/mockDb.js';

// API: session cookie is set by POST /auth/login; user data is never persisted in the browser.
export async function login(email, password) {
  if (!USE_MOCK) {
    return request('/auth/login', {
      method: 'POST',
      body: { email, password },
      redirectOnUnauthorized: false,
    });
  }

  await simulate(null, 600);
  if (email.trim().toLowerCase() !== mockUser.email || password !== MOCK_PASSWORD) {
    throw new Error('Incorrect email or password. Please try again.');
  }
  return { user: mockUser };
}

export async function getCurrentAdmin() {
  if (!USE_MOCK) {
    const result = await request('/auth/me', { redirectOnUnauthorized: false });
    if (!result || typeof result !== 'object' || !Object.hasOwn(result, 'user')) {
      throw new Error('The admin session endpoint returned an invalid response.');
    }
    return result;
  }
  return simulate({ user: null }, 150);
}

export async function logout() {
  if (!USE_MOCK) return request('/auth/logout', { method: 'POST' });
  return simulate({ ok: true }, 150);
}
