const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

function getAdminOrigin() {
  const configuredUrl = process.env.ADMIN_URL ||
    (process.env.NODE_ENV === 'production' ? '' : 'http://localhost:5174')
  if (!configuredUrl) return null
  try {
    return new URL(configuredUrl).origin
  } catch {
    return null
  }
}

export function requireAdminOrigin(req, res, next) {
  if (!STATE_CHANGING_METHODS.has(req.method)) return next()
  const origin = req.get('Origin')
  if (!origin || origin !== getAdminOrigin()) {
    return res.status(400).json({ error: 'Invalid request origin.' })
  }
  return next()
}
