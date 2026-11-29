import { randomInt } from 'node:crypto'
import { pool } from '../db.js'
import { getMissingPayfastConfiguration, initializeTransaction } from '../services/payfast.js'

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
  const usedByLength = new Map(
    rows.map((row) => [row.digits, BigInt(row.used)])
  )

  let digits = 7
  while ((usedByLength.get(digits) ?? 0n) >= 10n ** BigInt(digits)) {
    digits += 1
  }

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

export async function getOrders(req, res) {
  const { rows } = await pool.query(`
    SELECT
      o.id,
      o.order_reference AS "orderReference",
      o.delivery_option_id AS "deliveryId",
      o.delivery_fee AS "deliveryPrice",
      o.subtotal,
      o.total,
      o.status,
      o.created_at AS "createdAt",
      COALESCE(
        json_agg(json_build_object(
          'productId', oi.product_id,
          'quantity', oi.quantity,
          'price', oi.unit_price
        )) FILTER (WHERE oi.id IS NOT NULL),
        '[]'::json
      ) AS items
    FROM orders o
    LEFT JOIN order_items oi ON oi.order_id = o.id
    GROUP BY o.id
    ORDER BY o.created_at DESC
  `)

  res.json(rows.map((order) => ({ ...order, id: String(order.id) })))
}

export async function getOrderStatus(req, res) {
  const { rows } = await pool.query(`
    SELECT order_reference AS "orderReference", status, total
    FROM orders
    WHERE payfast_reference = $1
  `, [req.params.reference])

  if (rows.length === 0) return res.status(404).json({ error: 'Order not found' })
  res.json(rows[0])
}

export async function createOrder(req, res) {
  const { items, deliveryId, contact, address } = req.body ?? {}

  if (!Array.isArray(items) || items.length === 0 || !deliveryId || !contact || !address) {
    return res.status(400).json({ error: 'Missing required fields' })
  }
  if (!contact.email || !contact.phone) {
    return res.status(400).json({ error: 'Incomplete contact details' })
  }
  if (!address.firstName || !address.lastName || !address.street || !address.city ||
      !address.postalCode || !address.province) {
    return res.status(400).json({ error: 'Incomplete address' })
  }
  const missingPayfastConfig = getMissingPayfastConfiguration()
  if (missingPayfastConfig.length > 0) {
    return res.status(503).json({
      error: `PayFast checkout is not configured. Set ${missingPayfastConfig.join(', ')} in server/.env.`
    })
  }

  for (const item of items) {
    if (!item || typeof item !== 'object') {
      return res.status(400).json({ error: 'Invalid order item' })
    }
    if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 20) {
      return res.status(400).json({ error: `Invalid quantity for ${item.id}` })
    }
  }

  const deliveryResult = await pool.query(
    'SELECT id, price FROM delivery_options WHERE id = $1 AND active = true',
    [deliveryId]
  )
  const delivery = deliveryResult.rows[0]
  if (!delivery) return res.status(400).json({ error: 'Invalid delivery option' })

  const productIds = [...new Set(items.map((item) => item.id))]
  const productsResult = await pool.query(
    'SELECT id, price FROM products WHERE id = ANY($1::text[]) AND active = true',
    [productIds]
  )
  const productsById = new Map(productsResult.rows.map((product) => [product.id, product]))
  const orderItems = []
  let subtotal = 0

  for (const item of items) {
    const product = productsById.get(item.id)
    if (!product) {
      return res.status(400).json({ error: `Unknown product: ${item.id}` })
    }

    subtotal += product.price * item.quantity
    orderItems.push({
      productId: product.id,
      quantity: item.quantity,
      price: product.price
    })
  }

  const total = subtotal + delivery.price
  const client = await pool.connect()
  let transactionStarted = false

  try {
    await client.query('BEGIN')
    transactionStarted = true
    const orderReference = await generateOrderReference(client)

    const orderResult = await client.query(`
      INSERT INTO orders (
        order_reference, payfast_reference, email, phone, first_name, last_name, street,
        city, postal_code, province, delivery_option_id, delivery_fee, subtotal, total
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
      RETURNING id
    `, [
      orderReference,
      orderReference,
      contact.email,
      contact.phone,
      address.firstName,
      address.lastName,
      address.street,
      address.city,
      address.postalCode,
      address.province,
      delivery.id,
      delivery.price,
      subtotal,
      total
    ])
    const orderDatabaseId = orderResult.rows[0].id

    for (const item of orderItems) {
      await client.query(`
        INSERT INTO order_items (order_id, product_id, quantity, unit_price)
        VALUES ($1, $2, $3, $4)
      `, [orderDatabaseId, item.productId, item.quantity, item.price])
    }

    const payment = initializeTransaction({
      email: contact.email,
      amount: total,
      reference: orderReference,
      firstName: address.firstName,
      lastName: address.lastName,
      itemName: `Glad Skincare order ${orderReference}`,
      returnUrl: new URL(
        `/order-confirmation/${encodeURIComponent(orderReference)}`,
        process.env.PAYFAST_RETURN_URL || process.env.CLIENT_URL || 'http://localhost:5173'
      ).toString(),
      cancelUrl: process.env.PAYFAST_CANCEL_URL ||
        new URL('/checkout?payment=cancelled', process.env.CLIENT_URL || 'http://localhost:5173').toString(),
      notifyUrl: process.env.PAYFAST_NOTIFY_URL
    })

    await client.query('COMMIT')
    transactionStarted = false

    res.status(201).json({
      message: 'Order created successfully',
      orderId: orderReference,
      total,
      payment
    })
  } catch (error) {
    if (transactionStarted) await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}
