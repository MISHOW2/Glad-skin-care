import { randomBytes } from 'node:crypto'
import bcrypt from 'bcryptjs'
import { pool } from '../../db.js'
import { auditFromRequest, logAdminAction } from '../../services/auditLog.js'
import {
  createAdminSession,
  setAdminSessionCookie,
  clearAdminSessionCookie
} from '../../services/adminSessions.js'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const DUMMY_PASSWORD_HASH = bcrypt.hash(randomBytes(32).toString('hex'), 12)

function publicAdmin(admin) {
  return { id: admin.id, name: admin.name, role: 'Admin', email: admin.email }
}

export async function login(req, res) {
  res.set('Cache-Control', 'no-store')
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
  const password = typeof req.body?.password === 'string' ? req.body.password : ''
  if (!EMAIL_PATTERN.test(email) || Buffer.byteLength(password, 'utf8') > 72) {
    return res.status(400).json({ error: 'A valid email and password are required.' })
  }

  const { rows } = await pool.query(
    'SELECT id, email, name, password_hash AS "passwordHash" FROM admin_users WHERE email = $1',
    [email]
  )
  const admin = rows[0]
  const hash = admin ? admin.passwordHash : await DUMMY_PASSWORD_HASH
  const passwordMatches = await bcrypt.compare(password, hash)
  if (!admin || !passwordMatches) {
    await logAdminAction({ email, action: 'login_failed', ip: req.ip ?? null })
    return res.status(401).json({ error: 'Invalid email or password.' })
  }

  const token = await createAdminSession(admin.id)
  setAdminSessionCookie(res, token)
  await logAdminAction({ adminId: admin.id, email: admin.email, action: 'login_success', ip: req.ip ?? null })
  return res.json({ user: publicAdmin(admin) })
}

export function currentAdmin(req, res) {
  res.set('Cache-Control', 'no-store')
  return res.json({ user: req.admin })
}

export async function logout(req, res) {
  res.set('Cache-Control', 'no-store')
  await pool.query('DELETE FROM admin_sessions WHERE session_hash = $1', [
    req.adminSessionHash
  ])
  await auditFromRequest(req, 'logout', 'admin_user', req.admin.id, {})
  clearAdminSessionCookie(res)
  return res.json({ ok: true })
}
