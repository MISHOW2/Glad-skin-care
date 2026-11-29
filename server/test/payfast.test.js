import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'
import {
  getMissingPayfastConfiguration,
  initializeTransaction,
  verifySignature,
  verifyTransaction
} from '../src/services/payfast.js'

const configNames = [
  'PAYFAST_MERCHANT_ID',
  'PAYFAST_MERCHANT_KEY',
  'PAYFAST_PASSPHRASE',
  'PAYFAST_PROCESS_URL',
  'PAYFAST_VALIDATE_URL',
  'PAYFAST_NOTIFY_URL',
  'Merchant_id',
  'Merchant_key',
  'Sandbox_url'
]
const originalConfig = Object.fromEntries(configNames.map((name) => [name, process.env[name]]))
const originalFetch = globalThis.fetch

function setTestConfig() {
  process.env.PAYFAST_MERCHANT_ID = '10000000'
  process.env.PAYFAST_MERCHANT_KEY = 'test-merchant-key'
  process.env.PAYFAST_PASSPHRASE = 'test-passphrase'
  process.env.PAYFAST_PROCESS_URL = 'https://sandbox.payfast.co.za/eng/process'
  process.env.PAYFAST_VALIDATE_URL = 'https://sandbox.payfast.co.za/eng/query/validate'
  delete process.env.PAYFAST_NOTIFY_URL
  delete process.env.Merchant_id
  delete process.env.Merchant_key
  delete process.env.Sandbox_url
}

function encodeFormValue(value) {
  return encodeURIComponent(String(value).trim())
    .replace(/[!'()*]/g, (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`)
    .replace(/~/g, '%7E')
    .replace(/%20/g, '+')
}

function signFields(fields) {
  const values = Object.entries(fields).map(([key, value]) => `${key}=${encodeFormValue(value)}`)
  values.push(`passphrase=${encodeFormValue(process.env.PAYFAST_PASSPHRASE)}`)
  return createHash('md5').update(values.join('&')).digest('hex')
}

function signedNotification(overrides = {}) {
  const fields = {
    amount_gross: '185.00',
    merchant_id: process.env.PAYFAST_MERCHANT_ID,
    m_payment_id: 'GZA1234567',
    payment_status: 'COMPLETE',
    pf_payment_id: '123456',
    currency: 'ZAR',
    custom_str1: '',
    ...overrides
  }
  fields.signature = signFields(fields)
  return new URLSearchParams(fields).toString()
}

test.beforeEach(() => {
  setTestConfig()
  globalThis.fetch = originalFetch
})

test.after(() => {
  globalThis.fetch = originalFetch
  for (const [name, value] of Object.entries(originalConfig)) {
    if (value === undefined) delete process.env[name]
    else process.env[name] = value
  }
})

test('builds a PayFast sandbox payment form with amount in rands and a signature', () => {
  const payment = initializeTransaction({
    email: 'buyer@example.com',
    amount: 18500,
    reference: 'GZA1234567',
    firstName: 'Test',
    lastName: 'Buyer',
    returnUrl: 'https://shop.example/order-confirmation/GZA1234567?reference=GZA1234567',
    cancelUrl: 'https://shop.example/checkout?payment=cancelled'
  })

  assert.equal(payment.action, 'https://sandbox.payfast.co.za/eng/process')
  assert.equal(payment.fields.amount, '185.00')
  assert.equal(payment.fields.currency, 'ZAR')
  assert.equal(Object.hasOwn(payment.fields, 'notify_url'), false)
  assert.equal(payment.fields.merchant_id, '10000000')
  assert.match(payment.fields.signature, /^[\da-f]{32}$/)
  assert.equal(verifySignature(new URLSearchParams(payment.fields).toString()), true)
})

test('includes notify_url only when configured and rejects live processing URLs', () => {
  process.env.PAYFAST_NOTIFY_URL = 'https://shop.example/api/payments/payfast/itn'
  const payment = initializeTransaction({
    email: 'buyer@example.com',
    amount: 18500,
    reference: 'GZA1234567',
    returnUrl: 'https://shop.example/return',
    cancelUrl: 'https://shop.example/cancel',
    notifyUrl: process.env.PAYFAST_NOTIFY_URL
  })
  assert.equal(payment.fields.notify_url, process.env.PAYFAST_NOTIFY_URL)

  process.env.PAYFAST_PROCESS_URL = 'https://www.payfast.co.za/eng/process'
  assert.throws(() => initializeTransaction({
    email: 'buyer@example.com',
    amount: 18500,
    reference: 'GZA1234567',
    returnUrl: 'https://shop.example/return',
    cancelUrl: 'https://shop.example/cancel'
  }), /only the PayFast sandbox/i)
})

test('rejects invalid amounts before generating a payment form', () => {
  assert.throws(() => initializeTransaction({
    email: 'buyer@example.com',
    amount: 185.5,
    reference: 'GZA1234567',
    returnUrl: 'https://shop.example/return',
    cancelUrl: 'https://shop.example/cancel'
  }), /positive integer in cents/)
})

test('reports missing PayFast checkout settings without exposing credential values', () => {
  delete process.env.PAYFAST_MERCHANT_ID
  delete process.env.PAYFAST_MERCHANT_KEY
  assert.deepEqual(getMissingPayfastConfiguration(), [
    'PAYFAST_MERCHANT_ID',
    'PAYFAST_MERCHANT_KEY'
  ])
})

test('validates notification signatures and PayFast server response before trusting payment', async () => {
  let request
  globalThis.fetch = async (url, options) => {
    request = { url, options }
    return new Response('VALID\n', { status: 200 })
  }
  const rawBody = signedNotification()

  const payment = await verifyTransaction(rawBody, {
    reference: 'GZA1234567',
    amount: 18500,
    currency: 'ZAR'
  })

  assert.deepEqual(payment, {
    status: 'COMPLETE',
    amount: 18500,
    currency: 'ZAR',
    reference: 'GZA1234567'
  })
  assert.equal(request.url, 'https://sandbox.payfast.co.za/eng/query/validate')
  assert.equal(request.options.body.includes('signature='), false)
  assert.match(request.options.body, /m_payment_id=GZA1234567/)
  assert.match(request.options.body, /custom_str1=$/)
})

test('rejects notifications with mismatched amount or invalid PayFast validation', async () => {
  let validationCalls = 0
  globalThis.fetch = async () => {
    validationCalls += 1
    return new Response('INVALID', { status: 200 })
  }
  const rawBody = signedNotification()

  await assert.rejects(
    verifyTransaction(rawBody, { reference: 'GZA1234567', amount: 18499, currency: 'ZAR' }),
    /amount does not match/
  )
  assert.equal(validationCalls, 0)

  await assert.rejects(
    verifyTransaction(rawBody, { reference: 'GZA1234567', amount: 18500, currency: 'USD' }),
    /currency does not match/
  )
  assert.equal(validationCalls, 0)

  await assert.rejects(
    verifyTransaction(rawBody, { reference: 'GZA1234567', amount: 18500, currency: 'ZAR' }),
    /could not validate/
  )
})

test('returns false for malformed or tampered notification signatures', () => {
  const rawBody = signedNotification()
  assert.equal(verifySignature('not=a=valid=form'), false)
  assert.equal(verifySignature(`${rawBody}&amount_gross=1.00`), false)
})
