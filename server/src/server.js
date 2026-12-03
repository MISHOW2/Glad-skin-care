import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import { pool } from './db.js'
import productsRoutes from './routes/productsRoutes.js'
import deliveryRoutes from './routes/deliveryRoutes.js'
import ordersRoutes from './routes/ordersRoutes.js'
import payfastRoutes from './routes/payfastRoutes.js'
import paymentsRoutes from './routes/paymentsRoutes.js'
import adminRoutes from './routes/admin/index.js'

function assertProductionConfig() {
  if (process.env.NODE_ENV !== 'production') return
  const problems = []
  for (const name of ['CLIENT_URL', 'ADMIN_URL', 'PAYFAST_NOTIFY_URL']) {
    try {
      if (new URL(process.env[name]).protocol !== 'https:') problems.push(`${name} must use https`)
    } catch {
      problems.push(`${name} must be a valid https URL`)
    }
  }
  for (const name of ['DATABASE_URL', 'PAYFAST_MERCHANT_ID', 'PAYFAST_MERCHANT_KEY', 'PAYFAST_PASSPHRASE']) {
    if (!process.env[name]) problems.push(`${name} is required`)
  }
  if (problems.length > 0) {
    throw new Error(`Invalid production configuration: ${problems.join('; ')}`)
  }
}
assertProductionConfig()

const app = express()
app.disable('x-powered-by')

// Log every request so you can see what reaches the server.
app.use((req, res, next) => {
  res.on('finish', () => console.log(`${req.method} ${req.originalUrl} -> ${res.statusCode}`))
  next()
})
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

function limiter(windowMs, limit, message) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: message }
  })
}

const apiLimiter = limiter(60 * 1000, 200, 'Too many requests. Please slow down.')
const orderLimiter = limiter(15 * 60 * 1000, 10, 'Too many checkout attempts. Please try again later.')
const retryLimiter = limiter(15 * 60 * 1000, 10, 'Too many payment retries. Please try again later.')

function noStore(req, res, next) {
  res.set('Cache-Control', 'no-store')
  next()
}

app.use(helmet())
app.use(cors({
  origin(origin, callback) {
    callback(null, Boolean(origin && allowedOrigins.has(origin)))
  },
  credentials: true
}))

// PayFast's server calls this route, so it is mounted before the IP rate limiter
// and before express.json() (the signature needs the raw body).
app.use('/api/payments/payfast', payfastRoutes)

app.use('/api', apiLimiter)
app.use(express.json({ limit: '50kb' }))
app.use(['/api/admin', '/api/orders', '/api/payments'], noStore)

app.use('/api/admin', adminRoutes)
app.use('/api/products', productsRoutes)
app.use('/api/delivery', deliveryRoutes)
app.use('/api/orders', orderLimiter, ordersRoutes)
app.use('/api/payments/retry', retryLimiter)
app.use('/api/payments', paymentsRoutes)

app.use('/api', (req, res) => res.status(404).json({ error: 'API route not found.' }))

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error)
  const status = Number.isInteger(error.status) ? error.status : 500
  if (status >= 400 && status < 500) {
    return res.status(status).json({ error: status === 413 ? 'Request too large.' : 'Invalid request.' })
  }
  console.error('API request failed:', error)
  return res.status(500).json({ error: 'Internal server error' })
})

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled promise rejection:', reason)
})

async function start() {
  try {
    const { rows } = await pool.query(
      "SELECT current_database() AS db, (SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public')::int AS tables"
    )
    const host = new URL(process.env.DATABASE_URL).host
    console.log(`✅ Database connected: ${rows[0].db} on ${host} (${rows[0].tables} tables)`)
  } catch (error) {
    console.error('Database connection failed:', error)
    await pool.end()
    process.exitCode = 1
    return
  }

  const port = Number(process.env.PORT || 3000)
  const server = app.listen(port, () => console.log(`API on http://localhost:${port}`))

  for (const signal of ['SIGTERM', 'SIGINT']) {
    process.on(signal, () => {
      console.log(`${signal} received, shutting down.`)
      const forceExit = setTimeout(() => process.exit(1), 10_000)
      forceExit.unref()
      server.close(() => {
        pool.end().finally(() => process.exit(0))
      })
    })
  }
}

start()