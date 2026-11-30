import { pool } from '../db.js'

const ORDER_SELECT = `
  SELECT
    o.order_number AS id,
    o.order_number AS "orderNumber",
    o.order_reference AS "orderReference",
    o.status AS "databaseStatus",
    o.created_at AS "createdAt",
    o.email,
    o.phone,
    o.first_name AS "firstName",
    o.last_name AS "lastName",
    o.street,
    o.suburb,
    o.city,
    o.province,
    o.postal_code AS "postalCode",
    o.store_location AS "storeLocation",
    o.delivery_name AS "deliveryName",
    o.delivery_fee AS "deliveryPrice",
    o.subtotal,
    o.total,
    o.paid_at AS "paidAt",
    o.packing_at AS "packingAt",
    o.shipped_at AS "shippedAt",
    o.delivered_at AS "deliveredAt",
    o.cancelled_at AS "cancelledAt",
    o.courier,
    o.tracking_number AS "trackingNumber",
    o.tracking_url AS "trackingUrl",
    latest_payment.reference AS "paymentReference",
    COALESCE(
      json_agg(json_build_object(
        'productId', oi.product_id,
        'name', oi.product_name,
        'size', oi.product_size,
        'shortDescription', oi.product_short_description,
        'image', oi.product_image,
        'price', oi.unit_price,
        'quantity', oi.quantity
      ) ORDER BY oi.id) FILTER (WHERE oi.id IS NOT NULL),
      '[]'::json
    ) AS items
  FROM orders o
  LEFT JOIN LATERAL (
    SELECT p.reference
    FROM payments p
    WHERE p.order_id = o.id
    ORDER BY p.created_at DESC, p.id DESC
    LIMIT 1
  ) latest_payment ON true
  LEFT JOIN order_items oi ON oi.order_id = o.id
`

export function mapAdminOrder(row) {
  const paymentStatus = row.databaseStatus === 'failed'
    ? 'failed'
    : row.databaseStatus === 'cancelled'
      ? row.paidAt ? 'paid' : 'pending'
      : ['paid', 'packing', 'shipped', 'delivered'].includes(row.databaseStatus) || row.paidAt
        ? 'paid'
        : 'pending'
  const status = row.databaseStatus === 'paid'
    ? 'new'
    : ['pending', 'failed'].includes(row.databaseStatus)
      ? 'none'
      : row.databaseStatus
  const history = [
    ['new', row.paidAt],
    ['packing', row.packingAt],
    ['shipped', row.shippedAt],
    ['delivered', row.deliveredAt],
    ['cancelled', row.cancelledAt]
  ]
    .filter(([, at]) => at)
    .map(([step, at]) => ({ status: step, at }))
    .sort((left, right) => new Date(left.at) - new Date(right.at))

  return {
    id: row.id,
    orderNumber: row.orderNumber,
    createdAt: row.createdAt,
    customer: {
      name: `${row.firstName} ${row.lastName}`,
      email: row.email,
      phone: row.phone
    },
    address: {
      street: row.street,
      suburb: row.suburb,
      city: row.city,
      province: row.province,
      postalCode: row.postalCode,
      storeLocation: row.storeLocation
    },
    items: row.items,
    deliveryName: row.deliveryName,
    deliveryPrice: row.deliveryPrice,
    subtotal: row.subtotal,
    total: row.total,
    payment: {
      status: paymentStatus,
      method: process.env.PAYFAST_MODE === 'live' ? 'PayFast' : 'PayFast (Sandbox)',
      reference: row.paymentReference || row.orderReference,
      paidAt: row.paidAt
    },
    status,
    courier: row.courier,
    trackingNumber: row.trackingNumber,
    trackingUrl: row.trackingUrl,
    history
  }
}

export async function getAdminOrders(db = pool, { orderNumber, limit, offset } = {}) {
  const parameters = []
  let where = ''
  if (orderNumber !== undefined) {
    parameters.push(orderNumber)
    where = 'WHERE o.order_number = $1'
  }
  let limitClause = ''
  if (limit !== undefined) {
    parameters.push(limit)
    limitClause = `LIMIT $${parameters.length}`
  }
  if (offset !== undefined) {
    parameters.push(offset)
    limitClause += ` OFFSET $${parameters.length}`
  }

  const { rows } = await db.query(`
    ${ORDER_SELECT}
    ${where}
    GROUP BY o.id, latest_payment.reference
    ORDER BY o.created_at DESC
    ${limitClause}
  `, parameters)
  return rows.map(mapAdminOrder)
}

export async function getAdminOrderByNumber(db = pool, orderNumber) {
  const orders = await getAdminOrders(db, { orderNumber })
  return orders[0] || null
}
