import { createReadStream, readdirSync, statSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { extname, join, relative } from 'node:path'

const types: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff': 'font/woff', '.woff2': 'font/woff2',
}

export function serveBuild(directory: string, origins: string[]) {
  const files = new Map<string, { path: string; size: number; type: string; hashed: boolean }>()
  for (const entry of readdirSync(directory, { recursive: true, withFileTypes: true })) {
    const type = types[extname(entry.name)]
    if (!entry.isFile() || !type) continue
    const path = join(entry.parentPath, entry.name)
    const url = relative(directory, path).split('/').map(encodeURIComponent).join('/')
    files.set(url === 'index.html' ? '/' : `/${url}`, { path, type, size: statSync(path).size, hashed: url.startsWith('assets/') })
  }
  if (!files.has('/')) throw new Error('Game build missing. Run npm run build first.')
  const sockets = origins.map(origin => origin.replace(/^http/, 'ws')).join(' ')
  const policy = `default-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; connect-src 'self' ${sockets}; img-src 'self' data: blob:; media-src 'self' blob:; worker-src 'self' blob:`
  return (request: IncomingMessage, response: ServerResponse) => {
    const file = request.url && files.get(request.url.split('?')[0])
    if (!file || (request.method !== 'GET' && request.method !== 'HEAD')) return false
    response.writeHead(200, {
      'Content-Type': file.type, 'Content-Length': file.size,
      'Cache-Control': file.hashed ? 'public, max-age=31536000, immutable' : 'no-cache',
      'Content-Security-Policy': policy,
      'Permissions-Policy': 'microphone=(self), camera=(), geolocation=()',
      'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff',
    })
    if (request.method === 'HEAD') response.end()
    else {
      const stream = createReadStream(file.path)
      response.once('close', () => stream.destroy())
      stream.once('error', () => response.destroy())
      stream.pipe(response)
    }
    return true
  }
}
