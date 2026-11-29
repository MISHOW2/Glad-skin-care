import { pool } from '../db.js'
import { sendOrderPaidEmails } from '../services/emails.js'
import { verifyTransaction } from '../services/payfast.js'

export async function receivePayfastNotification(req, res) {
  if (!Buffer.isBuffer(req.body)) {
    return res.status(400).send('Expected a URL-encoded notification.')
  }

  const fields = new URLSearchParams(req.body.toString('utf8'))
  const references = fields.getAll('m_payment_id')
  if (references.length !== 1 || !references[0]) {
    return res.status(400).send('Invalid order reference.')
  }

  const reference = references[0]
  const orderResult = await pool.query(
    `SELECT id, order_reference, payfast_reference, email, phone, first_name, last_name, total, status
     FROM orders WHERE payfast_reference = $1`,
    [reference]
  )
  const order = orderResult.rows[0]
  if (!order) return res.status(404).send('Order not found.')

  if (!Number.isSafeInteger(order.total)) {
    console.error('PayFast notification rejected because the order total is not an integer in cents.')
    return res.status(500).send('Invalid order total.')
  }

  let payment
  try {
    payment = await verifyTransaction(req.body, {
      reference: order.payfast_reference,
      amount: order.total,
      currency: 'ZAR'
    })
  } catch (error) {
    console.error('PayFast notification verification failed:', error)
    return res.status(400).send('Invalid payment notification.')
  }

  if (payment.status !== 'COMPLETE') {
    if (payment.status === 'FAILED' || payment.status === 'CANCELLED') {
      await pool.query(`
        UPDATE orders
        SET status = 'failed'
        WHERE payfast_reference = $1 AND status = 'pending'
      `, [reference])
    }
    return res.status(200).send('OK')
  }

  const client = await pool.connect()
  let transactionStarted = false
  let paidOrder

  try {
    await client.query('BEGIN')
    transactionStarted = true
    const updated = await client.query(`
      UPDATE orders
      SET status = 'paid', paid_at = now()
      WHERE payfast_reference = $1 AND status IN ('pending', 'failed')
      RETURNING id, order_reference, email, phone, first_name, last_name, street, city,
        postal_code, province, delivery_option_id, delivery_fee, subtotal, total
    `, [reference])

    if (updated.rowCount === 1) {
      const { rows: items } = await client.query(`
        SELECT p.name, p.size, p.image_url AS image, oi.quantity, oi.unit_price AS price
        FROM order_items oi
        JOIN products p ON p.id = oi.product_id
        WHERE oi.order_id = $1
        ORDER BY oi.id
      `, [updated.rows[0].id])
      const { rows: deliveryOptions } = await client.query(`
        SELECT name, estimate
        FROM delivery_options
        WHERE id = $1
      `, [updated.rows[0].delivery_option_id])
      const delivery = deliveryOptions[0]
      paidOrder = {
        orderReference: updated.rows[0].order_reference,
        email: updated.rows[0].email,
        phone: updated.rows[0].phone,
        firstName: updated.rows[0].first_name,
        lastName: updated.rows[0].last_name,
        street: updated.rows[0].street,
        city: updated.rows[0].city,
        postalCode: updated.rows[0].postal_code,
        province: updated.rows[0].province,
        deliveryName: delivery?.name,
        deliveryEstimate: delivery?.estimate,
        deliveryFee: updated.rows[0].delivery_fee,
        subtotal: updated.rows[0].subtotal,
        total: updated.rows[0].total,
        items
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

  res.status(200).send('OK')
  if (paidOrder) {
    sendOrderPaidEmails(paidOrder).catch((error) => {
      console.error('Order payment email delivery failed:', error)
    })
  }
}
