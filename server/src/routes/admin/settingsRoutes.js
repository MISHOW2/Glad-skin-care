import express from 'express'
import {
  getSettings,
  updatePassword,
  updateSettings
} from '../../controllers/admin/settingsController.js'

const router = express.Router()
router.get('/', getSettings)
router.put('/', updateSettings)
router.put('/password', updatePassword)

export default router
