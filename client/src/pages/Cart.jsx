import { Link } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { useApiData } from '../context/ApiDataContext'
import ApiStatus from '../components/ApiStatus'
import QuantityStepper from '../components/cart/QuantityStepper'
import { formatPrice } from '../utils'

// The free-delivery banner is left out until the customer confirms the rule.
export default function Cart() {
  const { lines, count, subtotal, setQuantity, removeItem, addItem } = useCart()
  const { products, productsLoading, productsError, retryProducts } = useApiData()
  const suggestions = products.filter((p) => !lines.some((l) => l.id === p.id)).slice(0, 2)

  return (
    <div className="container">
      <Link to="/#shop" className="back">← Continue shopping</Link>
      <h1 className="ruled">Your Cart</h1>
      <ApiStatus loading={productsLoading} error={productsError}
        onRetry={retryProducts} loadingMessage="Loading cart…" />

      {!productsLoading && !productsError && (
        <p className="kicker">{count} {count === 1 ? 'item' : 'items'} in your ritual</p>
      )}
      {!productsLoading && !productsError && (lines.length === 0 ? (
        <p className="center">Your cart is empty. <Link to="/#shop"><u>Shop the range</u></Link></p>
      ) : (
        <div className="split">
          <div>
            {lines.map((l) => (
              <div className="line" key={l.id}>
                <img src={l.image} alt="" />
                <div>
                  <h3>{l.name}</h3>
                  <small>{l.size} · {formatPrice(l.price)} each</small>
                </div>
                <QuantityStepper value={l.quantity} onChange={(n) => setQuantity(l.id, n)} label={`Quantity of ${l.name}`} />
                <b>{formatPrice(l.price * l.quantity)}</b>
                <button type="button" className="link" onClick={() => removeItem(l.id)} aria-label={`Remove ${l.name}`}>Remove</button>
              </div>
            ))}
          </div>
          <aside className="panel summary">
            <h2>Order summary</h2>
            <div className="row"><span>Subtotal</span><span>{formatPrice(subtotal)}</span></div>
            <div className="row"><span>Delivery</span><span>Chosen at checkout</span></div>
            <Link to="/checkout" className="btn pill">Proceed to checkout</Link>
            <small>Secure checkout · Handmade in small batches</small>
          </aside>
        </div>
      ))}

      {!productsLoading && !productsError && suggestions.length > 0 && (
        <>
          <h2>Complete your ritual</h2>
          <div className="suggestions">
            {suggestions.map((p) => (
              <div className="panel suggestion" key={p.id}>
                <img src={p.image} alt="" />
                <span><b>{p.name}</b><br />{formatPrice(p.price)}</span>
                <button type="button" className="btn outline" onClick={() => addItem(p.id)}>Add</button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
