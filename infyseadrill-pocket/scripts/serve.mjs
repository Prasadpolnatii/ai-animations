// Live preview: http://localhost:5173/?play&w=1280
import http from 'node:http'
import path from 'node:path'
import { existsSync, readFileSync } from 'node:fs'
import { page } from './page.mjs'
const root = path.resolve(import.meta.dirname, '..')
http.createServer((req, res) => {
  const p = req.url.split('?')[0]; if (p === '/') return res.writeHead(200, { 'content-type': 'text/html' }).end(page)
  const f = p === '/main.js' ? `${root}/dist/main.js` : p.startsWith('/fonts/') ? `${root}/node_modules/@fontsource/${path.normalize(p.slice(7))}` : ''
  if (!f || !existsSync(f)) return res.writeHead(404).end(); res.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : 'font/woff2' }).end(readFileSync(f))
}).listen(5173, '127.0.0.1', () => console.log('http://localhost:5173/?play&w=1280'))
