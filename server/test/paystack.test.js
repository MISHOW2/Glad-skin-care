import assert from 'node:assert/strict'
import test from 'node:test'
import {
  createWebhookDigest,
  getMissingPaystackConfiguration,
  initializeTransaction,
  verifyTransaction,
  verifyWebhookSignature
} from '../src/services/paystack.js'

const configNames = [
  'PAYSTACK_SECRET_KEY',
  'PAYSTACK_WEBHOOK_SECRET',
  'CLIENT_URL'
]
const originalConfig = Object.fromEntries(configNames.map((name) => [name, process.env[name]]))
const originalFetch = globalThis.fetch

function setTestConfig() {
  process.env.PAYSTACK_SECRET_KEY = 'sk_test_local-test-key'
  process.env.PAYSTACK_WEBHOOK_SECRET = 'whsec_local-test-secret'
  process.env.CLIENT_URL = 'https://shop.example'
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

test('initializes a Paystack test transaction in integer cents and ZAR', async () => {
  let request
  globalThis.fetch = async (url, options) => {
    request = { url, options }
    return new Response(JSON.stringify({
      status: true,
      data: {
        reference: 'GZA-test-ref-123456',
        authorization_url: 'https://checkout.paystack.com/example',
        access_code: 'test-access-code'
      }
    }), { status: 200 })
  }

  const payment = await initializeTransaction({
    email: 'buyer@example.com',
    amount: 18500,
    reference: 'GZA-test-ref-123456',
    callbackUrl: 'https://shop.example/order-confirmation/GZA1234567'
  })

  assert.equal(request.url, 'https://api.paystack.co/transaction/initialize')
  assert.equal(request.options.headers.Authorization, 'Bearer sk_test_local-test-key')
  assert.deepEqual(JSON.parse(request.options.body), {
    email: 'buyer@example.com',
    amount: 18500,
    currency: 'ZAR',
    reference: 'GZA-test-ref-123456',
    callback_url: 'https://shop.example/order-confirmation/GZA1234567'
  })
  assert.deepEqual(payment, {
    reference: 'GZA-test-ref-123456',
    authorizationUrl: 'https://checkout.paystack.com/example',
    accessCode: 'test-access-code'
  })
})

test('rejects live keys and non-integer amounts', async () => {
  process.env.PAYSTACK_SECRET_KEY = 'sk_live_do-not-use'
  await assert.rejects(
    initializeTransaction({
      email: 'buyer@example.com',
      amount: 18500,
      reference: 'GZA-test-ref-123456',
      callbackUrl: 'https://shop.example/return'
    }),
    /test secret key/
  )

  process.env.PAYSTACK_SECRET_KEY = 'sk_test_local-test-key'
  await assert.rejects(
    initializeTransaction({
      email: 'buyer@example.com',
      amount: 185.5,
      reference: 'GZA-test-ref-123456',
      callbackUrl: 'https://shop.example/return'
    }),
    /positive integer in cents/
  )
})

test('verifies a transaction and returns only provider payment fields', async () => {
  let request
  globalThis.fetch = async (url, options) => {
    request = { url, options }
    return new Response(JSON.stringify({
      status: true,
      data: {
        reference: 'GZA-test-ref-123456',
        amount: 18500,
        currency: 'ZAR',
        status: 'success',
        customer: { email: 'private@example.com' }
      }
    }), { status: 200 })
  }

  const result = await verifyTransaction('GZA-test-ref-123456')
  assert.equal(request.url, 'https://api.paystack.co/transaction/verify/GZA-test-ref-123456')
  assert.equal(request.options.headers.Authorization, 'Bearer sk_test_local-test-key')
  assert.deepEqual(result, {
    reference: 'GZA-test-ref-123456',
    amount: 18500,
    currency: 'ZAR',
    status: 'success'
  })
})

test('accepts only signed raw webhook bodies using v1 Paystack-Signature values', () => {
  const body = Buffer.from('{"event":"charge.success"}')
  const secret = 'whsec_local-test-secret'
  const timestamp = '1780000000'
  const signature = createWebhookDigest(timestamp, body, secret)

  assert.equal(
    verifyWebhookSignature(body, `t=${timestamp},v1=${signature}`, secret),
    true
  )
  assert.equal(
    verifyWebhookSignature(body, `t=${timestamp},v1=${'0'.repeat(128)},v1=${signature}`, secret),
    true
  )
  assert.equal(
    verifyWebhookSignature(Buffer.from('tampered'), `t=${timestamp},v1=${signature}`, secret),
    false
  )
  assert.equal(verifyWebhookSignature(body, undefined, secret), false)
  assert.equal(verifyWebhookSignature(body, `t=${timestamp},v1=${signature}`, 'live-secret'), false)
})

test('reports missing Paystack test settings without exposing credential values', () => {
  delete process.env.PAYSTACK_SECRET_KEY
  delete process.env.CLIENT_URL
  assert.deepEqual(getMissingPaystackConfiguration(), [
    'PAYSTACK_SECRET_KEY (test key starting with sk_test_)',
    'CLIENT_URL'
  ])
})
