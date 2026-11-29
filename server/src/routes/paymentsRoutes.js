import express from 'express'
import {
  receivePaystackWebhook,
  startRetryPayment,
  verifyPayment
} from '../controllers/paymentsController.js'

const router = express.Router()

router.post('/webhook', express.raw({ type: 'application/json' }), receivePaystackWebhook)
router.get('/verify/:reference', verifyPayment)
router.post('/retry/:token', startRetryPayment)

export default router
