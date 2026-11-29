import http from 'node:http'

const port = Number(process.env.WEBHOOK_PROXY_PORT || 3100)
const apiPort = Number(process.env.PORT || 3000)

if (!Number.isInteger(port) || port < 1 || port > 65535 ||
    !Number.isInteger(apiPort) || apiPort < 1 || apiPort > 65535) {
  throw new Error('WEBHOOK_PROXY_PORT and PORT must be valid TCP ports.')
}

const proxy = http.createServer((request, response) => {
  const allowedPaths = ['/api/payments/payfast/itn']
  if (request.method !== 'POST' || !allowedPaths.includes(request.url)) {
    response.writeHead(404, { 'content-type': 'text/plain' })
    response.end('Not found')
    return
  }

  const headers = {
    'content-type': request.headers['content-type'] || 'application/json'
  }
  const upstream = http.request({
    hostname: '127.0.0.1',
    port: apiPort,
    path: request.url,
    method: 'POST',
    headers
  }, (reply) => {
    response.writeHead(reply.statusCode || 502, {
      'content-type': reply.headers['content-type'] || 'text/plain'
    })
    reply.pipe(response)
  })

  upstream.on('error', () => {
    if (!response.headersSent) {
      response.writeHead(502, { 'content-type': 'text/plain' })
    }
    response.end('Local API unavailable')
  })
  request.pipe(upstream)
})

proxy.listen(port, '127.0.0.1', () => {
  console.log(`PayFast ITN-only proxy listening on 127.0.0.1:${port}`)
})
