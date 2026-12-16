import { createServer } from 'node:http'

const host = process.env.HOST || '127.0.0.1'
const port = Number(process.env.PORT || 3001)
if (!Number.isInteger(port) || port < 1 || port > 65_535) throw new Error('PORT must be between 1 and 65535.')

const server = createServer({ requestTimeout: 5_000 }, (request, response) => {
  const health = request.method === 'GET' && request.url === '/api/health'
  response.writeHead(health ? 200 : 404, {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  })
  response.end(JSON.stringify(health ? { ok: true, service: 'noise-debt-health' } : { error: 'not_found' }))
})
server.on('error', (error: NodeJS.ErrnoException) => {
  console.error(error.code === 'EADDRINUSE' ? `Health port ${host}:${port} is occupied.` : error.message)
  process.exitCode = 1
})
server.listen(port, host, () => console.info(`Health http://${host}:${port}/api/health`))
