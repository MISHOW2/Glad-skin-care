import { pool } from '../../db.js'
import {
  clearAdminSessionCookie,
  hashSessionToken,
  readSessionToken
} from '../../services/adminSessions.js'

export async function requireAdmin(req, res, next) {
  const token = readSessionToken(req)
  if (!token) {
    clearAdminSessionCookie(res)
    return res.status(401).json({ error: 'Authentication required.' })
  }

  const sessionHash = hashSessionToken(token)
  const { rows } = await pool.query(`
    SELECT u.id, u.email, u.name
    FROM admin_sessions s
    JOIN admin_users u ON u.id = s.admin_id
    WHERE s.session_hash = $1 AND s.expires_at > now()
  `, [sessionHash])
  const admin = rows[0]
  if (!admin) {
    clearAdminSessionCookie(res)
    return res.status(401).json({ error: 'Authentication required.' })
  }

  req.admin = { id: admin.id, email: admin.email, name: admin.name, role: 'Admin' }
  req.adminSessionHash = sessionHash
  return next()
}
