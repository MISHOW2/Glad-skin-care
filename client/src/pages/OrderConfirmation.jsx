import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getOrderStatus } from '../api'
import { useCart } from '../context/CartContext'
import { formatPrice } from '../utils'
import './OrderConfirmation.css'

const paidStatuses = ['paid', 'packing', 'shipped', 'delivered']
const completedStatuses = ['failed', 'cancelled']

function ReceiptIcon() {
  return (
    <svg viewBox="0 0 44 44" aria-hidden="true">
      <path d="M12 5h20v34l-4-3-4 3-4-3-4 3-4-3V5Z" />
      <path d="M17 14h10M17 20h10M17 26h7" />
    </svg>
  )
}

function PaymentStatusIcon({ status }) {
  if (paidStatuses.includes(status)) {
    return <svg viewBox="0 0 36 36" aria-hidden="true"><path d="m8 18 7 7 13-14" /></svg>
  }
  if (completedStatuses.includes(status)) {
    return <svg viewBox="0 0 36 36" aria-hidden="true"><path d="M18 7v12m0 7h.01" /><circle cx="18" cy="18" r="13" /></svg>
  }
  return <svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="13" /><path d="M18 10v8l5 3" /></svg>
}

export default function OrderConfirmation() {
  const { orderId } = useParams()
  const { clearCart } = useCart()
  const [order, setOrder] = useState({ status: 'loading', total: null, error: '' })

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    let timer

    async function refreshStatus() {
      try {
        const result = await getOrderStatus(orderId, controller.signal)
        if (!active) return
        setOrder({ status: result.status, total: result.total, error: '' })
        if (paidStatuses.includes(result.status)) {
          clearCart()
        } else if (result.status === 'pending') {
          timer = setTimeout(refreshStatus, 3000)
        }
      } catch (error) {
        if (active && error.name !== 'AbortError') {
          setOrder((current) => ({
            ...current,
            error: error instanceof Error ? error.message : 'Could not check payment status.'
          }))
        }
      }
    }

    refreshStatus()
    return () => {
      active = false
      controller.abort()
      clearTimeout(timer)
    }
  }, [orderId, clearCart])

  const isPaid = paidStatuses.includes(order.status)
  const isFailed = completedStatuses.includes(order.status)
  const statusTitle = isPaid
    ? 'Payment confirmed'
    : isFailed
      ? 'Payment not completed'
      : order.status === 'loading'
        ? 'Checking payment status'
        : 'Payment confirmation pending'
  const statusMessage = isPaid
    ? 'Your order is being prepared. Thank you for shopping with Glad Skincare.'
    : isFailed
      ? 'Your order remains unpaid. You can return to checkout and try again.'
      : order.status === 'loading'
        ? 'We’re checking your order with PayFast.'
        : 'Waiting for PayFast to confirm your payment.'

  return (
    <section className="order-confirmation-page" aria-labelledby="order-confirmation-title">
      <div className="order-confirmation-content">
        <div className="receipt-icon"><ReceiptIcon /></div>
        <h1 id="order-confirmation-title">{isPaid ? 'Order confirmed' : 'Order received'}</h1>
        <p className="confirmation-intro">Thank you for shopping with Glad Skincare.</p>

        <div className={`payment-status${isPaid ? ' is-paid' : ''}${isFailed ? ' is-failed' : ''}`}
          role={isFailed || order.error ? 'alert' : 'status'}>
          <span className="payment-status-icon"><PaymentStatusIcon status={order.status} /></span>
          <span className="payment-status-copy">
            <strong>{statusTitle}</strong>
            <span>{order.error
              ? `Payment status check failed: ${order.error}. Refresh this page to try again.`
              : statusMessage}</span>
          </span>
        </div>

        <div className="order-details">
          <div>
            <span>Order reference</span>
            <strong>{orderId}</strong>
          </div>
          {Number.isInteger(order.total) && (
            <div>
              <span>Order total</span>
              <strong>{formatPrice(order.total)}</strong>
            </div>
          )}
        </div>

        <Link to="/" className="btn continue-shopping">
          Continue shopping
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10h13m-5-5 5 5-5 5" /></svg>
        </Link>

        <p className="confirmation-help">Need help? <Link to="/contact">Contact us</Link></p>
      </div>
    </section>
  )
}
