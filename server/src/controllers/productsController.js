import { products } from '../data/db.js'

export function getProducts(req, res) {
  res.json(products)
}

export function getProduct(req, res) {
  const product = products.find((p) => p.id === req.params.id)
  if (!product) return res.status(404).json({ error: 'Product not found' })
  res.json(product)
}

export function getProductById(req, res) {
  const productId = parseInt(req.params.id)
  const product = products.find((p) => p.id === productId)

  if (!product) return res.status(404).json(
    {
      error: 'Product not found'
    })
  res.json(product)
} 