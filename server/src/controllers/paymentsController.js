import { createHash, randomUUID } from 'node:crypto'
import { pool } from '../db.js'
import {
  getMissingPaystackConfiguration,
  initializeTransaction,
  verifyTransaction,
  verifyWebhookSignature
} from '../services/paystack.js'
import {
  markPaymentFailed,
  markPaymentSuccessful
} from '../services/orderPayments.js'

function getCallbackUrl(orderNumber, reference) {
  return new URL(
    `/order-confirmation/${encodeURIComponent(orderNumber)}?reference=${encodeURIComponent(reference)}`,
    process.env.CLIENT_URL
  ).toString()
}

export async function verifyPayment(req, res) {
  const { reference } = req.params
  const { rows } = await pool.query(`
    SELECT p.amount, p.currency, o.status, o.order_number AS "orderNumber"
    FROM payments p
    JOIN orders o ON o.id = p.order_id
    WHERE p.reference = $1
  `, [reference])
  const payment = rows[0]
  if (!payment) return res.status(404).json({ error: 'Payment not found' })

  const verification = await verifyTransaction(reference)
  if (verification.amount !== payment.amount ||
      verification.currency !== payment.currency ||
      verification.currency !== 'ZAR') {
    console.error(`Paystack verification rejected for reference ${reference}: amount or currency mismatch.`)
    return res.status(400).json({ error: 'Payment details do not match the order' })
  }

  let orderStatus = payment.status
  if (verification.status === 'success') {
    const result = await markPaymentSuccessful(verification)
    if (!result.found) return res.status(404).json({ error: 'Payment not found' })
    orderStatus = result.status
  } else if (verification.status === 'failed') {
    const result = await markPaymentFailed(verification)
    if (!result.found) return res.status(404).json({ error: 'Payment not found' })
    orderStatus = result.status
  } else {
    const { rows: current } = await pool.query(
      'SELECT status FROM orders WHERE order_number = $1',
      [payment.orderNumber]
    )
    orderStatus = current[0]?.status || payment.status
  }

  return res.json({ status: orderStatus, orderNumber: payment.orderNumber })
}

export async function receivePaystackWebhook(req, res) {
  if (!Buffer.isBuffer(req.body)) {
    return res.status(400).send('Expected the raw JSON request body.')
  }

  const signature = req.get('Paystack-Signature')
  if (!signature) {
    if (req.get('X-Paystack-Signature')) {
      console.error('Paystack sent the deprecated X-Paystack-Signature header; rejecting without fallback.')
    }
    return res.status(401).send('Missing Paystack-Signature header.')
  }
  if (!process.env.PAYSTACK_WEBHOOK_SECRET) {
    console.error('Paystack webhook secret is not configured.')
    return res.status(503).send('Webhook is not configured.')
  }
  if (!verifyWebhookSignature(req.body, signature)) {
    return res.status(401).send('Invalid Paystack signature.')
  }

  let event
  try {
    event = JSON.parse(req.body.toString('utf8'))
  } catch {
    return res.status(400).send('Invalid webhook JSON.')
  }

  const data = event?.data
  if (!data || typeof data.reference !== 'string') {
    return res.status(400).send('Invalid payment event.')
  }

  if (event.event === 'charge.success' && data.status === 'success') {
    if (!Number.isSafeInteger(data.amount) || data.currency !== 'ZAR') {
      console.error(`Paystack webhook rejected for reference ${data.reference}: invalid amount or currency.`)
      return res.status(400).send('Invalid payment amount or currency.')
    }
    let result
    try {
      result = await markPaymentSuccessful({
        reference: data.reference,
        amount: data.amount,
        currency: data.currency
      })
    } catch (error) {
      if (error.code === 'PAYMENT_MISMATCH') {
        console.error(`Paystack webhook rejected for reference ${data.reference}: ${error.message}`)
        return res.status(400).send('Payment details do not match the order.')
      }
      throw error
    }
    if (!result.found) return res.status(404).send('Payment not found.')
    return res.status(200).send('OK')
  }

  if ((event.event === 'charge.failed' || event.event === 'transaction.failed') &&
      data.status === 'failed') {
    const result = await markPaymentFailed({ reference: data.reference })
    if (!result.found) return res.status(404).send('Payment not found.')
  }

  return res.status(200).send('OK')
}

export async function startRetryPayment(req, res) {
  const missingConfiguration = getMissingPaystackConfiguration()
  if (missingConfiguration.length > 0) {
    return res.status(503).json({
      error: `Paystack test checkout is not configured. Set ${missingConfiguration.join(', ')} in server/.env.`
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
        o.total,
        o.status
      FROM payments p
      JOIN payment_retry_tokens t ON t.payment_id = p.id
      JOIN orders o ON o.id = p.order_id
      WHERE t.token_hash = $1
        AND t.used_at IS NULL
        AND p.status = 'failed'
        AND o.status = 'failed'
      FOR UPDATE OF p, o
    `, [tokenHash])
    const previousPayment = rows[0]
    if (!previousPayment) {
      await client.query('ROLLBACK')
      transactionStarted = false
      return res.status(404).json({ error: 'Retry link is invalid or has already been used' })
    }

    const reference = `GZA-${randomUUID()}`
    const payment = await initializeTransaction({
      email: previousPayment.email,
      amount: previousPayment.total,
      reference,
      callbackUrl: getCallbackUrl(previousPayment.orderNumber, reference)
    })

    await client.query(`
      UPDATE payment_retry_tokens
      SET used_at = now()
      WHERE id = $1 AND used_at IS NULL
    `, [previousPayment.retryTokenId])
    await client.query(`
      UPDATE orders
      SET status = 'pending', paystack_reference = $2
      WHERE id = $1 AND status = 'failed'
    `, [previousPayment.orderId, reference])
    await client.query(`
      INSERT INTO payments (order_id, reference, status, amount, currency, authorization_url)
      VALUES ($1, $2, 'pending', $3, 'ZAR', $4)
    `, [previousPayment.orderId, reference, previousPayment.total, payment.authorizationUrl])

    await client.query('COMMIT')
    transactionStarted = false
    return res.status(200).json({
      orderNumber: previousPayment.orderNumber,
      reference: payment.reference,
      authorizationUrl: payment.authorizationUrl
    })
  } catch (error) {
    if (transactionStarted) await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}
