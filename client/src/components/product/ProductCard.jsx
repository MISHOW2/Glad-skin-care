import { Link } from 'react-router-dom'
import { useCart } from '../../context/CartContext'
import { formatPrice } from '../../utils'

export default function ProductCard({ product }) {
  const { addItem } = useCart()
  return (
    <article className="card">
      <img src={product.image} alt={product.name} />
      <h3>{product.name}</h3>
      <p>{product.shortDescription ?? product.short}</p>
      <strong>{formatPrice(product.price)}</strong>
      <Link to={`/products/${product.id}`} className="btn outline">View product</Link>
      <button type="button" className="btn" onClick={() => addItem(product.id)}>Add to cart</button>
    </article>
  )
}
