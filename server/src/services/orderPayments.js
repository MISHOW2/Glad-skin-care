import { createHash, randomBytes } from 'node:crypto'
import { pool } from '../db.js'
import {
  sendDuplicatePaymentOwnerEmail,
  sendOrderPaidEmails,
  sendPaymentFailedEmail
} from './emails.js'

export async function getOrderEmailData(client, orderId) {
  const { rows } = await client.query(`
    SELECT
      o.id AS "orderId",
      o.order_number AS "orderNumber",
      o.email,
      o.phone,
      o.first_name AS "firstName",
      o.last_name AS "lastName",
      o.street,
      o.suburb,
      o.city,
      o.postal_code AS "postalCode",
      o.province,
      o.store_location AS "storeLocation",
      o.delivery_option_id AS "deliveryId",
      o.delivery_name AS "deliveryName",
      o.courier,
      o.tracking_number AS "trackingNumber",
      o.tracking_url AS "trackingUrl",
      o.delivery_fee AS "deliveryFee",
      o.subtotal,
      o.total,
      o.status,
      o.created_at AS "createdAt"
    FROM orders o
    WHERE o.id = $1
  `, [orderId])

  if (!rows[0]) return null
  const order = rows[0]
  const { rows: items } = await client.query(`
    SELECT
      oi.product_name AS name,
      oi.product_size AS size,
      oi.product_short_description AS "shortDescription",
      oi.product_image AS image,
      oi.quantity,
      oi.unit_price AS price
    FROM order_items oi
    WHERE oi.order_id = $1
    ORDER BY oi.id
  `, [orderId])

  return { ...order, items }
}

async function logEmailError(action, error) {
  console.error(`${action} email delivery failed:`, error)
}

export async function markPaymentSuccessful({ reference, amount, currency }) {
  const client = await pool.connect()
  let transactionStarted = false
  let result

  try {
    await client.query('BEGIN')
    transactionStarted = true
    const { rows } = await client.query(`
      SELECT
        p.id AS "paymentId",
        p.order_id AS "orderId",
        p.status AS "paymentStatus",
        p.amount,
        p.currency,
        o.status AS "orderStatus"
      FROM payments p
      JOIN orders o ON o.id = p.order_id
      WHERE p.reference = $1
      FOR UPDATE OF p, o
    `, [reference])
    const payment = rows[0]
    if (!payment) {
      await client.query('COMMIT')
      transactionStarted = false
      return { found: false }
    }

    if (payment.amount !== amount || payment.currency !== currency) {
      const error = new Error('Payment amount or currency does not match the order.')
      error.code = 'PAYMENT_MISMATCH'
      throw error
    }

    if (payment.paymentStatus === 'success') {
      await client.query('COMMIT')
      transactionStarted = false
      return { found: true, status: payment.orderStatus, processed: false }
    }

    const updatedPayment = await client.query(`
      UPDATE payments
      SET status = 'success', updated_at = now()
      WHERE id = $1 AND status IN ('pending', 'failed')
      RETURNING id
    `, [payment.paymentId])
    if (updatedPayment.rowCount !== 1) {
      await client.query('COMMIT')
      transactionStarted = false
      return { found: true, status: payment.orderStatus, processed: false }
    }

    const updatedOrder = await client.query(`
      UPDATE orders
      SET status = 'paid', paid_at = COALESCE(paid_at, now())
      WHERE id = $1 AND status IN ('pending', 'failed')
      RETURNING id, status
    `, [payment.orderId])
    const order = await getOrderEmailData(client, payment.orderId)
    if (updatedOrder.rowCount === 1) {
      result = {
        found: true,
        status: 'paid',
        processed: true,
        kind: 'paid',
        order,
        paymentId: payment.paymentId
      }
    } else {
      result = {
        found: true,
        status: payment.orderStatus,
        processed: true,
        kind: 'duplicate',
        order,
        paymentId: payment.paymentId
      }
    }

    await client.query('COMMIT')
    transactionStarted = false
  } catch (error) {
    if (transactionStarted) await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }

  if (result.kind === 'paid') {
    void sendOrderPaidEmails(result.order, result.paymentId).catch((error) =>
      logEmailError('Paid-order', error)
    )
  } else if (result.kind === 'duplicate') {
    console.error(`Additional successful PayFast payment for order ${result.order.orderNumber}.`)
    void sendDuplicatePaymentOwnerEmail(result.order, result.paymentId).catch((error) =>
      logEmailError('Duplicate-payment owner notice', error)
    )
  }

  return result
}

export async function markPaymentFailed({ reference }) {
  const client = await pool.connect()
  let transactionStarted = false
  let result
  const retryToken = randomBytes(32).toString('base64url')
  const retryTokenHash = createHash('sha256').update(retryToken).digest('hex')

  try {
    await client.query('BEGIN')
    transactionStarted = true
    const { rows } = await client.query(`
      SELECT p.id AS "paymentId", p.order_id AS "orderId", p.status AS "paymentStatus",
        o.status AS "orderStatus"
      FROM payments p
      JOIN orders o ON o.id = p.order_id
      WHERE p.reference = $1
      FOR UPDATE OF p, o
    `, [reference])
    const payment = rows[0]
    if (!payment) {
      await client.query('COMMIT')
      transactionStarted = false
      return { found: false }
    }
    if (payment.paymentStatus !== 'pending') {
      await client.query('COMMIT')
      transactionStarted = false
      return { found: true, status: payment.orderStatus, processed: false }
    }

    const failed = await client.query(`
      UPDATE payments
      SET status = 'failed', updated_at = now()
      WHERE id = $1 AND status = 'pending'
      RETURNING id
    `, [payment.paymentId])

    const changedOrder = await client.query(`
      UPDATE orders o
      SET status = 'failed'
      WHERE o.id = $1
        AND o.status = 'pending'
        AND NOT EXISTS (
          SELECT 1 FROM payments p
          WHERE p.order_id = o.id AND p.status = 'pending'
        )
      RETURNING o.status
    `, [payment.orderId])

    const order = await getOrderEmailData(client, payment.orderId)
    if (changedOrder.rowCount === 1) {
      await client.query(`
        INSERT INTO payment_retry_tokens (payment_id, token_hash)
        VALUES ($1, $2)
      `, [payment.paymentId, retryTokenHash])
    }
    result = {
      found: true,
      status: changedOrder.rows[0]?.status || order.status,
      processed: failed.rowCount === 1,
      order,
      paymentId: payment.paymentId,
      retryToken: changedOrder.rowCount === 1 ? retryToken : null
    }

    await client.query('COMMIT')
    transactionStarted = false
  } catch (error) {
    if (transactionStarted) await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }

  if (result.retryToken) {
    void sendPaymentFailedEmail(result.order, result.paymentId, result.retryToken).catch((error) =>
      logEmailError('Payment-failed', error)
    )
  }

  return result
}
