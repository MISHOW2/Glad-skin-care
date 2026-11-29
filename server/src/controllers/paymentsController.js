import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { pool } from '../db.js'
import { getMissingPayfastConfiguration, initializeTransaction } from '../services/payfast.js'

function getCallbackUrl(orderNumber, reference) {
  return new URL(
    `/order-confirmation/${encodeURIComponent(orderNumber)}?reference=${encodeURIComponent(reference)}`,
    process.env.CLIENT_URL
  ).toString()
}

function createPaymentForm({ email, amount, reference, orderNumber }) {
  return initializeTransaction({
    email,
    amount,
    reference,
    itemName: `Glad Skincare order ${orderNumber}`,
    returnUrl: getCallbackUrl(orderNumber, reference),
    cancelUrl: new URL('/checkout?payment=cancelled', process.env.CLIENT_URL).toString(),
    notifyUrl: process.env.PAYFAST_NOTIFY_URL
  })
}

export async function verifyPayment(req, res) {
  const { rows } = await pool.query(`
    SELECT o.status, o.order_number AS "orderNumber"
    FROM payments p
    JOIN orders o ON o.id = p.order_id
    WHERE p.reference = $1
  `, [req.params.reference])
  if (!rows[0]) return res.status(404).json({ error: 'Payment not found' })

  return res.json({
    status: rows[0].status,
    orderNumber: rows[0].orderNumber
  })
}

export async function getOrderSummary(req, res) {
  const { rows } = await pool.query(`
    SELECT
      o.id AS "orderId",
      o.order_number AS "orderNumber",
      o.subtotal,
      o.delivery_fee AS "deliveryFee",
      o.total,
      d.name AS "deliveryName"
    FROM payments p
    JOIN orders o ON o.id = p.order_id
    JOIN delivery_options d ON d.id = o.delivery_option_id
    WHERE o.order_number = $1 AND p.reference = $2
  `, [req.params.orderNumber, req.params.reference])
  const order = rows[0]
  if (!order) return res.status(404).json({ error: 'Order not found' })

  const { rows: items } = await pool.query(`
    SELECT
      p.id AS "productId",
      p.name,
      p.size,
      p.image_url AS image,
      oi.quantity,
      oi.unit_price AS "unitPrice",
      oi.unit_price * oi.quantity AS "lineTotal"
    FROM order_items oi
    JOIN products p ON p.id = oi.product_id
    WHERE oi.order_id = $1
    ORDER BY oi.id
  `, [order.orderId])

  return res.json({
    orderNumber: order.orderNumber,
    subtotal: order.subtotal,
    deliveryName: order.deliveryName,
    deliveryFee: order.deliveryFee,
    total: order.total,
    items
  })
}

export async function startRetryPayment(req, res) {
  const missingConfiguration = getMissingPayfastConfiguration()
  if (missingConfiguration.length > 0) {
    return res.status(503).json({
      error: `PayFast sandbox checkout is not configured. Set ${missingConfiguration.join(', ')} in server/.env.`
    })
  }

  const token = req.params.token
  if (typeof token !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(token)) {
    return res.status(404).json({ error: 'Retry link is invalid or has already been used' })
  }
  const tokenHash = createHash('sha256').update(token).digest('hex')
  const client = await pool.connect()
  let transactionStarted = false

  try {
    await client.query('BEGIN')
    transactionStarted = true
    const { rows } = await client.query(`
      SELECT
        p.id AS "paymentId",
        p.order_id AS "orderId",
        t.id AS "retryTokenId",
        o.order_number AS "orderNumber",
        o.email,
        o.total
      FROM payments p
      JOIN payment_retry_tokens t ON t.payment_id = p.id
      JOIN orders o ON o.id = p.order_id
      WHERE t.token_hash = $1
        AND t.used_at IS NULL
        AND p.status = 'failed'
        AND o.status = 'failed'
      FOR UPDATE OF p, t, o
    `, [tokenHash])
    const previousPayment = rows[0]
    if (!previousPayment) {
      await client.query('ROLLBACK')
      transactionStarted = false
      return res.status(404).json({ error: 'Retry link is invalid or has already been used' })
    }

    const reference = `GZA-${randomUUID()}`
    const retryToken = randomBytes(32).toString('base64url')
    const retryTokenHash = createHash('sha256').update(retryToken).digest('hex')
    const payment = createPaymentForm({
      email: previousPayment.email,
      amount: previousPayment.total,
      reference,
      orderNumber: previousPayment.orderNumber
    })

    await client.query(`
      UPDATE payment_retry_tokens SET used_at = now()
      WHERE id = $1 AND used_at IS NULL
    `, [previousPayment.retryTokenId])
    await client.query(`
      UPDATE orders
      SET status = 'pending', payfast_reference = $2, paystack_reference = NULL
      WHERE id = $1 AND status = 'failed'
    `, [previousPayment.orderId, reference])
    const inserted = await client.query(`
      INSERT INTO payments (order_id, reference, status, amount, currency)
      VALUES ($1, $2, 'pending', $3, 'ZAR')
      RETURNING id
    `, [previousPayment.orderId, reference, previousPayment.total])
    await client.query(`
      INSERT INTO payment_retry_tokens (payment_id, token_hash)
      VALUES ($1, $2)
    `, [inserted.rows[0].id, retryTokenHash])

    await client.query('COMMIT')
    transactionStarted = false
    return res.status(200).json({
      orderNumber: previousPayment.orderNumber,
      retryToken,
      payment
    })
  } catch (error) {
    if (transactionStarted) await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}
