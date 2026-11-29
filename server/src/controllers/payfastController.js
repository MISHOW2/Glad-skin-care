import { pool } from '../db.js'
import { markPaymentFailed, markPaymentSuccessful } from '../services/orderPayments.js'
import { verifyTransaction } from '../services/payfast.js'

export async function receivePayfastNotification(req, res) {
  if (!Buffer.isBuffer(req.body)) {
    return res.status(400).send('Expected a URL-encoded notification.')
  }

  const fields = new URLSearchParams(req.body.toString('utf8'))
  const references = fields.getAll('m_payment_id')
  if (references.length !== 1 || !references[0]) {
    return res.status(400).send('Invalid payment reference.')
  }

  const reference = references[0]
  const { rows } = await pool.query(`
    SELECT p.amount, p.currency
    FROM payments p
    WHERE p.reference = $1
  `, [reference])
  const paymentRecord = rows[0]
  if (!paymentRecord) return res.status(404).send('Payment not found.')
  if (!Number.isSafeInteger(paymentRecord.amount)) {
    console.error('PayFast notification rejected because the payment amount is not integer cents.')
    return res.status(500).send('Invalid payment amount.')
  }

  let payment
  try {
    payment = await verifyTransaction(req.body, {
      reference,
      amount: paymentRecord.amount,
      currency: paymentRecord.currency
    })
  } catch (error) {
    console.error('PayFast notification verification failed:', error)
    return res.status(400).send('Invalid payment notification.')
  }

  if (payment.status === 'COMPLETE') {
    const result = await markPaymentSuccessful(payment)
    if (!result.found) return res.status(404).send('Payment not found.')
  } else if (payment.status === 'FAILED') {
    const result = await markPaymentFailed(payment)
    if (!result.found) return res.status(404).send('Payment not found.')
  }

  return res.status(200).send('OK')
}
