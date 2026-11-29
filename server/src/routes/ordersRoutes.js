import express from 'express';
import { createOrder, getOrderStatus, getOrders } from '../controllers/createordersController.js'

const router = express.Router()

router.post('/', createOrder)
router.get('/', getOrders)
router.get('/:reference/status', getOrderStatus)

export default router