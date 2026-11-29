import { pool } from '../../db.js'
import { getAdminOrders } from '../../services/adminOrders.js'

function toSafeCents(value) {
  const cents = Number(value)
  if (!Number.isSafeInteger(cents)) {
    throw new Error('Dashboard revenue is outside the safe integer range.')
  }
  return cents
}

export async function getDashboard(req, res) {
  const { rows } = await pool.query(`
    WITH local_bounds AS (
      SELECT
        date_trunc('day', now() AT TIME ZONE 'Africa/Johannesburg')
          AT TIME ZONE 'Africa/Johannesburg' AS day_start,
        date_trunc('month', now() AT TIME ZONE 'Africa/Johannesburg')
          AT TIME ZONE 'Africa/Johannesburg' AS month_start
    )
    SELECT
      (SELECT count(*)::int FROM orders WHERE status IN ('paid', 'packing')) AS "ordersToPack",
      COALESCE(sum(o.total) FILTER (
        WHERE o.paid_at >= b.day_start
          AND o.paid_at < b.day_start + interval '1 day'
      ), 0)::text AS "todaySales",
      count(*) FILTER (
        WHERE o.paid_at >= b.month_start
          AND o.paid_at < b.month_start + interval '1 month'
      )::int AS "ordersThisMonth",
      COALESCE(sum(o.total) FILTER (
        WHERE o.paid_at >= b.month_start
          AND o.paid_at < b.month_start + interval '1 month'
      ), 0)::text AS "revenueThisMonth"
    FROM orders o
    CROSS JOIN local_bounds b
    WHERE o.paid_at IS NOT NULL AND o.status <> 'cancelled'
  `)
  const stats = rows[0]
  const recentOrders = await getAdminOrders(pool, { limit: 5 })
  return res.json({
    stats: {
      todaySales: toSafeCents(stats.todaySales),
      ordersToPack: stats.ordersToPack,
      ordersThisMonth: stats.ordersThisMonth,
      revenueThisMonth: toSafeCents(stats.revenueThisMonth)
    },
    recentOrders
  })
}
