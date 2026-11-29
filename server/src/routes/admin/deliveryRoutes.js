import express from 'express'
import {
  listDeliveryOptions,
  updateDeliveryOptions
} from '../../controllers/admin/deliveryController.js'

const router = express.Router()
router.get('/', listDeliveryOptions)
router.put('/', updateDeliveryOptions)

export default router
