import express from 'express'
import {
  getOrderSummary,
  startRetryPayment,
  verifyPayment
} from '../controllers/paymentsController.js'

const router = express.Router()

router.get('/verify/:reference', verifyPayment)
router.get('/summary/:orderNumber/:reference', getOrderSummary)
router.post('/retry/:token', startRetryPayment)

export default router
