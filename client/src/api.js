const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000/api').replace(/\/+$/, '')

async function request(path, { method = 'GET', body, signal } = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    signal,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body)
  })
  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`)
  }

  return data
}

export async function getProducts(signal) {
  const products = await request('/products', { signal })
  if (!Array.isArray(products)) throw new Error('The products API returned an invalid response.')
  return products
}

export async function getDeliveryOptions(signal) {
  const options = await request('/delivery', { signal })
  if (!Array.isArray(options)) throw new Error('The delivery API returned an invalid response.')
  return options
}

export async function createOrder(order) {
  const result = await request('/orders', { method: 'POST', body: order })
  if (!result || typeof result.orderNumber !== 'string' || typeof result.total !== 'number' ||
      typeof result.retryToken !== 'string' ||
      typeof result.payment?.authorizationUrl !== 'string') {
    throw new Error('The orders API returned an invalid response.')
  }
  return result
}

export async function verifyPayment(reference, signal) {
  const result = await request(`/payments/verify/${encodeURIComponent(reference)}`, { signal })
  if (!result || typeof result.status !== 'string' || typeof result.orderNumber !== 'string') {
    throw new Error('The payment API returned an invalid response.')
  }
  return result
}

export async function startPaymentRetry(token) {
  const result = await request(`/payments/retry/${encodeURIComponent(token)}`, { method: 'POST' })
  if (!result || typeof result.orderNumber !== 'string' ||
      typeof result.authorizationUrl !== 'string') {
    throw new Error('The payment API returned an invalid retry response.')
  }
  return result
}
