import bcrypt from 'bcryptjs'
import { pool } from '../../db.js'
import { auditFromRequest } from '../../services/auditLog.js'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export async function getSettings(req, res) {
  const { rows } = await pool.query(
    'SELECT notification_email AS "orderNotificationEmail" FROM settings WHERE id = 1'
  )
  if (!rows[0]) throw new Error('Settings record is missing.')
  return res.json(rows[0])
}

export async function updateSettings(req, res) {
  const body = req.body
  if (!body || typeof body !== 'object' || Array.isArray(body) ||
      Object.keys(body).length !== 1 ||
      (body.orderNotificationEmail !== null && typeof body.orderNotificationEmail !== 'string')) {
    return res.status(400).json({ error: 'Provide an order notification email address or null.' })
  }

  const email = body.orderNotificationEmail?.trim() || null
  if (email && (email.length > 254 || !EMAIL_PATTERN.test(email))) {
    return res.status(400).json({ error: 'Enter a valid order notification email address.' })
  }

  const { rows } = await pool.query(`
    UPDATE settings
    SET notification_email = $1, updated_at = now()
    WHERE id = 1
    RETURNING notification_email AS "orderNotificationEmail"
  `, [email])
  if (!rows[0]) throw new Error('Settings record is missing.')
  await auditFromRequest(req, 'settings_updated', 'settings', 'notification_email', {
    orderNotificationEmail: rows[0].orderNotificationEmail
  })
  return res.json(rows[0])
}

export async function updatePassword(req, res) {
  const body = req.body
  if (!body || typeof body !== 'object' || Array.isArray(body) ||
      Object.keys(body).length !== 2 ||
      typeof body.currentPassword !== 'string' ||
      !body.currentPassword ||
      Buffer.byteLength(body.currentPassword, 'utf8') > 72 ||
      typeof body.newPassword !== 'string') {
    return res.status(400).json({ error: 'Current and new passwords are required.' })
  }
  const passwordBytes = Buffer.byteLength(body.newPassword, 'utf8')
  if (passwordBytes < 12 || passwordBytes > 72) {
    return res.status(400).json({ error: 'New password must be between 12 and 72 bytes.' })
  }

  const adminResult = await pool.query(
    'SELECT password_hash FROM admin_users WHERE id = $1',
    [req.admin.id]
  )
  const admin = adminResult.rows[0]
  if (!admin) return res.status(401).json({ error: 'Admin session is no longer valid.' })
  if (!await bcrypt.compare(body.currentPassword, admin.password_hash)) {
    return res.status(400).json({ error: 'Current password is incorrect.' })
  }

  const passwordHash = await bcrypt.hash(body.newPassword, 12)
  const client = await pool.connect()
  let transactionStarted = false
  try {
    await client.query('BEGIN')
    transactionStarted = true
    await client.query(
      'UPDATE admin_users SET password_hash = $1 WHERE id = $2',
      [passwordHash, req.admin.id]
    )
    await client.query(`
      DELETE FROM admin_sessions
      WHERE admin_id = $1 AND session_hash <> $2
    `, [req.admin.id, req.adminSessionHash])
    await client.query('COMMIT')
    transactionStarted = false
  } catch (error) {
    if (transactionStarted) await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
  await auditFromRequest(req, 'password_changed', 'admin_user', req.admin.id, {})
  return res.json({ message: 'Password changed.' })
}
