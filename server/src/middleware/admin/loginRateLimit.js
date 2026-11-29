const WINDOW_MS = 15 * 60 * 1000
const MAX_ATTEMPTS = 5
const MAX_TRACKED_ADDRESSES = 5000
const attemptsByAddress = new Map()

function pruneExpired(now) {
  for (const [address, bucket] of attemptsByAddress) {
    if (bucket.resetAt <= now) attemptsByAddress.delete(address)
  }
}

export function loginRateLimit(req, res, next) {
  const now = Date.now()
  const address = req.ip || req.socket.remoteAddress || 'unknown'
  let bucket = attemptsByAddress.get(address)
  if (!bucket || bucket.resetAt <= now) {
    if (!bucket && attemptsByAddress.size >= MAX_TRACKED_ADDRESSES) pruneExpired(now)
    if (!bucket && attemptsByAddress.size >= MAX_TRACKED_ADDRESSES) {
      attemptsByAddress.delete(attemptsByAddress.keys().next().value)
    }
    bucket = { count: 0, resetAt: now + WINDOW_MS }
    attemptsByAddress.set(address, bucket)
  }

  if (bucket.count >= MAX_ATTEMPTS) {
    res.set('Retry-After', String(Math.ceil((bucket.resetAt - now) / 1000)))
    return res.status(429).json({ error: 'Too many login attempts. Try again later.' })
  }

  bucket.count += 1
  res.once('finish', () => {
    if (res.statusCode < 400) attemptsByAddress.delete(address)
  })
  return next()
}
