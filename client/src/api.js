const defaultApiUrl = import.meta.env.DEV ? 'http://localhost:3000/api' : '/api'
const API_BASE_URL = (import.meta.env.VITE_API_URL || defaultApiUrl).replace(/\/+$/, '')

const REQUEST_TIMEOUT_MS = 20000

async function request(path, { method = 'GET', body, signal } = {}) {
  const controller = new AbortController()
  let timedOut = false
  const timer = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, REQUEST_TIMEOUT_MS)
  const abortFromCaller = () => controller.abort()
  if (signal) {
    if (signal.aborted) controller.abort()
    else signal.addEventListener('abort', abortFromCaller, { once: true })
  }

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      signal: controller.signal,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body)
    })

    let data = null
    try {
      data = await response.json()
    } catch {
      // Non-JSON body (for example a proxy error page).
    }

    if (!response.ok) {
      throw new Error(typeof data?.error === 'string'
        ? data.error
        : response.status === 429
          ? 'Too many requests. Please wait a moment and try again.'
          : `Request failed (${response.status})`)
    }
    if (data === null) throw new Error('The server returned an unexpected response.')
    return data
  } catch (error) {
    if (timedOut) throw new Error('The request timed out. Please check your connection and try again.')
    throw error
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', abortFromCaller)
  }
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
      typeof result.retryToken !== 'string' || typeof result.payment?.action !== 'string' ||
      !result.payment.fields || typeof result.payment.fields !== 'object') {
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

export async function getOrderSummary(orderNumber, reference, signal) {
  const result = await request(
    `/payments/summary/${encodeURIComponent(orderNumber)}/${encodeURIComponent(reference)}`,
    { signal }
  )
  const validItems = Array.isArray(result?.items) && result.items.every((item) =>
    item && typeof item.productId === 'string' && typeof item.name === 'string' &&
    typeof item.size === 'string' && Number.isInteger(item.quantity) &&
    Number.isSafeInteger(item.unitPrice) && Number.isSafeInteger(item.lineTotal) &&
    (item.image === null || typeof item.image === 'string')
  )
  if (!result || typeof result.orderNumber !== 'string' ||
      typeof result.deliveryName !== 'string' ||
      !Number.isSafeInteger(result.subtotal) || !Number.isSafeInteger(result.deliveryFee) ||
      !Number.isSafeInteger(result.total) || !validItems) {
    throw new Error('The order summary API returned an invalid response.')
  }
  return result
}

export async function startPaymentRetry(token) {
  const result = await request(`/payments/retry/${encodeURIComponent(token)}`, { method: 'POST' })
  if (!result || typeof result.orderNumber !== 'string' ||
      typeof result.retryToken !== 'string' || typeof result.payment?.action !== 'string' ||
      !result.payment.fields || typeof result.payment.fields !== 'object') {
    throw new Error('The payment API returned an invalid retry response.')
  }
  return result
}
