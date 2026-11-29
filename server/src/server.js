import express from 'express'
import cors from 'cors'
import { pool } from './db.js'
import productsRoutes from './routes/productsRoutes.js'
import deliveryRoutes from './routes/deliveryRoutes.js'
import ordersRoutes from './routes/ordersRoutes.js'
import payfastRoutes from './routes/payfastRoutes.js'
import paymentsRoutes from './routes/paymentsRoutes.js'

const app = express()
app.use(cors())
app.use('/api/payments/payfast', payfastRoutes)
app.use(express.json())

app.use('/api/products', productsRoutes)
app.use('/api/delivery', deliveryRoutes)
app.use('/api/orders', ordersRoutes)
app.use('/api/payments', paymentsRoutes)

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