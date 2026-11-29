import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { verifyPayment } from '../api'
import { useCart } from '../context/CartContext'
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
    retryToken: ''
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
          error: 'Payment reference is missing. Please contact us to check your order.'
        }))
        return
      }
      try {
        const result = await verifyPayment(reference, controller.signal)
        if (!active) return
        setOrder({
          status: result.status,
          orderNumber: result.orderNumber,
          error: '',
          retryToken
        })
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
      ? 'We’re checking your payment with Paystack.'
      : 'Waiting for Paystack to confirm your payment.'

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
