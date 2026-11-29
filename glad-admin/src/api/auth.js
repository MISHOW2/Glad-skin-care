import { USE_MOCK, request, simulate } from './client.js';
import { MOCK_PASSWORD, mockUser } from '../data/mockDb.js';

// Expected API: POST /auth/login  { email, password } -> { token, user }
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
  return { token: 'mock-token', user: mockUser };
}
