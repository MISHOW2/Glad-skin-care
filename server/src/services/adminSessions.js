import { createHash, randomBytes } from 'node:crypto'
import { pool } from '../db.js'

export const ADMIN_SESSION_COOKIE = 'glad_admin_session'
export const ADMIN_SESSION_DURATION_MS = 8 * 60 * 60 * 1000

export function hashSessionToken(token) {
  return createHash('sha256').update(token).digest('hex')
}

export function readSessionToken(req) {
  const cookieHeader = req.get('cookie') || ''
  for (const part of cookieHeader.split(';')) {
    const separator = part.indexOf('=')
    if (separator < 0 || part.slice(0, separator).trim() !== ADMIN_SESSION_COOKIE) continue
    const value = part.slice(separator + 1).trim()
    return /^[A-Za-z0-9_-]{43}$/.test(value) ? value : null
  }
  return null
}

function cookieOptions() {
  const sameSite = process.env.ADMIN_COOKIE_SAME_SITE || 'lax'
  if (!['strict', 'lax', 'none'].includes(sameSite)) {
    throw new Error('ADMIN_COOKIE_SAME_SITE must be strict, lax, or none.')
  }
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production' || sameSite === 'none',
    sameSite,
    path: '/',
    maxAge: ADMIN_SESSION_DURATION_MS
  }
}

export function setAdminSessionCookie(res, token) {
  res.cookie(ADMIN_SESSION_COOKIE, token, cookieOptions())
}

export function clearAdminSessionCookie(res) {
  res.clearCookie(ADMIN_SESSION_COOKIE, cookieOptions())
}

export async function createAdminSession(adminId) {
  await pool.query('DELETE FROM admin_sessions WHERE expires_at <= now()')
  const token = randomBytes(32).toString('base64url')
  const expiresAt = new Date(Date.now() + ADMIN_SESSION_DURATION_MS)
  await pool.query(`
    INSERT INTO admin_sessions (session_hash, admin_id, expires_at)
    VALUES ($1, $2, $3)
  `, [hashSessionToken(token), adminId, expiresAt])
  return token
}
