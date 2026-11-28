import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useApiData } from '../context/ApiDataContext'
import { useCart } from '../context/CartContext'
import ApiStatus from '../components/ApiStatus'
import QuantityStepper from '../components/cart/QuantityStepper'
import Ritual from '../components/product/Ritual'
import { formatPrice } from '../utils'
import NotFound from './NotFound'

function Details({ product }) {
  const { addItem } = useCart()
  const [qty, setQty] = useState(1)
  const [added, setAdded] = useState(false)

  return (
    <>
      <div className="container">
        <Link to="/#shop" className="back">← Back to products</Link>
        <div className="detail">
          <img src={product.largeImage ?? product.image} alt={product.name} />
          <div>
            <h1>{product.name}</h1>
            <p className="size">{product.size} · {formatPrice(product.price)}</p>
            <p className="lead">{product.description ?? product.shortDescription ?? product.short}</p>
            {product.ingredients.length > 0 && (
              <>
                <h3>Key ingredients</h3>
                <ul className="tags">{product.ingredients.map((i) => <li key={i}>{i}</li>)}</ul>
              </>
            )}
            <div className="buy">
              <QuantityStepper value={qty} onChange={(n) => { setQty(n); setAdded(false) }} label="Quantity" />
              <button type="button" className="btn pill" onClick={() => { addItem(product.id, qty); setAdded(true) }}>
                Add to cart
              </button>
            </div>
            {added && <p role="status">Added to your cart. <Link to="/cart"><u>View cart</u></Link></p>}
          </div>
        </div>
      </div>
      <Ritual />
    </>
  )
}

export default function Product() {
  const { id } = useParams()
  const { products, productsLoading, productsError, retryProducts } = useApiData()

  if (productsLoading || productsError) {
    return (
      <div className="container">
        <Link to="/#shop" className="back">← Back to products</Link>
        <ApiStatus loading={productsLoading} error={productsError}
          onRetry={retryProducts} loadingMessage="Loading product…" />
      </div>
    )
  }

  const product = products.find((candidate) => candidate.id === id)
  // The key resets quantity when moving between products.
  return product ? <Details key={id} product={product} /> : <NotFound />
}
