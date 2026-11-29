import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { getOrderSummary, verifyPayment } from '../api'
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
  const location = useLocation()
  const reference = new URLSearchParams(location.search).get('reference')
  const { clearCart } = useCart()
  const [order, setOrder] = useState({
    status: 'loading',
    orderNumber: orderId,
    error: '',
    retryToken: '',
    summary: null,
    summaryLoading: true,
    summaryError: ''
  })

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    let timer
    let retryToken = ''
    try {
      retryToken = window.sessionStorage.getItem(`payment-retry:${orderId}`) || ''
    } catch (error) {
      console.warn('Could not read the payment retry token from session storage.', error)
    }

    async function refreshStatus() {
      if (!reference) {
        setOrder((current) => ({
          ...current,
          status: 'error',
          error: 'Payment reference is missing. Please contact us to check your order.',
          summaryLoading: false,
          summaryError: 'Payment reference is missing.'
        }))
        return
      }
      try {
        const result = await verifyPayment(reference, controller.signal)
        if (!active) return
        setOrder((current) => ({
          ...current,
          status: result.status,
          orderNumber: result.orderNumber,
          error: '',
          retryToken
        }))
        if (paidStatuses.includes(result.status)) {
          clearCart()
          try {
            window.sessionStorage.removeItem(`payment-retry:${orderId}`)
          } catch (error) {
            console.warn('Could not remove the payment retry token from session storage.', error)
          }
        } else if (result.status === 'pending') {
          timer = setTimeout(refreshStatus, 3000)
        }
      } catch (error) {
        if (active && error.name !== 'AbortError') {
          setOrder((current) => ({
            ...current,
            status: 'error',
            error: error instanceof Error ? error.message : 'Could not check payment status.'
          }))
        }
      }
    }

    if (reference) {
      getOrderSummary(orderId, reference, controller.signal)
        .then((summary) => {
          if (!active) return
          setOrder((current) => ({
            ...current,
            summary,
            summaryLoading: false,
            summaryError: ''
          }))
        })
        .catch((error) => {
          if (active && error.name !== 'AbortError') {
            setOrder((current) => ({
              ...current,
              summaryLoading: false,
              summaryError: error instanceof Error ? error.message : 'Could not load order details.'
            }))
          }
        })
    }

    refreshStatus()
    return () => {
      active = false
      controller.abort()
      clearTimeout(timer)
    }
  }, [orderId, reference, clearCart])

  const isPaid = paidStatuses.includes(order.status)
  const isFailed = completedStatuses.includes(order.status)
  const statusTitle = isPaid
    ? 'Payment confirmed'
    : isFailed
      ? 'Payment not completed'
      : order.status === 'error' || order.error
        ? 'Payment status unavailable'
      : order.status === 'loading'
        ? 'Checking payment status'
        : 'Payment confirmation pending'
  const statusMessage = isPaid
    ? 'Your order is being prepared. Thank you for shopping with Glad Skincare.'
    : isFailed
    ? order.retryToken
      ? 'Your order remains unpaid. You can securely try the payment again below.'
      : 'Your order remains unpaid. Contact us if you need help completing payment.'
    : order.status === 'error'
      ? order.error
      : order.status === 'loading'
      ? 'We’re checking your payment with PayFast.'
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
            <span>Order number</span>
            <strong>{order.orderNumber}</strong>
          </div>
        </div>

        {order.summaryLoading && <p className="order-summary-message">Loading your order details…</p>}
        {order.summaryError && (
          <p className="order-summary-message is-error" role="alert">
            Could not load your products and prices. {order.summaryError} Refresh the page to try again.
          </p>
        )}
        {order.summary && (
          <section className="order-summary" aria-label="Order summary">
            <h2>Items in your order</h2>
            <ul className="order-summary-items">
              {order.summary.items.map((item) => (
                <li className="order-summary-item" key={item.productId}>
                  {item.image && <img src={item.image} alt="" />}
                  <div className="order-summary-item-copy">
                    <strong>{item.name}</strong>
                    <span>{item.size} · Qty {item.quantity} · {formatPrice(item.unitPrice)} each</span>
                  </div>
                  <strong className="order-summary-line-total">{formatPrice(item.lineTotal)}</strong>
                </li>
              ))}
            </ul>
            <div className="order-summary-totals">
              <div><span>Subtotal</span><span>{formatPrice(order.summary.subtotal)}</span></div>
              <div>
                <span>Delivery ({order.summary.deliveryName})</span>
                <span>{order.summary.deliveryFee ? formatPrice(order.summary.deliveryFee) : 'Free'}</span>
              </div>
              <div className="order-summary-total">
                <strong>Total</strong><strong>{formatPrice(order.summary.total)}</strong>
              </div>
            </div>
          </section>
        )}

        {isFailed && order.retryToken && (
          <Link to={`/retry-payment/${order.retryToken}`} className="btn continue-shopping">
            Try payment again
          </Link>
        )}
        <Link to="/" className="btn continue-shopping">
          Continue shopping
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10h13m-5-5 5 5-5 5" /></svg>
        </Link>

        <p className="confirmation-help">Need help? <Link to="/contact">Contact us</Link></p>
      </div>
    </section>
  )
}
