import express from 'express'
import {
  getProduct,
  listProducts,
  setProductVisibility,
  updateProduct
} from '../../controllers/admin/productsController.js'

const router = express.Router()
router.get('/', listProducts)
router.get('/:id', getProduct)
router.put('/:id', updateProduct)
router.patch('/:id', setProductVisibility)

export default router
