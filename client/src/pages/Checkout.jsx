import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { createOrder } from '../api'
import ApiStatus from '../components/ApiStatus'
import DeliveryOptions from '../components/checkout/DeliveryOptions'
import { useApiData } from '../context/ApiDataContext'
import { useCart } from '../context/CartContext'
import { submitPaymentForm } from '../utils/submitPaymentForm'
import { formatPrice } from '../utils'

const provinces = ['Gauteng', 'Eastern Cape', 'Free State', 'KwaZulu-Natal', 'Limpopo',
  'Mpumalanga', 'North West', 'Northern Cape', 'Western Cape']

function Field({ label, name, wide, ...props }) {
  return (
    <label className={wide ? 'field wide' : 'field'}>
      {label}
      <input name={name} required {...props} />
    </label>
  )
}

export default function Checkout() {
  const { lines, subtotal } = useCart()
  const {
    productsLoading, productsError, retryProducts,
    deliveryOptions, deliveryLoading, deliveryError, retryDelivery
  } = useApiData()
  const location = useLocation()
  const [deliveryId, setDeliveryId] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  const loading = productsLoading || deliveryLoading
  const error = productsError || deliveryError

  if (loading || error) {
    return (
      <div className="container">
        <Link to="/cart" className="back">← Back to cart</Link>
        <h1>Checkout</h1>
        <ApiStatus loading={loading} error={error}
          onRetry={() => { retryProducts(); retryDelivery() }}
          loadingMessage="Loading checkout options…" />
      </div>
    )
  }

  if (lines.length === 0) return <Navigate to="/cart" replace />

  const delivery = deliveryOptions.find((option) => option.id === deliveryId)
  const isPepCollection = delivery?.name.trim().toLowerCase() === 'pep'
  const total = subtotal + (delivery?.price ?? 0)

  async function handleSubmit(event) {
    event.preventDefault()
    if (!delivery || submitting) return

    const formData = new FormData(event.currentTarget)
    const firstName = String(formData.get('firstName')).trim()
    const lastName = String(formData.get('lastName')).trim()
    setSubmitError('')
    setSubmitting(true)

    try {
      const result = await createOrder({
        items: lines.map((line) => ({ id: line.id, quantity: line.quantity })),
        deliveryId,
        contact: {
          email: String(formData.get('email')).trim(),
          phone: String(formData.get('phone')).trim()
        },
        address: {
          firstName,
          lastName,
          street: String(formData.get('street')).trim(),
          city: String(formData.get('city')).trim(),
          postalCode: String(formData.get('postalCode')).trim(),
          province: String(formData.get('province')),
          suburb: String(formData.get('suburb')).trim(),
          storeLocation: String(formData.get('storeLocation') || '').trim()
        }
      })

      window.sessionStorage.setItem(`payment-retry:${result.orderNumber}`, result.retryToken)
      submitPaymentForm(result.payment)
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Unable to submit your order.')
      setSubmitting(false)
    }
  }

  return (
    <div className="container">
      <Link to="/cart" className="back">← Back to cart</Link>
      <h1>Checkout</h1>
      {new URLSearchParams(location.search).get('payment') === 'cancelled' && (
        <p role="status">Payment was cancelled. Your cart is unchanged; you can try again when ready.</p>
      )}
      <form className="split" onSubmit={handleSubmit}>
        <div>
          <fieldset className="panel">
            <h2><span className="num">01</span> Contact</h2>
            <div className="fields">
              <Field label="Email" name="email" type="email" autoComplete="email" placeholder="you@example.com" />
              <Field label="Phone" name="phone" type="tel" autoComplete="tel" placeholder="072 123 4567" />
              <Field label="First name" name="firstName" autoComplete="given-name" />
              <Field label="Last name" name="lastName" autoComplete="family-name" />
            </div>
          </fieldset>
          <fieldset className="panel">
            <h2><span className="num">02</span> Delivery address</h2>
            <div className="fields">
              <Field label="Street address" name="street" autoComplete="street-address" wide />
              <Field label="Suburb" name="suburb" autoComplete="address-level3" />
              <Field label="City" name="city" autoComplete="address-level2" />
              <Field label="Postal code" name="postalCode" autoComplete="postal-code"
                inputMode="numeric" pattern="[0-9]{4}" title="4 digits" />
              <label className="field wide">
                Province
                <select name="province" required>
                  {provinces.map((province) => <option key={province}>{province}</option>)}
                </select>
              </label>
            </div>
          </fieldset>
          <fieldset className="panel">
            <h2><span className="num">03</span> Delivery method</h2>
            <DeliveryOptions options={deliveryOptions} selected={deliveryId}
              onSelect={(id) => { setDeliveryId(id); setSubmitError('') }} />
            {isPepCollection && (
              <Field label="PEP collection store" name="storeLocation" wide
                autoComplete="off" placeholder="Enter the PEP branch or collection point" />
            )}
          </fieldset>
        </div>
        <aside className="panel summary">
          <h2>Your order</h2>
          {lines.map((line) => (
            <div className="row item" key={line.id}>
              <img src={line.image} alt="" />
              <span>{line.name} × {line.quantity}</span>
              <span>{formatPrice(line.price * line.quantity)}</span>
            </div>
          ))}
          <div className="row"><span>Subtotal</span><span>{formatPrice(subtotal)}</span></div>
          <div className="row">
            <span>Delivery</span>
            <span>{delivery ? formatPrice(delivery.price) : 'Select an option'}</span>
          </div>
          <div className="row total"><span>Total</span><span>{formatPrice(total)}</span></div>
          <button type="submit" className="btn pill" disabled={!delivery || submitting}>
            {submitting ? 'Processing…' : 'Pay'}
          </button>
          <small>You’ll be redirected to PayFast’s secure sandbox checkout.</small>
          {submitError && <p role="alert">{submitError}</p>}
        </aside>
      </form>
    </div>
  )
}
