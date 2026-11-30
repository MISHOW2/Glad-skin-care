import assert from 'node:assert/strict'
import test from 'node:test'
import { loginRateLimit } from '../src/middleware/admin/loginRateLimit.js'

function responseStub() {
  return {
    statusCode: 200,
    headers: {},
    status(code) { this.statusCode = code; return this },
    json(body) { this.body = body; return this },
    set(name, value) { this.headers[name] = value; return this },
    once() {}
  }
}

test('locks one account after ten attempts even when the IP address changes', () => {
  const email = `Admin-${Date.now()}@Example.com`
  let passed = 0
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const res = responseStub()
    loginRateLimit({ ip: `10.0.0.${attempt}`, body: { email } }, res, () => { passed += 1 })
    assert.equal(res.statusCode, 200)
  }
  const rejected = responseStub()
  loginRateLimit({ ip: '10.0.1.1', body: { email: email.toLowerCase() } }, rejected, () => { passed += 1 })
  assert.equal(passed, 10)
  assert.equal(rejected.statusCode, 429)
})
