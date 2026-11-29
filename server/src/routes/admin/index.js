import express from 'express'
import { currentAdmin, login, logout } from '../../controllers/admin/authController.js'
import { loginRateLimit } from '../../middleware/admin/loginRateLimit.js'
import { requireAdminOrigin } from '../../middleware/admin/requireAdminOrigin.js'
import { requireAdmin } from '../../middleware/admin/requireAdmin.js'
import dashboardRoutes from './dashboardRoutes.js'
import ordersRoutes from './ordersRoutes.js'
import productsRoutes from './productsRoutes.js'
import deliveryRoutes from './deliveryRoutes.js'
import settingsRoutes from './settingsRoutes.js'

const router = express.Router()

router.post('/auth/login', requireAdminOrigin, loginRateLimit, login)

router.use(requireAdmin)
router.use(requireAdminOrigin)

router.get('/auth/me', currentAdmin)
router.post('/auth/logout', logout)
router.use('/dashboard', dashboardRoutes)
router.use('/orders', ordersRoutes)
router.use('/products', productsRoutes)
router.use('/delivery', deliveryRoutes)
router.use('/settings', settingsRoutes)

router.use((req, res) => res.status(404).json({ error: 'Admin route not found.' }))

export default router
