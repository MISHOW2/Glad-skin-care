import { pool } from '../../db.js'
import { auditFromRequest } from '../../services/auditLog.js'

const PRODUCT_SELECT = `
  SELECT
    id,
    name,
    size,
    price,
    image_url AS image,
    short_description AS "shortDescription",
    description,
    ingredients,
    active AS visible
  FROM products
`

function mapProduct(row) {
  return {
    ...row,
    ingredients: row.ingredients || [],
    image: row.image || ''
  }
}

function isHttpsUrl(value) {
  try {
    return new URL(value).protocol === 'https:'
  } catch {
    return false
  }
}

function validateProduct(product, id) {
  if (!product || typeof product !== 'object' || Array.isArray(product)) return 'Product details are required.'
  if (product.id !== undefined && product.id !== id) return 'Product ID cannot be changed.'
  if (typeof product.name !== 'string' || !product.name.trim() || product.name.trim().length > 160) {
    return 'Product name is required and must be 160 characters or fewer.'
  }
  if (typeof product.size !== 'string' || !product.size.trim() || product.size.trim().length > 80) {
    return 'Product size is required and must be 80 characters or fewer.'
  }
  if (!Number.isSafeInteger(product.price) || product.price < 1) {
    return 'Price must be a positive integer number of cents.'
  }
  if (typeof product.shortDescription !== 'string' || !product.shortDescription.trim() ||
      product.shortDescription.length > 240) {
    return 'A short description of 1 to 240 characters is required.'
  }
  if (typeof product.description !== 'string' || !product.description.trim() ||
      product.description.length > 5000) {
    return 'A description of 1 to 5000 characters is required.'
  }
  if (!Array.isArray(product.ingredients) || product.ingredients.length > 40 ||
      product.ingredients.some((ingredient) =>
        typeof ingredient !== 'string' || !ingredient.trim() || ingredient.trim().length > 120
      )) {
    return 'Ingredients must be a list of up to 40 values, each 120 characters or fewer.'
  }
  if (typeof product.image !== 'string' || product.image.length > 2048 ||
      (product.image.trim() && !isHttpsUrl(product.image.trim()))) {
    return 'Product image must be an HTTPS URL.'
  }
  if (typeof product.visible !== 'boolean') return 'Product visibility must be true or false.'
  return null
}

export async function listProducts(req, res) {
  const { rows } = await pool.query(`${PRODUCT_SELECT} ORDER BY name, id`)
  return res.json(rows.map(mapProduct))
}

export async function getProduct(req, res) {
  const { rows } = await pool.query(`${PRODUCT_SELECT} WHERE id = $1`, [req.params.id])
  if (!rows[0]) return res.status(404).json({ error: 'Product not found.' })
  return res.json(mapProduct(rows[0]))
}

export async function updateProduct(req, res) {
  const validationError = validateProduct(req.body, req.params.id)
  if (validationError) return res.status(400).json({ error: validationError })

  try {
    const { rows } = await pool.query(`
      UPDATE products
      SET name = $1,
          size = $2,
          price = $3,
          short_description = $4,
          description = $5,
          ingredients = $6::text[],
          image_url = $7,
          active = $8
      WHERE id = $9
      RETURNING id, name, size, price, image_url AS image,
        short_description AS "shortDescription", description, ingredients,
        active AS visible
    `, [
      req.body.name.trim(),
      req.body.size.trim(),
      req.body.price,
      req.body.shortDescription.trim(),
      req.body.description.trim(),
      req.body.ingredients.map((ingredient) => ingredient.trim()),
      req.body.image.trim() || null,
      req.body.visible,
      req.params.id
    ])
    if (!rows[0]) return res.status(404).json({ error: 'Product not found.' })
    await auditFromRequest(req, 'product_updated', 'product', req.params.id, {
      name: rows[0].name,
      price: rows[0].price,
      visible: rows[0].visible
    })
    return res.json(mapProduct(rows[0]))
  } catch (error) {
    if (error.code === '23505') return res.status(409).json({ error: 'A product with those details already exists.' })
    throw error
  }
}

export async function setProductVisibility(req, res) {
  const body = req.body
  if (!body || typeof body !== 'object' || Array.isArray(body) ||
      Object.keys(body).length !== 1 || typeof body.visible !== 'boolean') {
    return res.status(400).json({ error: 'Set visible to true or false.' })
  }

  const { rows } = await pool.query(`
    UPDATE products SET active = $1
    WHERE id = $2
    RETURNING id, name, size, price, image_url AS image,
      short_description AS "shortDescription", description, ingredients,
      active AS visible
  `, [body.visible, req.params.id])
  if (!rows[0]) return res.status(404).json({ error: 'Product not found.' })
  await auditFromRequest(req, 'product_visibility_changed', 'product', req.params.id, {
    visible: rows[0].visible
  })
  return res.json(mapProduct(rows[0]))
}
