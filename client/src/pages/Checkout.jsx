import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { deliveryOptions } from '../data/delivery'
import DeliveryOptions from '../components/checkout/DeliveryOptions'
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

// The discount code box from the mockup is left out until there are real codes to check.
export default function Checkout() {
  const { lines, subtotal } = useCart()
  const [deliveryId, setDeliveryId] = useState('')
  const [notice, setNotice] = useState('')

  if (lines.length === 0) return <Navigate to="/cart" replace />

  const delivery = deliveryOptions.find((o) => o.id === deliveryId)
  const total = subtotal + (delivery?.price ?? 0)

  function handleSubmit(e) {
    e.preventDefault()
    // TODO (backend): POST contact, address, deliveryId and item ids/quantities to /api/orders,
    // then redirect to the Paystack authorisation URL the server returns.
    setNotice('Payments are not connected yet. No order was placed and nothing was charged.')
  }

  return (
    <div className="container">
      <Link to="/cart" className="back">← Back to cart</Link>
      <h1>Checkout</h1>
      <form className="split" onSubmit={handleSubmit}>
        <div>
          <fieldset className="panel">
            <h2><span className="num">01</span> Contact</h2>
            <div className="fields">
              <Field label="Email" name="email" type="email" autoComplete="email" placeholder="you@example.com" />
              <Field label="Phone" name="phone" type="tel" autoComplete="tel" placeholder="072 123 4567" />
            </div>
          </fieldset>
          <fieldset className="panel">
            <h2><span className="num">02</span> Delivery address</h2>
            <div className="fields">
              <Field label="First name" name="firstName" autoComplete="given-name" />
              <Field label="Last name" name="lastName" autoComplete="family-name" />
              <Field label="Street address" name="street" autoComplete="street-address" wide />
              <Field label="City" name="city" autoComplete="address-level2" />
              <Field label="Postal code" name="postalCode" autoComplete="postal-code" inputMode="numeric" pattern="[0-9]{4}" title="4 digits" />
              <label className="field wide">
                Province
                <select name="province">{provinces.map((p) => <option key={p}>{p}</option>)}</select>
              </label>
            </div>
          </fieldset>
          <fieldset className="panel">
            <h2><span className="num">03</span> Delivery method</h2>
            <DeliveryOptions selected={deliveryId} onSelect={setDeliveryId} />
          </fieldset>
        </div>
        <aside className="panel summary">
          <h2>Your order</h2>
          {lines.map((l) => (
            <div className="row item" key={l.id}>
              <img src={l.image} alt="" />
              <span>{l.name} × {l.quantity}</span>
              <span>{formatPrice(l.price * l.quantity)}</span>
            </div>
          ))}
          <div className="row"><span>Subtotal</span><span>{formatPrice(subtotal)}</span></div>
          <div className="row"><span>Delivery</span><span>{delivery ? formatPrice(delivery.price) : 'Select an option'}</span></div>
          <div className="row total"><span>Total</span><span>{formatPrice(total)}</span></div>
          <button type="submit" className="btn pill">{delivery ? `Pay ${formatPrice(total)}` : 'Choose delivery to pay'}</button>
          {notice && <p role="alert">{notice}</p>}
        </aside>
      </form>
    </div>
  )
}
