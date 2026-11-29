import express from 'express'
import { receivePayfastNotification } from '../controllers/payfastController.js'

const router = express.Router()

router.post(
  '/itn',
  express.raw({ type: 'application/x-www-form-urlencoded' }),
  receivePayfastNotification
)

export default router
