import express from 'express'
import cors from 'cors'
import { pool } from './db.js'
import productsRoutes from './routes/productsRoutes.js'
import deliveryRoutes from './routes/deliveryRoutes.js'
import ordersRoutes from './routes/ordersRoutes.js'
import payfastRoutes from './routes/payfastRoutes.js'
import paymentsRoutes from './routes/paymentsRoutes.js'
import adminRoutes from './routes/admin/index.js'

const app = express()
if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1)

const adminUrl = process.env.ADMIN_URL ||
  (process.env.NODE_ENV === 'production' ? '' : 'http://localhost:5174')
if (process.env.NODE_ENV === 'production' && !adminUrl) {
  throw new Error('ADMIN_URL is required in production.')
}

const allowedOrigins = new Set(
  [process.env.CLIENT_URL || 'http://localhost:5173', adminUrl]
    .filter(Boolean)
    .map((origin) => new URL(origin).origin)
)

app.use(cors({
  origin(origin, callback) {
    callback(null, Boolean(origin && allowedOrigins.has(origin)))
  },
  credentials: true
}))
app.use('/api/payments/payfast', payfastRoutes)
app.use(express.json())

app.use('/api/admin', adminRoutes)
app.use('/api/products', productsRoutes)
app.use('/api/delivery', deliveryRoutes)
app.use('/api/orders', ordersRoutes)
app.use('/api/payments', paymentsRoutes)

app.use('/api', (req, res) => res.status(404).json({ error: 'API route not found.' }))

app.use((error, req, res, next) => {
  console.error('API request failed:', error)
  if (res.headersSent) return next(error)
  res.status(500).json({ error: 'Internal server error' })
})

async function start() {
  try {
    await pool.query('SELECT 1')
  } catch (error) {
    console.error('Database connection failed:', error)
    await pool.end()
    process.exitCode = 1
    return
  }

  const port = Number(process.env.PORT || 3000)
  app.listen(port, () => console.log(`API on http://localhost:${port}`))
}

start()