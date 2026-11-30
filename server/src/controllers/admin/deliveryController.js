import { pool } from '../../db.js'
import { auditFromRequest } from '../../services/auditLog.js'

const DELIVERY_ID_PATTERN = /^[a-z0-9][a-z0-9_-]{0,79}$/i

function validateOptions(options) {
  if (!Array.isArray(options) || !options.length) return 'Delivery options must be a non-empty list.'
  const ids = new Set()
  for (const option of options) {
    if (!option || typeof option !== 'object' || Array.isArray(option) ||
        Object.keys(option).some((key) => !['id', 'name', 'estimate', 'price', 'active'].includes(key))) {
      return 'Each delivery option must contain only id, name, estimate, price and active.'
    }
    if (typeof option.id !== 'string' || !DELIVERY_ID_PATTERN.test(option.id) || ids.has(option.id)) {
      return 'Delivery option IDs must be unique and valid.'
    }
    ids.add(option.id)
    if (typeof option.name !== 'string' || !option.name.trim() || option.name.trim().length > 120) {
      return 'Delivery option name is required and must be 120 characters or fewer.'
    }
    if (typeof option.estimate !== 'string' || !option.estimate.trim() || option.estimate.trim().length > 120) {
      return 'Delivery estimate is required and must be 120 characters or fewer.'
    }
    if (!Number.isSafeInteger(option.price) || option.price < 0) {
      return 'Delivery price must be a non-negative integer number of cents.'
    }
    if (typeof option.active !== 'boolean') return 'Delivery active must be true or false.'
  }
  return null
}

export async function listDeliveryOptions(req, res) {
  const { rows } = await pool.query(`
    SELECT id, name, estimate, price, active
    FROM delivery_options
    ORDER BY id
  `)
  return res.json(rows)
}

export async function updateDeliveryOptions(req, res) {
  const validationError = validateOptions(req.body)
  if (validationError) return res.status(400).json({ error: validationError })

  const client = await pool.connect()
  let transactionStarted = false
  try {
    await client.query('BEGIN')
    transactionStarted = true
    const current = await client.query('SELECT id FROM delivery_options ORDER BY id FOR UPDATE')
    const currentIds = current.rows.map((row) => row.id)
    const requestedIds = new Set(req.body.map((option) => option.id))
    if (currentIds.length !== requestedIds.size ||
        currentIds.some((id) => !requestedIds.has(id))) {
      await client.query('ROLLBACK')
      transactionStarted = false
      return res.status(400).json({ error: 'Only existing delivery options can be edited.' })
    }

    for (const option of req.body) {
      await client.query(`
        UPDATE delivery_options
        SET name = $1, estimate = $2, price = $3, active = $4
        WHERE id = $5
      `, [
        option.name.trim(),
        option.estimate.trim(),
        option.price,
        option.active,
        option.id
      ])
    }
    const { rows } = await client.query(`
      SELECT id, name, estimate, price, active
      FROM delivery_options
      ORDER BY id
    `)
    await client.query('COMMIT')
    transactionStarted = false
    await auditFromRequest(req, 'delivery_options_updated', 'delivery_options', null, {
      options: req.body.map((option) => ({ id: option.id, price: option.price, active: option.active }))
    })
    return res.json(rows)
  } catch (error) {
    if (transactionStarted) await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}
