const WINDOW_MS = 15 * 60 * 1000
const MAX_ATTEMPTS_PER_ADDRESS = 5
const MAX_ATTEMPTS_PER_ACCOUNT = 10
const MAX_TRACKED_KEYS = 5000
const buckets = new Map()

function pruneExpired(now) {
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key)
  }
}

function getBucket(key, now) {
  let bucket = buckets.get(key)
  if (!bucket || bucket.resetAt <= now) {
    if (!bucket && buckets.size >= MAX_TRACKED_KEYS) pruneExpired(now)
    if (!bucket && buckets.size >= MAX_TRACKED_KEYS) {
      buckets.delete(buckets.keys().next().value)
    }
    bucket = { count: 0, resetAt: now + WINDOW_MS }
    buckets.set(key, bucket)
  }
  return bucket
}

// Limits attempts per IP address AND per account email, so an attacker rotating
// IP addresses still cannot brute-force one admin password.
export function loginRateLimit(req, res, next) {
  const now = Date.now()
  const address = req.ip || req.socket?.remoteAddress || 'unknown'
  const email = typeof req.body?.email === 'string'
    ? req.body.email.trim().toLowerCase().slice(0, 254)
    : ''

  const limits = [{ key: `ip:${address}`, max: MAX_ATTEMPTS_PER_ADDRESS }]
  if (email) limits.push({ key: `account:${email}`, max: MAX_ATTEMPTS_PER_ACCOUNT })
  const entries = limits.map(({ key, max }) => ({ key, max, bucket: getBucket(key, now) }))

  const blocked = entries.find(({ bucket, max }) => bucket.count >= max)
  if (blocked) {
    res.set('Retry-After', String(Math.ceil((blocked.bucket.resetAt - now) / 1000)))
    return res.status(429).json({ error: 'Too many login attempts. Try again later.' })
  }

  for (const { bucket } of entries) bucket.count += 1
  res.once('finish', () => {
    if (res.statusCode < 400) {
      for (const { key } of entries) buckets.delete(key)
    }
  })
  return next()
}
