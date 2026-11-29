import assert from 'node:assert/strict'
import test from 'node:test'
import { buildCustomerEmail, verifySmtpConnection } from '../src/services/emails.js'

test('builds a customer order email with escaped details, images, totals, and tracking link', () => {
  const { html, text } = buildCustomerEmail({
    orderReference: 'GZA1234567',
    firstName: '<Mixo>',
    lastName: 'Shibambo',
    street: '12 Jacaranda Street',
    city: 'Pretoria',
    province: 'Gauteng',
    postalCode: '0181',
    deliveryName: 'Standard',
    deliveryEstimate: '3–5 working days',
    deliveryFee: 0,
    subtotal: 49000,
    total: 49000,
    items: [{
      name: 'Tissue Oil',
      size: '100 ml',
      image: '/images/tissue-oil.jpg',
      quantity: 1,
      price: 15000
    }]
  }, 'https://gladskincare.example')

  assert.match(html, /Thank you, &lt;Mixo&gt;!/)
  assert.match(html, /https:\/\/res\.cloudinary\.com\/dijnv3tln\/image\/upload\/v1795949540\/logo\.jpg/)
  assert.match(html, /https:\/\/gladskincare\.example\/images\/tissue-oil\.jpg/)
  assert.match(html, /R150\.00/)
  assert.match(html, /Total paid/)
  assert.match(html, /Delivery \(Standard\).*Free/s)
  assert.match(html, /https:\/\/gladskincare\.example\/order-confirmation\/GZA1234567/)
  assert.match(text, /Estimated arrival: 3–5 working days/)
})

test('SMTP verification fails clearly when credentials are not configured', async () => {
  const names = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASSWORD', 'MAIL_FROM', 'OWNER_EMAIL']
  const original = Object.fromEntries(names.map((name) => [name, process.env[name]]))
  for (const name of names) delete process.env[name]

  try {
    await assert.rejects(verifySmtpConnection(), /SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, MAIL_FROM, and OWNER_EMAIL are required/)
  } finally {
    for (const [name, value] of Object.entries(original)) {
      if (value === undefined) delete process.env[name]
      else process.env[name] = value
    }
  }
})
