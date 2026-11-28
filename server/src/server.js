import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import pg from 'pg'

import productsRoutes from './routes/productsRoutes.js'
import deliveryRoutes from './routes/deliveryRoutes.js'
import ordersRoutes from './routes/ordersRoutes.js'

dotenv.config()
const app = express()
app.use(cors())
app.use(express.json())


app.use('/api/products', productsRoutes)
app.use('/api/delivery', deliveryRoutes)
app.use('/api/orders', ordersRoutes)
console.log('STARTED AT:', new Date().toLocaleTimeString());


const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL })

try {
  const { rows } = await pool.query('SELECT id, name, price FROM products')
  console.table(rows)
} catch (err) {
  console.error('Connection failed:', err.message)
} finally {
  await pool.end()
}
app.listen(3000, () => console.log('API on http://localhost:3000'));