import assert from 'node:assert/strict'
import test from 'node:test'
import {
  ADMIN_SESSION_COOKIE,
  hashSessionToken,
  readSessionToken
} from '../src/services/adminSessions.js'
import { loginRateLimit } from '../src/middleware/admin/loginRateLimit.js'
import { requireAdminOrigin } from '../src/middleware/admin/requireAdminOrigin.js'
import { requireAdmin } from '../src/middleware/admin/requireAdmin.js'

function responseStub() {
  return {
    statusCode: 200,
    headers: {},
    status(code) {
      this.statusCode = code
      return this
    },
    json(body) {
      this.body = body
      return this
    },
    set(name, value) {
      this.headers[name] = value
      return this
    },
    once() {}
  }
}

test('session tokens are hashed and only valid cookie values are read', () => {
  const token = 'a'.repeat(43)
  const hash = hashSessionToken(token)
  assert.notEqual(hash, token)
  assert.match(hash, /^[a-f0-9]{64}$/)
  assert.equal(readSessionToken({
    get: () => `other=ignored; ${ADMIN_SESSION_COOKIE}=${token}`
  }), token)
  assert.equal(readSessionToken({
    get: () => `${ADMIN_SESSION_COOKIE}=invalid`
  }), null)
})

test('admin state-changing requests require the configured admin origin', () => {
  const originalAdminUrl = process.env.ADMIN_URL
  process.env.ADMIN_URL = 'https://admin.example.com/'
  try {
    const rejected = responseStub()
    let called = false
    requireAdminOrigin({ method: 'PUT', get: () => 'https://attacker.example' }, rejected, () => {
      called = true
    })
    assert.equal(called, false)
    assert.equal(rejected.statusCode, 400)

    const accepted = responseStub()
    requireAdminOrigin({ method: 'POST', get: () => 'https://admin.example.com' }, accepted, () => {
      called = true
    })
    assert.equal(called, true)
  } finally {
    if (originalAdminUrl === undefined) delete process.env.ADMIN_URL
    else process.env.ADMIN_URL = originalAdminUrl
  }
})

test('login rate limit returns 429 after five attempts from the same address', () => {
  const address = `test-${Date.now()}`
  let passed = 0
  for (let count = 0; count < 5; count += 1) {
    const res = responseStub()
    loginRateLimit({ ip: address }, res, () => { passed += 1 })
    assert.equal(res.statusCode, 200)
  }
  const rejected = responseStub()
  loginRateLimit({ ip: address }, rejected, () => { passed += 1 })
  assert.equal(passed, 5)
  assert.equal(rejected.statusCode, 429)
  assert.ok(Number(rejected.headers['Retry-After']) > 0)
})

test('admin middleware rejects requests without a session cookie', async () => {
  const res = responseStub()
  res.clearCookie = () => res
  await requireAdmin({ get: () => '' }, res, () => assert.fail('must not authenticate'))
  assert.equal(res.statusCode, 401)
  assert.deepEqual(res.body, { error: 'Authentication required.' })
})
