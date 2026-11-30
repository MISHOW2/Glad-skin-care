import { pool } from '../../db.js'
import { getOrderEmailData } from '../../services/orderPayments.js'
import { getAdminOrderByNumber, getAdminOrders } from '../../services/adminOrders.js'
import { sendDeliveredEmail, sendShippedEmail } from '../../services/emails.js'
import { auditFromRequest } from '../../services/auditLog.js'

const transitions = {
  packing: ['paid'],
  shipped: ['packing'],
  delivered: ['shipped'],
  cancelled: ['pending', 'failed', 'paid', 'packing']
}

function isHttpsUrl(value) {
  try {
    return new URL(value).protocol === 'https:'
  } catch {
    return false
  }
}

export async function listOrders(req, res) {
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 100, 1), 200)
  const offset = Math.max(parseInt(req.query.offset, 10) || 0, 0)
  return res.json(await getAdminOrders(pool, { limit, offset }))
}

export async function getOrder(req, res) {
  const order = await getAdminOrderByNumber(pool, req.params.id)
  if (!order) return res.status(404).json({ error: 'Order not found.' })
  return res.json(order)
}

export async function updateOrderStatus(req, res) {
  const body = req.body
  const allowedKeys = new Set(['status', 'courier', 'trackingNumber', 'trackingUrl'])
  if (!body || typeof body !== 'object' || Array.isArray(body) ||
      Object.keys(body).some((key) => !allowedKeys.has(key))) {
    return res.status(400).json({ error: 'Invalid order status request.' })
  }

  const nextStatus = body.status
  const expectedStatuses = typeof nextStatus === 'string' && Object.hasOwn(transitions, nextStatus)
    ? transitions[nextStatus]
    : null
  if (!expectedStatuses) {
    return res.status(400).json({ error: 'Invalid order status transition.' })
  }

  if (nextStatus !== 'shipped' &&
      ['courier', 'trackingNumber', 'trackingUrl'].some((key) => Object.hasOwn(body, key))) {
    return res.status(400).json({ error: 'Shipping details are only accepted when marking an order shipped.' })
  }

  let courier = null
  let trackingNumber = null
  let trackingUrl = null
  if (nextStatus === 'shipped') {
    if (typeof body.courier !== 'string' || typeof body.trackingNumber !== 'string' ||
        (body.trackingUrl !== undefined && typeof body.trackingUrl !== 'string')) {
      return res.status(400).json({ error: 'Courier and tracking number are required.' })
    }
    courier = body.courier.trim()
    trackingNumber = body.trackingNumber.trim()
    trackingUrl = body.trackingUrl?.trim() || ''
    if (!courier || courier.length > 120 || !trackingNumber || trackingNumber.length > 120) {
      return res.status(400).json({ error: 'Courier and tracking number are required.' })
    }
    if (trackingUrl && (trackingUrl.length > 2048 || !isHttpsUrl(trackingUrl))) {
      return res.status(400).json({ error: 'Tracking URL must be a valid HTTPS URL.' })
    }
  }

  const client = await pool.connect()
  let transactionStarted = false
  let updated
  let emailOrder
  try {
    await client.query('BEGIN')
    transactionStarted = true
    const result = await client.query(`
      UPDATE orders
      SET
        status = $1,
        packing_at = CASE WHEN $1 = 'packing' THEN COALESCE(packing_at, now()) ELSE packing_at END,
        shipped_at = CASE WHEN $1 = 'shipped' THEN COALESCE(shipped_at, now()) ELSE shipped_at END,
        delivered_at = CASE WHEN $1 = 'delivered' THEN COALESCE(delivered_at, now()) ELSE delivered_at END,
        cancelled_at = CASE WHEN $1 = 'cancelled' THEN COALESCE(cancelled_at, now()) ELSE cancelled_at END,
        courier = CASE WHEN $1 = 'shipped' THEN $4 ELSE courier END,
        tracking_number = CASE WHEN $1 = 'shipped' THEN $5 ELSE tracking_number END,
        tracking_url = CASE WHEN $1 = 'shipped' THEN $6 ELSE tracking_url END
      WHERE order_number = $2 AND status = ANY($3::text[])
        AND (
          $1 <> 'cancelled'
          OR (status IN ('pending', 'failed') AND paid_at IS NULL)
          OR (status IN ('paid', 'packing') AND paid_at IS NOT NULL)
        )
      RETURNING id
    `, [
      nextStatus,
      req.params.id,
      expectedStatuses,
      courier,
      trackingNumber,
      trackingUrl
    ])

    if (!result.rows[0]) {
      const { rows } = await client.query(
        'SELECT id FROM orders WHERE order_number = $1',
        [req.params.id]
      )
      await client.query('ROLLBACK')
      transactionStarted = false
      if (!rows[0]) return res.status(404).json({ error: 'Order not found.' })
      return res.status(409).json({ error: 'Order status has changed or this transition is not allowed.' })
    }

    updated = await getAdminOrderByNumber(client, req.params.id)
    if (nextStatus === 'shipped' || nextStatus === 'delivered') {
      emailOrder = await getOrderEmailData(client, result.rows[0].id)
      await client.query(`
        INSERT INTO email_notifications (order_id, email_type, recipient)
        VALUES ($1, $2, $3)
        ON CONFLICT DO NOTHING
      `, [
        result.rows[0].id,
        nextStatus,
        emailOrder.email
      ])
    }
    await client.query('COMMIT')
    transactionStarted = false
  } catch (error) {
    if (transactionStarted) await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }

  await auditFromRequest(req, 'order_status_changed', 'order', req.params.id, {
    status: nextStatus,
    ...(nextStatus === 'shipped' ? { courier, trackingNumber } : {})
  })

  if (nextStatus === 'shipped' || nextStatus === 'delivered') {
    try {
      if (nextStatus === 'shipped') await sendShippedEmail(emailOrder)
      else await sendDeliveredEmail(emailOrder)
    } catch (error) {
      console.error(`Order ${nextStatus} email delivery failed for ${req.params.id}:`, error)
    }
  }

  return res.json(updated)
}
