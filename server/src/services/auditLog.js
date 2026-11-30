import { pool } from '../db.js'

// Fails open on purpose: a broken audit table must never block the shop owner
// from fulfilling orders, but the failure is always logged.
export async function logAdminAction({
  adminId = null,
  email,
  action,
  targetType = null,
  targetId = null,
  details = {},
  ip = null
}, db = pool) {
  try {
    await db.query(`
      INSERT INTO admin_audit_log (admin_id, admin_email, action, target_type, target_id, details, ip)
      VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7)
    `, [
      adminId,
      String(email || 'unknown').slice(0, 254),
      action,
      targetType,
      targetId === null || targetId === undefined ? null : String(targetId),
      JSON.stringify(details),
      ip
    ])
  } catch (error) {
    console.error('Audit log write failed:', error)
  }
}

export function auditFromRequest(req, action, targetType, targetId, details) {
  return logAdminAction({
    adminId: req.admin?.id ?? null,
    email: req.admin?.email,
    action,
    targetType,
    targetId,
    details,
    ip: req.ip ?? null
  })
}
