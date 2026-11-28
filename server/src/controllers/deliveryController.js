import { pool } from '../db.js'

export async function getDeliveryOptions(req, res) {
  const { rows } = await pool.query(`
    SELECT id, name, estimate, price
    FROM delivery_options
    WHERE active = true
    ORDER BY id
  `)
  res.json(rows)
}