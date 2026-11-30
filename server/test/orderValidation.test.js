import assert from 'node:assert/strict'
import test from 'node:test'
import { validateOrderInput } from '../src/services/orderValidation.js'

function validBody() {
  return {
    items: [{ id: 'serum-30ml', quantity: 2 }],
    deliveryId: 'courier',
    contact: { email: ' buyer@example.com ', phone: '+27 82 123 4567' },
    address: {
      firstName: 'Thandi',
      lastName: 'Nkosi',
      street: '12 Main Road',
      suburb: 'Sandton',
      city: 'Johannesburg',
      postalCode: '2196',
      province: 'Gauteng'
    }
  }
}

test('accepts and trims a valid order', () => {
  const result = validateOrderInput(validBody())
  assert.equal(result.error, undefined)
  assert.equal(result.value.contact.email, 'buyer@example.com')
  assert.equal(result.value.address.storeLocation, '')
  assert.deepEqual(result.value.items, [{ id: 'serum-30ml', quantity: 2 }])
})

test('rejects bad email, phone and postal code', () => {
  for (const [path, value] of [
    ['email', 'not-an-email'],
    ['phone', 'call me maybe']
  ]) {
    const body = validBody()
    body.contact[path] = value
    assert.ok(validateOrderInput(body).error, path)
  }
  const body = validBody()
  body.address.postalCode = '<script>'
  assert.ok(validateOrderInput(body).error)
})

test('rejects oversized and control-character fields', () => {
  let body = validBody()
  body.address.street = 'x'.repeat(201)
  assert.equal(validateOrderInput(body).error, 'Incomplete address')
  body = validBody()
  body.address.city = 'Joburg\u0000'
  assert.equal(validateOrderInput(body).error, 'Incomplete address')
})

test('rejects bad quantities, too many items and non-object bodies', () => {
  for (const quantity of [0, 1.5, 21, '2', -1]) {
    const body = validBody()
    body.items[0].quantity = quantity
    assert.ok(validateOrderInput(body).error, String(quantity))
  }
  const body = validBody()
  body.items = Array.from({ length: 51 }, (_, index) => ({ id: `p${index}`, quantity: 1 }))
  assert.equal(validateOrderInput(body).error, 'Missing required fields')
  assert.ok(validateOrderInput(null).error)
  assert.ok(validateOrderInput([]).error)
})

test('postal code must be 4 digits and province must be a South African province', () => {
  let body = validBody()
  body.address.postalCode = '12345'
  assert.equal(validateOrderInput(body).error, 'Enter a valid 4-digit postal code')
  body = validBody()
  body.address.province = 'Narnia'
  assert.equal(validateOrderInput(body).error, 'Select a valid province')
})
