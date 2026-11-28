import { Link, useLocation, useParams } from 'react-router-dom'
import { formatPrice } from '../utils'

export default function OrderConfirmation() {
  const { orderId } = useParams()
  const { state } = useLocation()

  return (
    <div className="container narrow">
      <h1>Order received</h1>
      <p>Your order has been submitted and is pending processing.</p>
      <p>Order reference: <strong>{orderId}</strong></p>
      {Number.isInteger(state?.total) && (
        <p>Order total: <strong>{formatPrice(state.total)}</strong></p>
      )}
      <p>No payment has been taken.</p>
      <Link to="/" className="btn">Continue shopping</Link>
    </div>
  )
}
