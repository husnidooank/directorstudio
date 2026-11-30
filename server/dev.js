// Server API lokal untuk development: node --env-file=.env server/dev.js
// Vite (npm run dev) mem-proxy /api ke sini.
import http from 'node:http'
import { handle } from './router.js'

const port = Number(process.env.API_PORT || 8888)
http.createServer(async (req, res) => {
  const chunks = []
  for await (const c of req) chunks.push(c)
  const body = chunks.length && !['GET', 'HEAD'].includes(req.method) ? Buffer.concat(chunks) : undefined
  const r = await handle(new Request(`http://localhost:${port}${req.url}`, { method: req.method, headers: req.headers, body }))
  const headers = {}
  r.headers.forEach((v, k) => { headers[k] = v })
  if (typeof r.headers.getSetCookie === 'function') headers['set-cookie'] = r.headers.getSetCookie().map((c) => c.replace(/;\s*Secure/i, ''))
  res.writeHead(r.status, headers).end(Buffer.from(await r.arrayBuffer()))
}).listen(port, () => console.log(`API dev di http://localhost:${port}`))
