import { pool } from '../db.js'

export async function getProducts(req, res) {
  const { rows } = await pool.query(`
    SELECT id, name, size, price, image_url AS image,
      short_description AS "shortDescription", description, ingredients
    FROM products
    WHERE active = true
    ORDER BY name
  `)
  res.json(rows)
}

export async function getProductById(req, res) {
  const { rows } = await pool.query(`
    SELECT id, name, size, price, image_url AS image,
      short_description AS "shortDescription", description, ingredients
    FROM products
    WHERE id = $1 AND active = true
  `, [req.params.id])

  if (rows.length === 0) return res.status(404).json({ error: 'Product not found' })
  res.json(rows[0])
}