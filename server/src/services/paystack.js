import { createHmac, timingSafeEqual } from 'node:crypto'

const API_URL = 'https://api.paystack.co'

function getSecretKey() {
  const secretKey = process.env.PAYSTACK_SECRET_KEY
  if (!secretKey || !secretKey.startsWith('sk_test_')) {
    throw new Error('A Paystack test secret key (sk_test_...) is required.')
  }
  return secretKey
}

export function getMissingPaystackConfiguration({ webhook = false } = {}) {
  const missing = []
  if (!process.env.PAYSTACK_SECRET_KEY?.startsWith('sk_test_')) {
    missing.push('PAYSTACK_SECRET_KEY (test key starting with sk_test_)')
  }
  if (!process.env.CLIENT_URL) missing.push('CLIENT_URL')
  if (webhook && !process.env.PAYSTACK_WEBHOOK_SECRET) {
    missing.push('PAYSTACK_WEBHOOK_SECRET')
  }
  return missing
}

function assertAmount(amount) {
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new Error('Paystack amount must be a positive integer in cents.')
  }
}

async function readPaystackResponse(response) {
  let payload
  try {
    payload = await response.json()
  } catch {
    throw new Error('Paystack returned an invalid response.')
  }

  if (!response.ok || payload.status !== true) {
    const message = typeof payload.message === 'string'
      ? payload.message
      : 'Paystack request failed.'
    throw new Error(message)
  }
  return payload.data
}

export async function initializeTransaction({ email, amount, reference, callbackUrl }) {
  assertAmount(amount)
  if (!email || !reference || !callbackUrl) {
    throw new Error('Paystack email, reference, and callback URL are required.')
  }

  const response = await fetch(`${API_URL}/transaction/initialize`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${getSecretKey()}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      email,
      amount,
      currency: 'ZAR',
      reference,
      callback_url: callbackUrl
    }),
    signal: AbortSignal.timeout(15000)
  })
  const data = await readPaystackResponse(response)

  if (data.reference !== reference || typeof data.authorization_url !== 'string') {
    throw new Error('Paystack returned an invalid transaction authorization.')
  }
  const authorizationUrl = new URL(data.authorization_url)
  if (authorizationUrl.protocol !== 'https:') {
    throw new Error('Paystack authorization URL must use HTTPS.')
  }

  return {
    reference,
    authorizationUrl: authorizationUrl.toString(),
    accessCode: data.access_code
  }
}

export async function verifyTransaction(reference) {
  if (typeof reference !== 'string' || reference.length < 8 || reference.length > 200) {
    throw new Error('Invalid Paystack reference.')
  }

  const response = await fetch(
    `${API_URL}/transaction/verify/${encodeURIComponent(reference)}`,
    {
      headers: { Authorization: `Bearer ${getSecretKey()}` },
      signal: AbortSignal.timeout(15000)
    }
  )
  const data = await readPaystackResponse(response)

  if (data.reference !== reference ||
      !Number.isSafeInteger(data.amount) ||
      typeof data.currency !== 'string' ||
      typeof data.status !== 'string') {
    throw new Error('Paystack returned invalid transaction details.')
  }

  return {
    reference: data.reference,
    amount: data.amount,
    currency: data.currency,
    status: data.status
  }
}

export function verifyWebhookSignature(rawBody, header, secret = process.env.PAYSTACK_WEBHOOK_SECRET) {
  if (!Buffer.isBuffer(rawBody) || typeof header !== 'string' ||
      typeof secret !== 'string' || !secret.startsWith('whsec_')) {
    return false
  }

  const timestamp = header.match(/(?:^|,)\s*t=([^,]+)/)?.[1]
  const signatures = [...header.matchAll(/(?:^|,)\s*v1=([\da-f]{128})(?=,|$)/gi)]
    .map((match) => match[1])
  if (!timestamp || signatures.length === 0) return false

  const expected = createWebhookDigest(timestamp, rawBody, secret)
  const expectedBytes = Buffer.from(expected, 'hex')
  let valid = false
  for (const signature of signatures) {
    const actualBytes = Buffer.from(signature, 'hex')
    const matches = actualBytes.length === expectedBytes.length &&
      timingSafeEqual(actualBytes, expectedBytes)
    valid = matches || valid
  }
  return valid
}

export function createWebhookDigest(timestamp, rawBody, secret) {
  return createHmac('sha512', secret)
    .update(timestamp)
    .update('.')
    .update(rawBody)
    .digest('hex')
}
