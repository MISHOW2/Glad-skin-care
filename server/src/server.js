import express from 'express'
import cors from 'cors'
import productsRoutes from './routes/productsRoutes.js'
import deliveryRoutes from './routes/deliveryRoutes.js'

const app = express()
app.use(cors())
app.use(express.json())


app.use('/api/products', productsRoutes)
app.use('/api/delivery', deliveryRoutes)
console.log('STARTED AT:', new Date().toLocaleTimeString());
app.listen(3000, () => console.log('API on http://localhost:3000'));