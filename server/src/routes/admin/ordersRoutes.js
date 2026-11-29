import express from 'express'
import {
  getOrder,
  listOrders,
  updateOrderStatus
} from '../../controllers/admin/ordersController.js'

const router = express.Router()
router.get('/', listOrders)
router.get('/:id', getOrder)
router.patch('/:id/status', updateOrderStatus)

export default router
