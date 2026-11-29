import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buildDeliveredEmail,
  buildOwnerPaidEmail,
  buildPaymentConfirmationEmail,
  buildPaymentFailedEmail,
  buildShippedEmail,
  sendEmail
} from '../src/services/emails.js'

const originalClientUrl = process.env.CLIENT_URL
const originalEmailProvider = process.env.EMAIL_PROVIDER
process.env.CLIENT_URL = 'https://gladskincare.example'

const order = {
  orderId: 7,
  orderNumber: 'GZA1234567',
  email: 'buyer@example.com',
  phone: '+27 82 555 0148',
  firstName: '<Thandi>',
  lastName: 'Mokoena',
  street: '14 Jacaranda Street',
  suburb: 'Hatfield',
  city: 'Pretoria',
  province: 'Gauteng',
  postalCode: '0083',
  storeLocation: null,
  deliveryName: 'Aramex door-to-door',
  deliveryFee: 5200,
  subtotal: 23800,
  total: 29000,
  items: [{
    name: '<Tissue Oil>',
    size: '100 ml',
    image: 'https://res.cloudinary.com/dijnv3tln/image/upload/product.jpg',
    quantity: 2,
    price: 11900
  }]
}

test.after(() => {
  if (originalClientUrl === undefined) delete process.env.CLIENT_URL
  else process.env.CLIENT_URL = originalClientUrl
  if (originalEmailProvider === undefined) delete process.env.EMAIL_PROVIDER
  else process.env.EMAIL_PROVIDER = originalEmailProvider
})

test('confirmation and owner emails share order data and escape customer input', () => {
  const customer = buildPaymentConfirmationEmail(order)
  const owner = buildOwnerPaidEmail(order)

  assert.match(customer.html, /Thanks for your order, &lt;Thandi&gt;/)
  assert.match(customer.html, /&lt;Tissue Oil&gt;/)
  assert.match(customer.html, /https:\/\/res\.cloudinary\.com\/dijnv3tln\/image\/upload\/v1795949540\/logo\.jpg/)
  assert.match(customer.html, /https:\/\/res\.cloudinary\.com\/dijnv3tln\/image\/upload\/product\.jpg/)
  assert.match(customer.html, /Subtotal.*R238\.00/s)
  assert.match(customer.text, /Total: R290\.00/)
  assert.match(customer.text, /14 Jacaranda Street/)
  assert.doesNotMatch(customer.html, /Track your order|My orders|My profile/)
  assert.match(owner.text, /buyer@example\.com/)
  assert.match(owner.html, /A new order has been paid/)
})

test('failed payment template has a token retry link and omits unsupported mockup wording', () => {
  const email = buildPaymentFailedEmail(
    order,
    'https://gladskincare.example/retry-payment/a-long-random-token'
  )

  assert.match(email.html, /Try payment again/)
  assert.match(email.html, /a-long-random-token/)
  assert.doesNotMatch(email.html, /Nothing has been charged|48 hours/)
  assert.doesNotMatch(email.text, /Nothing has been charged|48 hours/)
})

test('shipped email only includes a tracking action for a stored HTTPS tracking URL', () => {
  const withoutTracking = buildShippedEmail(order)
  assert.doesNotMatch(withoutTracking.html, /Track your parcel/)

  const withTracking = buildShippedEmail({
    ...order,
    courier: 'Aramex',
    trackingNumber: 'AX123',
    trackingUrl: 'https://tracking.example/AX123'
  })
  assert.match(withTracking.html, /https:\/\/tracking\.example\/AX123/)
  assert.match(withTracking.text, /Tracking number: AX123/)
})

test('delivered email has a shared order receipt without signed-for wording', () => {
  const email = buildDeliveredEmail(order)
  assert.match(email.html, /Your order has been delivered/)
  assert.match(email.text, /R290\.00/)
  assert.doesNotMatch(email.html, /signed for by/)
})

test('email sending can be explicitly disabled', async () => {
  process.env.EMAIL_PROVIDER = 'disabled'
  await assert.rejects(sendEmail({ to: 'buyer@example.com' }), /EMAIL_PROVIDER=smtp/)
})

test('SMTP delivery reports missing configuration without attempting to connect', async () => {
  const originalSmtpHost = process.env.SMTP_HOST
  const originalSmtpPort = process.env.SMTP_PORT
  process.env.EMAIL_PROVIDER = 'smtp'
  delete process.env.SMTP_HOST
  delete process.env.SMTP_PORT
  try {
    await assert.rejects(sendEmail({ to: 'buyer@example.com' }), /SMTP_HOST, SMTP_PORT/)
  } finally {
    if (originalSmtpHost === undefined) delete process.env.SMTP_HOST
    else process.env.SMTP_HOST = originalSmtpHost
    if (originalSmtpPort === undefined) delete process.env.SMTP_PORT
    else process.env.SMTP_PORT = originalSmtpPort
  }
})
