/**
 * Serves the built site and the private terminal from one process, with no dependencies.
 *   node server/index.mjs                  start (see DEPLOY.md for the env vars)
 *   node server/index.mjs --hash-password  turn a password into TERMINAL_PASSWORD_HASH
 */
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { createReadStream, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { dirname, extname, join, normalize, resolve, sep } from 'node:path'
import { createInterface } from 'node:readline/promises'
import { fileURLToPath } from 'node:url'
import { createGzip } from 'node:zlib'
import { promisify } from 'node:util'
import { openDb } from './db.mjs'
import { openStudio } from './studio.mjs'
import { xray } from './xray.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const env = process.env
const PORT = +(env.PORT || 8787)
const DIST = resolve(env.DIST_DIR || join(here, '..', 'dist'))
const DB_FILE = env.DB_FILE || join(here, '..', 'data', 'analytics.db')
const UPLOAD_DIR = resolve(env.UPLOAD_DIR || join(dirname(DB_FILE), 'uploads'))
const RETENTION_DAYS = +(env.RETENTION_DAYS || 365)
const TRUST_PROXY = env.TRUST_PROXY === '1'
// Compose expands doubled dollar signs. Node's --env-file reads them literally.
const PASSWORD_HASH = (env.TERMINAL_PASSWORD_HASH || '').replaceAll('$$', '$')
const LOGIN_TTL = 12 * 3600 * 1000
const COOKIE = 'hh_term'
const AUTHOR_COOKIE = 'hh_endorser'
const secureFlag = req => env.COOKIE_SECURE === '1' || req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''
const hashPw = promisify(scrypt)

if (process.argv.includes('--hash-password')) {
  const rl = createInterface({ input: process.stdin, output: process.stderr })
  const pw = (await rl.question('Password: ')).trim()
  rl.close()
  if (pw.length < 12) {
    console.error('Use at least 12 characters.')
    process.exit(1)
  }
  const salt = randomBytes(16)
  console.log(`TERMINAL_PASSWORD_HASH=scrypt$${salt.toString('hex')}$${(await hashPw(pw, salt, 64)).toString('hex')}`)
  process.exit(0)
}

const db = openDb(DB_FILE)
const studio = openStudio(DB_FILE, UPLOAD_DIR)
db.prune(RETENTION_DAYS)
setInterval(() => db.prune(RETENTION_DAYS), 6 * 3600 * 1000).unref()

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.md': 'text/markdown; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4', '.pdf': 'application/pdf', '.wasm': 'application/wasm', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary' }
const GZIP = /^(text\/|application\/(json|xml)|image\/svg)/

const clientIp = req => (TRUST_PROXY && String(req.headers['x-forwarded-for'] || '').split(',')[0].trim()) || req.socket.remoteAddress || '?'
const cookies = req => Object.fromEntries(String(req.headers.cookie || '').split(/;\s*/).map(c => c.split('=').map(decodeURIComponent)).filter(c => c.length === 2))
const tokenHash = t => createHash('sha256').update(t).digest('hex')
const authed = req => {
  const t = cookies(req)[COOKIE]
  return !!t && db.hasToken(tokenHash(t))
}

function json(res, status, body, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers })
  res.end(body === undefined ? '' : JSON.stringify(body))
}

function readBody(req, max = 65536) {
  return new Promise((ok, fail) => {
    const parts = []
    let size = 0
    req.on('data', d => {
      size += d.length
      if (size > max) {
        fail(new Error('too large'))
        req.destroy()
      } else parts.push(d)
    })
    req.on('end', () => ok(Buffer.concat(parts).toString('utf8')))
    req.on('error', fail)
  })
}

/** fixed-window counter: returns true once `key` has been hit more than `max` times in `windowMs` */
const windows = new Map()
function limited(key, max, windowMs) {
  const now = Date.now(),
    w = windows.get(key)
  if (!w || w.reset < now) {
    windows.set(key, { n: 1, reset: now + windowMs })
    return false
  }
  return ++w.n > max
}
setInterval(() => {
  const now = Date.now()
  for (const [k, w] of windows) if (w.reset < now) windows.delete(k)
}, 60000).unref()

async function checkPassword(pw) {
  const [scheme, salt, hash] = PASSWORD_HASH.split('$')
  if (scheme !== 'scrypt' || !salt || !hash) return false
  const want = Buffer.from(hash, 'hex')
  const got = await hashPw(String(pw).slice(0, 256), Buffer.from(salt, 'hex'), want.length)
  return timingSafeEqual(got, want)
}

async function login(req, res) {
  if (!PASSWORD_HASH) return json(res, 503, { error: 'TERMINAL_PASSWORD_HASH is not set on the server' })
  const ip = clientIp(req)
  // the global cap holds even if a proxy is misconfigured and every request shares one ip
  if ((windows.get('login:' + ip)?.n || 0) >= 5 || (windows.get('login:all')?.n || 0) >= 30) return json(res, 429, { error: 'Too many attempts. Try again in 15 minutes.' })
  let pw = ''
  try {
    pw = JSON.parse(await readBody(req, 1024)).password
  } catch {
    return json(res, 400, { error: 'bad request' })
  }
  if (!(await checkPassword(pw))) {
    limited('login:' + ip, 5, 900000)
    limited('login:all', 30, 900000)
    return json(res, 401, { error: 'Wrong password.' })
  }
  windows.delete('login:' + ip)
  const token = randomBytes(32).toString('hex')
  db.addToken(tokenHash(token), LOGIN_TTL)
  json(res, 200, { ok: true }, { 'Set-Cookie': `${COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${LOGIN_TTL / 1000}${secureFlag(req)}` })
}

const RANGES = { '24h': 86400000, '7d': 7 * 86400000, '30d': 30 * 86400000, all: 0 }
const range = url => RANGES[url.searchParams.get('range')] ?? RANGES['7d']

async function readJson(req, max) {
  try {
    return JSON.parse(await readBody(req, max))
  } catch {
    return null
  }
}

/* Site X-ray: one page fetched and described. Reports are kept for ten minutes so repeats are free. */
const XRAY_TTL = 10 * 60 * 1000
const xrayCache = new Map()
async function xrayRoute(req, res) {
  if (req.method !== 'POST') return json(res, 405)
  const ip = clientIp(req)
  if (limited('xray:' + ip, 12, 60000) || limited('xray:all', 90, 60000)) return json(res, 429, { error: 'Slow down a little. Try again in a minute.' })
  const body = await readJson(req, 4096)
  const target = String(body?.url || '').trim()
  if (!target) return json(res, 400, { error: 'Give me a web address.' })
  const key = target.toLowerCase()
  const cached = xrayCache.get(key)
  if (cached && cached.at > Date.now() - XRAY_TTL) return json(res, 200, { ...cached.report, cached: true })
  try {
    const report = await xray(target)
    xrayCache.set(key, { at: Date.now(), report })
    if (xrayCache.size > 200) xrayCache.delete(xrayCache.keys().next().value)
    return json(res, 200, report)
  } catch (err) {
    return json(res, 422, { error: err.message || 'Could not read that page.' })
  }
}

// Keep previews separate from /api/studio, which is publicly cacheable.
async function endorsementsRoute(req, res) {
  const cookie = cookies(req)[AUTHOR_COOKIE]
  const author = /^[a-f0-9]{64}$/.test(cookie) ? cookie : null
  if (req.method === 'GET') {
    return json(res, 200, studio.visibleEndorsements(author && tokenHash(author)), {
      'Cache-Control': 'private, no-store', Vary: 'Cookie',
    })
  }
  if (req.method !== 'POST') return json(res, 405)
  if (req.headers['content-type']?.split(';')[0].trim() !== 'application/json') return json(res, 415)
  if (limited('endorse:' + clientIp(req), 5, 600000) || limited('endorse:all', 60, 600000)) {
    return json(res, 429, { error: 'Too many notes. Please try again in 10 minutes.' })
  }
  const token = author || randomBytes(32).toString('hex')
  const note = studio.submitEndorsement(await readJson(req, 12288), tokenHash(token))
  if (note.error) return json(res, 400, note)
  json(res, 201, note, {
    'Set-Cookie': `${AUTHOR_COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/api/endorsements; Max-Age=7776000${secureFlag(req)}`,
  })
}

/* The work board, edited from the terminal. */
async function studioRoute(req, res, route) {
  const parts = route.split('/')
  const kind = parts[1]
  const id = parts[2] ? decodeURIComponent(parts[2]) : null
  const action = parts[3] || null
  const reply = result => (result && result.error ? json(res, 400, result) : json(res, 200, result))
  if (kind === 'endorsements') {
    if (req.method === 'GET' && !id) return json(res, 200, studio.allEndorsements())
    const publish = req.method === 'POST' && action === 'approve'
    const remove = req.method === 'DELETE' && !action
    if (!id || (!publish && !remove)) return json(res, 405)
    const changed = publish ? studio.approveEndorsement(id) : studio.removeEndorsement(id)
    if (!changed) return json(res, 404, { error: 'This note has already been reviewed or removed.' })
    return json(res, 200, { ok: true })
  }
  if (kind === 'notes') {
    if (req.method === 'GET') return json(res, 200, studio.allNotes())
    if (req.method === 'POST' && !id) return reply(studio.addNote((await readJson(req, 16384)) || {}))
    if (req.method === 'PUT' && id) return reply(studio.editNote(id, (await readJson(req, 16384)) || {}))
    if (req.method === 'POST' && id && action === 'move') {
      const body = (await readJson(req, 1024)) || {}
      return reply(studio.moveNote(id, body.place, body.pos))
    }
    if (req.method === 'DELETE' && id) return reply(studio.removeNote(id))
  }
  if (kind === 'photos') {
    if (req.method === 'GET') return json(res, 200, studio.allPhotos())
    if (req.method === 'POST' && !id) {
      const body = await readJson(req, 15 * 1024 * 1024)
      if (!body || typeof body.data !== 'string') return json(res, 400, { error: 'No image in the upload.' })
      return reply(studio.addPhoto(Buffer.from(body.data.replace(/^data:[^,]*,/, ''), 'base64'), body.caption))
    }
    if (req.method === 'PUT' && id) return reply(studio.editPhoto(id, ((await readJson(req, 4096)) || {}).caption))
    if (req.method === 'POST' && id && action === 'move') return reply(studio.movePhoto(id, ((await readJson(req, 1024)) || {}).pos))
    if (req.method === 'DELETE' && id) return reply(studio.removePhoto(id))
  }
  json(res, 404)
}

/* live stream: a snapshot every three seconds to whoever has the terminal open */
const streams = new Set()
let feed = []
const liveData = events => `data: ${JSON.stringify({ active: db.active(), events, pending: studio.pendingCount() })}\n\n`
setInterval(() => {
  if (!streams.size) {
    feed = []
    return
  }
  const msg = liveData(feed)
  feed = []
  for (const s of streams) s.write(msg)
}, 3000).unref()

async function api(req, res, url) {
  const p = url.pathname
  if (p === '/api/collect') {
    if (req.method !== 'POST') return json(res, 405)
    if (limited('collect:' + clientIp(req), 240, 60000)) return json(res, 429)
    // your own browsing never pollutes the numbers: a logged-in terminal cookie drops the batch
    if (authed(req)) {
      req.resume()
      return json(res, 204)
    }
    let body
    try {
      body = JSON.parse(await readBody(req))
    } catch {
      return json(res, 400)
    }
    const ua = String(req.headers['user-agent'] || '')
    const fresh = db.ingest(body, { ua, country: req.headers['cf-ipcountry'] ? String(req.headers['cf-ipcountry']).slice(0, 2) : null })
    if (!fresh) return json(res, 400)
    if (streams.size) feed.push(...fresh)
    return json(res, 204)
  }
  if (p === '/api/login' && req.method === 'POST') return login(req, res)
  if (p === '/api/endorsements') return endorsementsRoute(req, res)
  if (p === '/api/studio' && req.method === 'GET') return json(res, 200, studio.publicView(), { 'Cache-Control': 'public, max-age=60' })
  if (p === '/api/xray') return xrayRoute(req, res)
  if (!p.startsWith('/api/terminal/')) return json(res, 404)
  if (!authed(req)) return json(res, 401, { error: 'unauthorised' })
  // writes must come from the terminal page itself, not from a form on another site
  if (req.method !== 'GET' && req.headers['x-requested-with'] !== 'terminal') return json(res, 403, { error: 'forbidden' })

  const route = p.slice('/api/terminal/'.length)
  if (route === 'logout' && req.method === 'POST') {
    db.dropToken(tokenHash(cookies(req)[COOKIE]))
    return json(res, 200, { ok: true }, { 'Set-Cookie': `${COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0` })
  }
  if (route.startsWith('studio/')) return studioRoute(req, res, route)
  if (req.method !== 'GET') return json(res, 405)
  if (route === 'summary') return json(res, 200, db.summary(range(url)))
  if (route === 'sessions') return json(res, 200, db.sessions(range(url)))
  if (route.startsWith('session/')) {
    const s = db.session(decodeURIComponent(route.slice(8)))
    return s ? json(res, 200, s) : json(res, 404)
  }
  if (route === 'export') return json(res, 200, db.exportAll(range(url)), { 'Content-Disposition': `attachment; filename="haroons-home-${new Date().toISOString().slice(0, 10)}.json"` })
  if (route === 'live') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' })
    res.write(liveData([]))
    streams.add(res)
    req.on('close', () => streams.delete(res))
    return
  }
  json(res, 404)
}

function serveFile(req, res, file, stat, extra = {}) {
  const type = MIME[extname(file).toLowerCase()] || 'application/octet-stream'
  const headers = { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'Cache-Control': file.includes(`${sep}assets${sep}`) ? 'public, max-age=31536000, immutable' : type.startsWith('text/html') ? 'no-cache' : 'public, max-age=300', ...extra }
  const encodes = /\bgzip\b/.test(String(req.headers['accept-encoding'])) && GZIP.test(type)
  if (encodes) {
    res.writeHead(200, { ...headers, 'Content-Encoding': 'gzip', Vary: 'Accept-Encoding' })
    if (req.method === 'HEAD') return res.end()
    return createReadStream(file).pipe(createGzip()).pipe(res)
  }
  headers['Accept-Ranges'] = 'bytes'
  // Safari refuses to play video without byte ranges
  const m = /^bytes=(\d*)-(\d*)$/.exec(String(req.headers.range || ''))
  if (m && (m[1] || m[2])) {
    const start = m[1] ? +m[1] : Math.max(0, stat.size - +m[2]),
      end = m[1] && m[2] ? Math.min(+m[2], stat.size - 1) : stat.size - 1
    if (start > end || start >= stat.size) {
      res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` })
      return res.end()
    }
    res.writeHead(206, { ...headers, 'Content-Length': end - start + 1, 'Content-Range': `bytes ${start}-${end}/${stat.size}` })
    return req.method === 'HEAD' ? res.end() : createReadStream(file, { start, end }).pipe(res)
  }
  res.writeHead(200, { ...headers, 'Content-Length': stat.size })
  if (req.method === 'HEAD') return res.end()
  createReadStream(file).pipe(res)
}

const TERMINAL_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow',
  'X-Frame-Options': 'DENY',
  'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
}

function page(req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405)
    return res.end()
  }
  let path
  try {
    path = decodeURIComponent(url.pathname)
  } catch {
    res.writeHead(400)
    return res.end()
  }
  if (path === '/terminal' || path === '/terminal/' || path === '/terminal.html') {
    const file = join(DIST, 'terminal.html')
    return serveFile(req, res, file, statSync(file), TERMINAL_HEADERS)
  }
  // uploaded photos: the name is generated by us, so anything else is refused outright
  if (path.startsWith('/u/')) {
    const name = path.slice(3)
    if (!/^[0-9a-f]{12}\.(jpg|png|webp|gif)$/.test(name)) {
      res.writeHead(404)
      return res.end()
    }
    const file = join(UPLOAD_DIR, name)
    try {
      return serveFile(req, res, file, statSync(file), { 'Content-Disposition': 'inline', 'Cache-Control': 'public, max-age=86400' })
    } catch {
      res.writeHead(404)
      return res.end()
    }
  }
  const file = normalize(join(DIST, path))
  if (file !== DIST && !file.startsWith(DIST + sep)) {
    res.writeHead(403)
    return res.end()
  }
  let target = file,
    stat = null
  try {
    stat = statSync(target)
    if (stat.isDirectory()) {
      if (!url.pathname.endsWith('/')) {
        res.writeHead(301, { Location: url.pathname + '/' + url.search })
        return res.end()
      }
      target = join(file, 'index.html')
      stat = statSync(target)
    }
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
    return res.end('Not found\n')
  }
  serveFile(req, res, target, stat)
}

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://local')
  try {
    if (url.pathname.startsWith('/api/')) await api(req, res, url)
    else page(req, res, url)
  } catch (err) {
    console.error(err)
    if (!res.headersSent) res.writeHead(500)
    res.end()
  }
}).listen(PORT, env.HOST || undefined, function () {
  console.log(`haroons-home on :${this.address().port}${PASSWORD_HASH ? '' : ' (terminal login disabled: TERMINAL_PASSWORD_HASH is not set)'}`)
})
