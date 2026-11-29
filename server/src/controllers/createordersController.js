import { createHash, randomBytes, randomInt, randomUUID } from 'node:crypto'
import { pool } from '../db.js'
import {
  getMissingPayfastConfiguration,
  initializeTransaction
} from '../services/payfast.js'

const ORDER_REFERENCE_LOCK_ID = 9173001

export async function generateOrderReference(client) {
  await client.query('SELECT pg_advisory_xact_lock($1::bigint)', [ORDER_REFERENCE_LOCK_ID])

  const { rows } = await client.query(`
    SELECT
      char_length(order_reference) - 3 AS digits,
      count(*)::text AS used
    FROM orders
    WHERE order_reference ~ '^GZA[0-9]+$'
    GROUP BY char_length(order_reference) - 3
  `)
  const usedByLength = new Map(rows.map((row) => [row.digits, BigInt(row.used)]))

  let digits = 7
  while ((usedByLength.get(digits) ?? 0n) >= 10n ** BigInt(digits)) digits += 1

  while (true) {
    const suffix = Array.from({ length: digits }, () => randomInt(0, 10)).join('')
    const reference = `GZA${suffix}`
    const existing = await client.query(
      'SELECT 1 FROM orders WHERE order_reference = $1',
      [reference]
    )
    if (existing.rowCount === 0) return reference
  }
}

export async function createOrder(req, res) {
  const { items, deliveryId, contact, address } = req.body ?? {}
  const isNonEmptyString = (value) => typeof value === 'string' && value.trim().length > 0

  if (!Array.isArray(items) || items.length === 0 || !isNonEmptyString(deliveryId) ||
      !contact || typeof contact !== 'object' || !address || typeof address !== 'object') {
    return res.status(400).json({ error: 'Missing required fields' })
  }
  if (!isNonEmptyString(contact.email) || !isNonEmptyString(contact.phone)) {
    return res.status(400).json({ error: 'Incomplete contact details' })
  }
  if (![
    address.firstName,
    address.lastName,
    address.street,
    address.suburb,
    address.city,
    address.postalCode,
    address.province
  ].every(isNonEmptyString)) {
    return res.status(400).json({ error: 'Incomplete address' })
  }

  const missingConfiguration = getMissingPayfastConfiguration()
  if (missingConfiguration.length > 0) {
    return res.status(503).json({
      error: `PayFast sandbox checkout is not configured. Set ${missingConfiguration.join(', ')} in server/.env.`
    })
  }

  for (const item of items) {
    if (!item || typeof item !== 'object' || typeof item.id !== 'string' || !item.id) {
      return res.status(400).json({ error: 'Invalid order item' })
    }
    if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 20) {
      return res.status(400).json({ error: `Invalid quantity for ${item.id}` })
    }
  }

  const deliveryResult = await pool.query(
    'SELECT id, name, price FROM delivery_options WHERE id = $1 AND active = true',
    [deliveryId]
  )
  const delivery = deliveryResult.rows[0]
  if (!delivery) return res.status(400).json({ error: 'Invalid delivery option' })

  const storeLocation = typeof address.storeLocation === 'string'
    ? address.storeLocation.trim()
    : ''
  if (delivery.name.trim().toLowerCase() === 'pep' && !storeLocation) {
    return res.status(400).json({ error: 'A PEP collection store is required for this delivery option' })
  }

  const productIds = [...new Set(items.map((item) => item.id))]
  const productsResult = await pool.query(
    `SELECT id, name, size, price, short_description AS "shortDescription", image_url AS image
     FROM products WHERE id = ANY($1::text[]) AND active = true`,
    [productIds]
  )
  const productsById = new Map(productsResult.rows.map((product) => [product.id, product]))
  const orderItems = []
  let subtotal = 0

  for (const item of items) {
    const product = productsById.get(item.id)
    if (!product) return res.status(400).json({ error: `Unknown product: ${item.id}` })

    subtotal += product.price * item.quantity
    orderItems.push({
      productId: product.id,
      quantity: item.quantity,
      price: product.price,
      name: product.name,
      size: product.size,
      shortDescription: product.shortDescription,
      image: product.image
    })
  }

  const total = subtotal + delivery.price
  if (!Number.isSafeInteger(total) || total <= 0) {
    return res.status(400).json({ error: 'Order total must be a positive integer in cents' })
  }

  const client = await pool.connect()
  let transactionStarted = false

  try {
    await client.query('BEGIN')
    transactionStarted = true
    const orderNumber = await generateOrderReference(client)
    const reference = `GZA-${randomUUID()}`
    const retryToken = randomBytes(32).toString('base64url')
    const retryTokenHash = createHash('sha256').update(retryToken).digest('hex')

    const orderResult = await client.query(`
      INSERT INTO orders (
        order_reference, order_number, payfast_reference, paystack_reference,
        email, phone, first_name, last_name, street, suburb, city, postal_code,
        province, store_location, delivery_option_id, delivery_name, delivery_fee, subtotal, total
      )
      VALUES ($1, $1, $2, NULL, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
      RETURNING id
    `, [
      orderNumber,
      reference,
      contact.email.trim(),
      contact.phone.trim(),
      address.firstName.trim(),
      address.lastName.trim(),
      address.street.trim(),
      address.suburb.trim(),
      address.city.trim(),
      address.postalCode.trim(),
      address.province.trim(),
      storeLocation || null,
      delivery.id,
      delivery.name,
      delivery.price,
      subtotal,
      total
    ])
    const orderId = orderResult.rows[0].id

    for (const item of orderItems) {
      await client.query(`
        INSERT INTO order_items (
          order_id, product_id, quantity, unit_price,
          product_name, product_size, product_short_description, product_image
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      `, [
        orderId,
        item.productId,
        item.quantity,
        item.price,
        item.name,
        item.size,
        item.shortDescription,
        item.image
      ])
    }

    const payment = await initializeTransaction({
      email: contact.email.trim(),
      amount: total,
      reference,
      itemName: `Glad Skincare order ${orderNumber}`,
      returnUrl: new URL(
        `/order-confirmation/${encodeURIComponent(orderNumber)}?reference=${encodeURIComponent(reference)}`,
        process.env.CLIENT_URL
      ).toString(),
      cancelUrl: new URL('/checkout?payment=cancelled', process.env.CLIENT_URL).toString(),
      notifyUrl: process.env.PAYFAST_NOTIFY_URL
    })

    await client.query(`
      INSERT INTO payments (order_id, reference, status, amount, currency)
      VALUES ($1, $2, 'pending', $3, 'ZAR')
    `, [orderId, reference, total])
    await client.query(`
      INSERT INTO payment_retry_tokens (payment_id, token_hash)
      SELECT id, $2 FROM payments WHERE reference = $1
    `, [reference, retryTokenHash])

    await client.query('COMMIT')
    transactionStarted = false

    return res.status(201).json({
      message: 'Order created successfully',
      orderId: orderNumber,
      orderNumber,
      total,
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
