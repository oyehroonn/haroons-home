/**
 * Site X-ray: fetch one public web page and describe it like an analyst would.
 * No browser, no JavaScript execution. Everything comes from the HTML and the response headers.
 * The fetch is guarded against being pointed at this server's own network.
 */
import { lookup } from 'node:dns/promises'
import { isIP } from 'node:net'

const USER_AGENT = 'Mozilla/5.0 (compatible; haroons-home-xray/1.0; +https://haroonajmal.com/)'
const MAX_BYTES = 2 * 1024 * 1024
const TIMEOUT_MS = 12000
const MAX_REDIRECTS = 4

const STOP_WORDS = new Set(
  (
    'a an and are as at be but by for from has have he her his i if in into is it its of on or our so that the their them there these they this to was we were what which who will with you your not can all more one up out about than then when just also their my me us them any some such no nor only own same too very s t do does did how why where been being had having would could should may might must shall new get got like over under again further here'
  ).split(' '),
)

// A small sentiment lexicon in the AFINN style: word → score from -4 to +4.
const SENTIMENT = {
  amazing: 4, awesome: 4, best: 3, brilliant: 4, excellent: 3, fantastic: 4, great: 3, love: 3, loved: 3, outstanding: 4, perfect: 3, superb: 4, wonderful: 4,
  good: 2, happy: 3, helpful: 2, improve: 2, improved: 2, innovative: 2, joy: 3, nice: 2, positive: 2, recommend: 2, reliable: 2, success: 2, successful: 3, support: 2, trust: 2, trusted: 3, win: 3, winning: 3,
  benefit: 2, better: 2, clean: 2, easy: 2, fast: 2, free: 1, gain: 2, growth: 2, quality: 2, safe: 2, secure: 2, simple: 1, smart: 1, strong: 2, value: 1,
  bad: -3, broken: -2, bug: -2, bugs: -2, cancel: -1, complaint: -2, crash: -3, crisis: -3, danger: -2, dangerous: -2, dead: -3, delay: -1, delayed: -2, difficult: -1, disappointed: -2, disaster: -3, error: -2, errors: -2, fail: -2, failed: -2, failure: -2, fraud: -4, hate: -3, horrible: -3, loss: -3, lost: -3, poor: -2, problem: -2, problems: -2, risk: -2, risks: -2, sad: -2, scam: -4, slow: -2, terrible: -3, threat: -2, ugly: -3, unsafe: -2, warning: -2, worse: -3, worst: -3, wrong: -2,
  attack: -1, breach: -3, bankrupt: -3, cheap: -1, cheat: -3, debt: -2, decline: -2, fear: -2, fine: 1, kill: -3, late: -1, limited: -1, pain: -2, panic: -3, penalty: -2, protest: -2, rejected: -2, stuck: -2, suspicious: -2, toxic: -3, waste: -2, weak: -2,
}

// Things that give a site's stack away, found in script URLs, markup and headers.
const TECH_HINTS = [
  ['React', /react(-dom)?(\.production)?(\.min)?\.js|data-reactroot|__NEXT_DATA__|_next\/static/i],
  ['Next.js', /__NEXT_DATA__|_next\/static|x-powered-by: next/i],
  ['Vue', /vue(\.runtime)?(\.min)?\.js|data-v-[0-9a-f]{8}|__NUXT__/i],
  ['Nuxt', /__NUXT__|_nuxt\//i],
  ['Angular', /ng-version=|angular(\.min)?\.js/i],
  ['Svelte', /svelte-[0-9a-z]{6}|__svelte/i],
  ['Gatsby', /___gatsby|gatsby-/i],
  ['Vite', /\/assets\/index-[0-9a-z_-]{6,}\.js|@vite\//i],
  ['WordPress', /wp-content\/|wp-includes\/|wp-json/i],
  ['Shopify', /cdn\.shopify\.com|shopify\.com\/s\/files/i],
  ['Squarespace', /squarespace\.com|static1\.squarespace/i],
  ['Wix', /wix\.com|wixstatic\.com|_wix/i],
  ['Webflow', /webflow\.com|data-wf-page/i],
  ['Drupal', /drupal\.js|\/sites\/default\/files/i],
  ['HubSpot', /hs-scripts\.com|hubspot\.com/i],
  ['jQuery', /jquery([.-][0-9.]+)?(\.min)?\.js/i],
  ['Bootstrap', /bootstrap(\.min)?\.(css|js)/i],
  ['Tailwind CSS', /tailwindcss|tw-[a-z]/i],
  ['Google Analytics', /google-analytics\.com|googletagmanager\.com\/gtag|gtag\(/i],
  ['Google Tag Manager', /googletagmanager\.com\/gtm/i],
  ['Facebook Pixel', /connect\.facebook\.net|fbq\(/i],
  ['Hotjar', /hotjar\.com/i],
  ['Segment', /cdn\.segment\.com/i],
  ['Plausible', /plausible\.io/i],
  ['Intercom', /intercom(cdn)?\.(io|com)/i],
  ['Stripe', /js\.stripe\.com/i],
  ['Cloudflare', /cloudflare|cf-ray|__cf_bm|cdn-cgi/i],
  ['Vercel', /x-vercel-id|vercel\.app/i],
  ['Netlify', /x-nf-request-id|netlify/i],
  ['AWS', /amazonaws\.com|x-amz-/i],
  ['Google Fonts', /fonts\.googleapis\.com/i],
  ['YouTube embed', /youtube\.com\/embed|youtube-nocookie/i],
  ['reCAPTCHA', /recaptcha/i],
]

const SECURITY_HEADERS = [
  ['strict-transport-security', 'HSTS'],
  ['content-security-policy', 'Content Security Policy'],
  ['x-content-type-options', 'X-Content-Type-Options'],
  ['x-frame-options', 'X-Frame-Options'],
  ['referrer-policy', 'Referrer-Policy'],
  ['permissions-policy', 'Permissions-Policy'],
]

/** True for addresses a public website should never resolve to. */
function isPrivateAddress(address) {
  if (isIP(address) === 4) {
    const [a, b] = address.split('.').map(Number)
    return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224
  }
  const lower = address.toLowerCase()
  if (lower === '::1' || lower === '::' || lower.startsWith('fe80') || lower.startsWith('fc') || lower.startsWith('fd')) return true
  if (lower.startsWith('::ffff:')) return isPrivateAddress(lower.slice(7))
  return false
}

/** Parses and checks a user-supplied URL. Returns a URL object or throws with a message for the user. */
async function checkTarget(input) {
  let url
  try {
    url = new URL(/^https?:\/\//i.test(input) ? input : 'https://' + input)
  } catch {
    throw new Error('That is not a web address.')
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error('Only http and https pages.')
  if (url.username || url.password) throw new Error('Addresses with credentials are not allowed.')
  if (url.port && url.port !== '80' && url.port !== '443') throw new Error('Only the standard web ports.')
  const host = url.hostname.toLowerCase()
  if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal') || host.endsWith('.localhost')) throw new Error('That host is not public.')
  const addresses = isIP(host) ? [{ address: host }] : await lookup(host, { all: true }).catch(() => [])
  if (!addresses.length) throw new Error('That host does not resolve.')
  for (const entry of addresses) if (isPrivateAddress(entry.address)) throw new Error('That host is not public.')
  return url
}

/** Reads a response body up to MAX_BYTES and says whether it was cut short. */
async function readLimited(response) {
  const reader = response.body.getReader()
  const chunks = []
  let size = 0
  let truncated = false
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.length
    if (size > MAX_BYTES) {
      truncated = true
      chunks.push(value.subarray(0, value.length - (size - MAX_BYTES)))
      reader.cancel().catch(() => {})
      break
    }
    chunks.push(value)
  }
  return { buffer: Buffer.concat(chunks), truncated }
}

/** GETs the page, following a few redirects by hand so every hop is checked. */
async function fetchPage(startUrl) {
  let url = startUrl
  const hops = []
  const started = performance.now()
  for (let i = 0; i <= MAX_REDIRECTS; i++) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
    let response
    try {
      response = await fetch(url, {
        redirect: 'manual',
        signal: controller.signal,
        headers: { 'User-Agent': USER_AGENT, Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.5', 'Accept-Language': 'en' },
      })
    } catch (err) {
      clearTimeout(timer)
      throw new Error(err.name === 'AbortError' ? 'The site took too long to answer.' : 'Could not reach the site.')
    }
    if (response.status >= 300 && response.status < 400 && response.headers.get('location')) {
      clearTimeout(timer)
      response.body?.cancel().catch(() => {})
      hops.push({ url: url.href, status: response.status })
      url = await checkTarget(new URL(response.headers.get('location'), url).href)
      continue
    }
    const firstByteMs = Math.round(performance.now() - started)
    const { buffer, truncated } = await readLimited(response)
    clearTimeout(timer)
    return { url, response, buffer, truncated, hops, firstByteMs, totalMs: Math.round(performance.now() - started) }
  }
  throw new Error('Too many redirects.')
}

function decodeEntities(text) {
  return text
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(+code))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
}

function stripTags(html) {
  return decodeEntities(html.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()
}

function metaContent(html, name) {
  const pattern = new RegExp(`<meta[^>]+(?:name|property)=["']${name}["'][^>]*>`, 'i')
  const tag = html.match(pattern)
  if (!tag) return null
  const content = tag[0].match(/content=["']([^"']*)["']/i)
  return content ? decodeEntities(content[1]).trim() : null
}

function allMatches(html, pattern) {
  const out = []
  let match
  while ((match = pattern.exec(html))) out.push(match)
  return out
}

/** Counts syllables roughly, enough for a readability score. */
function syllables(word) {
  const w = word.toLowerCase().replace(/[^a-z]/g, '')
  if (w.length <= 3) return 1
  const groups = w.replace(/e$/, '').match(/[aeiouy]+/g)
  return Math.max(1, groups ? groups.length : 1)
}

function readability(text) {
  const sentences = text.split(/[.!?]+(\s|$)/).filter(s => s.trim().length > 2)
  const words = text.match(/[A-Za-z][A-Za-z'-]*/g) || []
  if (words.length < 30) return { flesch: null, sentences: sentences.length, wordsPerSentence: null, grade: null }
  const syllableCount = words.reduce((sum, word) => sum + syllables(word), 0)
  const wordsPerSentence = words.length / Math.max(1, sentences.length)
  const flesch = 206.835 - 1.015 * wordsPerSentence - 84.6 * (syllableCount / words.length)
  const grade = 0.39 * wordsPerSentence + 11.8 * (syllableCount / words.length) - 15.59
  return { flesch: Math.round(Math.max(0, Math.min(100, flesch))), sentences: sentences.length, wordsPerSentence: +wordsPerSentence.toFixed(1), grade: Math.round(grade) }
}

function keywords(words) {
  const counts = new Map()
  const pairs = new Map()
  let previous = null
  for (const raw of words) {
    const word = raw.toLowerCase()
    const keep = word.length > 2 && !STOP_WORDS.has(word) && !/^\d+$/.test(word)
    if (keep) {
      counts.set(word, (counts.get(word) || 0) + 1)
      if (previous) pairs.set(previous + ' ' + word, (pairs.get(previous + ' ' + word) || 0) + 1)
    }
    previous = keep ? word : null
  }
  const top = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([word, n]) => ({ word, n }))
  const topPairs = [...pairs].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([word, n]) => ({ word, n }))
  return { top, pairs: topPairs }
}

function sentiment(words) {
  let score = 0
  let hits = 0
  const positive = new Map()
  const negative = new Map()
  for (const raw of words) {
    const word = raw.toLowerCase()
    const value = SENTIMENT[word]
    if (!value) continue
    score += value
    hits++
    const bucket = value > 0 ? positive : negative
    bucket.set(word, (bucket.get(word) || 0) + 1)
  }
  const topOf = map => [...map].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([word, n]) => ({ word, n }))
  // normalised to -1..1 by how much of the text carries any sentiment at all
  const tone = hits ? Math.max(-1, Math.min(1, score / (hits * 2.5))) : 0
  return { tone: +tone.toFixed(2), hits, perThousand: words.length ? +((hits / words.length) * 1000).toFixed(1) : 0, positive: topOf(positive), negative: topOf(negative) }
}

function headingOutline(html) {
  const items = allMatches(html, /<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi).map(m => ({ level: +m[1], text: stripTags(m[2]).slice(0, 90) })).filter(h => h.text)
  const counts = [1, 2, 3, 4, 5, 6].map(level => items.filter(h => h.level === level).length)
  return { items: items.slice(0, 40), counts }
}

function linkSummary(html, pageUrl) {
  const hrefs = allMatches(html, /<a\s[^>]*href=["']([^"'#]+)["']/gi).map(m => decodeEntities(m[1]).trim())
  let internal = 0
  let external = 0
  let mailto = 0
  let nofollow = allMatches(html, /<a\s[^>]*rel=["'][^"']*nofollow[^"']*["']/gi).length
  const hosts = new Map()
  for (const href of hrefs) {
    if (href.startsWith('mailto:') || href.startsWith('tel:')) {
      mailto++
      continue
    }
    if (href.startsWith('javascript:')) continue
    try {
      const target = new URL(href, pageUrl)
      if (target.hostname === pageUrl.hostname) internal++
      else {
        external++
        hosts.set(target.hostname, (hosts.get(target.hostname) || 0) + 1)
      }
    } catch {
      // not a usable link
    }
  }
  const topHosts = [...hosts].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([host, n]) => ({ host, n }))
  return { total: hrefs.length, internal, external, mailto, nofollow, topHosts }
}

function imageSummary(html) {
  const tags = allMatches(html, /<img\b[^>]*>/gi).map(m => m[0])
  const withAlt = tags.filter(tag => /\salt=["'][^"']+["']/i.test(tag)).length
  const lazy = tags.filter(tag => /loading=["']lazy["']/i.test(tag)).length
  const modern = tags.filter(tag => /\.(webp|avif)/i.test(tag)).length + allMatches(html, /<source[^>]+type=["']image\/(webp|avif)["']/gi).length
  return { total: tags.length, withAlt, lazy, modern }
}

function structuredData(html) {
  const blocks = allMatches(html, /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)
  const types = new Set()
  for (const block of blocks) {
    try {
      const data = JSON.parse(block[1])
      const walk = node => {
        if (!node || typeof node !== 'object') return
        if (Array.isArray(node)) return node.forEach(walk)
        if (node['@type']) [].concat(node['@type']).forEach(t => types.add(String(t)))
        if (node['@graph']) walk(node['@graph'])
      }
      walk(data)
    } catch {
      types.add('(unparseable block)')
    }
  }
  return { blocks: blocks.length, types: [...types].slice(0, 12) }
}

function detectTech(html, headerText) {
  const haystack = html + '\n' + headerText
  return TECH_HINTS.filter(([, pattern]) => pattern.test(haystack)).map(([name]) => name)
}

function securityReport(headers) {
  const present = SECURITY_HEADERS.map(([key, label]) => ({ label, ok: headers.has(key), value: headers.has(key) ? String(headers.get(key)).slice(0, 120) : null }))
  const score = Math.round((present.filter(h => h.ok).length / SECURITY_HEADERS.length) * 100)
  return { score, headers: present }
}

/** Fetches robots.txt and sitemap.xml heads in parallel; both optional. */
async function crawlFiles(origin) {
  const probe = async path => {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 4000)
    try {
      const response = await fetch(origin + path, { method: 'GET', redirect: 'manual', signal: controller.signal, headers: { 'User-Agent': USER_AGENT } })
      const ok = response.status === 200
      let text = ''
      if (ok) text = (await readLimited(response)).buffer.toString('utf8').slice(0, 20000)
      else response.body?.cancel().catch(() => {})
      return { ok, text }
    } catch {
      return { ok: false, text: '' }
    } finally {
      clearTimeout(timer)
    }
  }
  const [robots, sitemap] = await Promise.all([probe('/robots.txt'), probe('/sitemap.xml')])
  const disallows = robots.ok ? (robots.text.match(/^\s*disallow:/gim) || []).length : 0
  const sitemapUrls = sitemap.ok ? (sitemap.text.match(/<loc>/gi) || []).length : 0
  return { robots: robots.ok, disallows, sitemap: sitemap.ok || /sitemap:/i.test(robots.text), sitemapUrls }
}

/** The whole report for one page. */
export async function xray(input) {
  const target = await checkTarget(String(input || '').trim().slice(0, 2000))
  const page = await fetchPage(target)
  const headers = page.response.headers
  const contentType = headers.get('content-type') || ''
  const html = page.buffer.toString(/charset=iso-8859-1/i.test(contentType) ? 'latin1' : 'utf8')
  const isHtml = /html|xml/i.test(contentType) || /<html/i.test(html.slice(0, 2000))
  const headerText = [...headers].map(([k, v]) => k + ': ' + v).join('\n')

  const bodyHtml = html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<!--[\s\S]*?-->/g, ' ')
  const mainHtml = (bodyHtml.match(/<main[\s\S]*?<\/main>/i) || bodyHtml.match(/<article[\s\S]*?<\/article>/i) || [bodyHtml.replace(/<(nav|header|footer|aside)[\s\S]*?<\/\1>/gi, ' ')])[0]
  const text = stripTags(mainHtml)
  const words = text.match(/[A-Za-z][A-Za-z'-]*/g) || []
  const crawl = await crawlFiles(page.url.origin)

  const title = stripTags((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [, ''])[1]).slice(0, 200)
  const description = metaContent(html, 'description') || metaContent(html, 'og:description')
  const canonical = (html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i) || [, null])[1]
  const lang = (html.match(/<html[^>]+lang=["']([^"']+)["']/i) || [, null])[1]
  const viewport = /<meta[^>]+name=["']viewport["']/i.test(html)
  const scripts = allMatches(html, /<script\b[^>]*src=["']([^"']+)["']/gi).map(m => m[1])
  const inlineScripts = allMatches(html, /<script\b(?![^>]*src=)[^>]*>/gi).length
  const stylesheets = allMatches(html, /<link[^>]+rel=["']stylesheet["']/gi).length
  const scriptHosts = new Set()
  for (const src of scripts) {
    try {
      const host = new URL(src, page.url).hostname
      if (host !== page.url.hostname) scriptHosts.add(host)
    } catch {
      // relative or odd
    }
  }

  const readingTime = Math.max(1, Math.round(words.length / 220))
  const published = metaContent(html, 'article:published_time') || metaContent(html, 'date') || null
  const modified = metaContent(html, 'article:modified_time') || headers.get('last-modified') || null

  return {
    fetched: new Date().toISOString(),
    input: String(input).trim(),
    url: page.url.href,
    hops: page.hops,
    status: page.response.status,
    contentType: contentType.split(';')[0] || null,
    isHtml,
    truncated: page.truncated,
    timing: { firstByteMs: page.firstByteMs, totalMs: page.totalMs },
    size: { bytes: page.buffer.length, encoding: headers.get('content-encoding') || null },
    server: { software: headers.get('server') || null, poweredBy: headers.get('x-powered-by') || null, cache: headers.get('cache-control') || null, cdn: headers.get('cf-ray') ? 'Cloudflare' : headers.get('x-vercel-id') ? 'Vercel' : headers.get('x-nf-request-id') ? 'Netlify' : headers.get('x-amz-cf-id') ? 'CloudFront' : null },
    page: { title, description, canonical, lang, viewport, ogImage: metaContent(html, 'og:image'), robots: metaContent(html, 'robots'), published, modified },
    content: {
      words: words.length,
      readingTime,
      characters: text.length,
      readability: readability(text),
      keywords: keywords(words),
      sentiment: sentiment(words),
      excerpt: text.slice(0, 280),
    },
    headings: headingOutline(bodyHtml),
    links: linkSummary(bodyHtml, page.url),
    images: imageSummary(bodyHtml),
    tech: { detected: detectTech(html, headerText), scripts: scripts.length, inlineScripts, stylesheets, thirdPartyHosts: [...scriptHosts].slice(0, 12) },
    structured: structuredData(html),
    security: securityReport(headers),
    crawl,
  }
}
