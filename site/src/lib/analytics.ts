/**
 * Visit logging. A session lasts as long as the tab, so the gate, the tour and the static page
 * count as one visit. Visitors are anonymous (a random id kept in localStorage) unless they put
 * a name on their pass. Events are batched to /api/collect on the home server, read in /terminal.
 * Only positions and labels of what's on the page are recorded, never what anyone types.
 */
import { createStore } from './util'

const VID = 'hh_vid'
const SID = 'hh_sid'
const OPT = 'hh_optout'
const PASS = 'hh_pass'

function safeGet(k: string) {
  try {
    return localStorage.getItem(k)
  } catch {
    return null
  }
}
function safeSet(k: string, v: string | null) {
  try {
    v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v)
  } catch {
    /* private mode */
  }
}
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36))

export const visitorId = (() => {
  let v = safeGet(VID)
  if (!v) {
    v = uuid()
    safeSet(VID, v)
  }
  return v
})()
export const sessionId = (() => {
  try {
    const s = sessionStorage.getItem(SID) || uuid()
    sessionStorage.setItem(SID, s)
    return s
  } catch {
    return uuid()
  }
})()
export const t0 = Date.now()

export type Pass = { name: string; org?: string; no: string; issued: string }
export const passStore = createStore<Pass | null>((() => {
  try {
    return JSON.parse(safeGet(PASS) || 'null')
  } catch {
    return null
  }
})())
passStore.sub(() => safeSet(PASS, passStore.get() ? JSON.stringify(passStore.get()) : null))

export const optOutStore = createStore<boolean>(safeGet(OPT) === '1' || !!(navigator as any).globalPrivacyControl)
optOutStore.sub(() => safeSet(OPT, optOutStore.get() ? '1' : null))

export const local = {
  cta: 0,
  maxDepth: 0,
  sections: new Map<string, number>(),
  apps: new Set<string>(),
  events: 0,
}

let buf: any[] = []
const URL_ = ((import.meta as any).env?.VITE_COLLECT_URL as string | undefined) ?? '/api/collect'

export function track(type: string, data: Record<string, unknown> = {}) {
  local.events++
  if (optOutStore.get()) return
  buf.push({ type, ts: Date.now(), ...data })
  if (buf.length >= 40) flush()
}

let current: string | null = null

export function flush(final = false) {
  drainAttention()
  if (!buf.length) return
  if (!URL_ || optOutStore.get()) {
    buf = []
    return
  }
  const pass = passStore.get()
  const body = JSON.stringify({ visitorId, sessionId, sent: Date.now(), section: current, visitor: pass ? { name: pass.name, org: pass.org || null, no: pass.no } : null, events: buf })
  buf = []
  if (final && navigator.sendBeacon) navigator.sendBeacon(URL_, new Blob([body], { type: 'application/json' }))
  else fetch(URL_, { method: 'POST', body, headers: { 'Content-Type': 'application/json' }, keepalive: true }).catch(() => {})
}

const INTERACTIVE = 'a,button,input,select,textarea,label,summary,canvas,video,[role=button],[data-cta],[data-track]'
const sectionOf = (el: Element | null) => (el?.closest('[data-section],main > section[id]') as HTMLElement | null)

function describe(el: Element | null): string {
  if (!el) return ''
  const c = el.closest('[data-cta],button,a,[data-track]') as HTMLElement | null
  if (c) return (c.dataset.cta || c.dataset.track || c.getAttribute('aria-label') || c.textContent || c.tagName).trim().slice(0, 60)
  const box = el.closest('article,li,figure,.card')
  const head = box?.querySelector('h1,h2,h3,h4,b,strong')?.textContent?.trim()
  return (head || sectionName(sectionOf(el)) || el.tagName.toLowerCase()).slice(0, 60)
}
const sectionName = (s: HTMLElement | null) => s?.dataset.section || s?.id || ''

/** Where the cursor rests, cut into a 24×14 grid laid over each section so tall and short screens agree. */
function cell(s: HTMLElement | null, x: number, y: number) {
  if (!s) return null
  const r = s.getBoundingClientRect()
  if (!r.width || !r.height) return null
  return { gx: Math.min(23, Math.max(0, Math.floor(((x - r.left) / r.width) * 24))), gy: Math.min(13, Math.max(0, Math.floor(((y - r.top) / r.height) * 14))) }
}

const attn = { active: 0, sections: {} as Record<string, number>, elements: {} as Record<string, number>, heat: {} as Record<string, number> }
const bump = (o: Record<string, number>, k: string, n: number) => (o[k] = (o[k] || 0) + n)

function drainAttention() {
  if (!attn.active && !Object.keys(attn.sections).length && !Object.keys(attn.elements).length) return
  if (!optOutStore.get()) buf.push({ type: 'attn', ...attn })
  attn.active = 0
  attn.sections = {}
  attn.elements = {}
  attn.heat = {}
}

const io =
  typeof IntersectionObserver === 'undefined'
    ? null
    : new IntersectionObserver(es => es.forEach(e => (e.intersectionRatio > 0.25 ? inView.add(e.target as HTMLElement) : inView.delete(e.target as HTMLElement))), { threshold: [0, 0.25, 0.5] })
const inView = new Set<HTMLElement>()
export const watchSections = () => document.querySelectorAll('main > section[id],[data-section]').forEach(s => io?.observe(s))

const SAMPLE = 400
const IDLE = 30000

let started = false
export function initTracking() {
  if (started) return
  started = true
  track('page_view', {
    ref: document.referrer || null,
    path: location.pathname + location.search,
    lang: navigator.language,
    tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
    screen: `${screen.width}x${screen.height}`,
    viewport: `${innerWidth}x${innerHeight}`,
    returning: !!safeGet('hh_seen'),
    webdriver: !!navigator.webdriver,
  })
  safeSet('hh_seen', '1')

  // a session only counts as a person once a real input event arrives
  let human = false,
    lastInput = 0
  const input = (e: Event) => {
    lastInput = Date.now()
    if (human || !e.isTrusted) return
    human = true
    track('human')
  }
  for (const t of ['pointerdown', 'keydown', 'wheel', 'touchstart']) addEventListener(t, input, { passive: true, capture: true })
  addEventListener('scroll', input, { passive: true })

  const ptr = { x: 0, y: 0, at: 0 }
  addEventListener(
    'pointermove',
    e => {
      input(e)
      if (e.pointerType !== 'mouse') return
      ptr.x = e.clientX
      ptr.y = e.clientY
      ptr.at = Date.now()
    },
    { passive: true },
  )

  const recent: { x: number; y: number; at: number }[] = []
  document.addEventListener(
    'click',
    e => {
      const t = e.target as Element
      if (t.closest('[data-cta]')) local.cta++
      const now = Date.now()
      recent.push({ x: e.clientX, y: e.clientY, at: now })
      while (recent.length > 3) recent.shift()
      const rage = recent.length === 3 && now - recent[0].at < 800 && recent.every(c => Math.hypot(c.x - e.clientX, c.y - e.clientY) < 28)
      const s = sectionOf(t)
      track('click', { on: describe(t), section: sectionName(s), ...cell(s, e.clientX, e.clientY), rage, dead: !t.closest(INTERACTIVE) })
    },
    true,
  )

  document.addEventListener('copy', () => track('copy', { section: current }))
  addEventListener('error', e => track('js_error', { label: String(e.message).slice(0, 80) }))
  addEventListener(
    'load',
    () =>
      setTimeout(() => {
        const n = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
        if (n?.loadEventEnd) track('perf', { ms: Math.round(n.loadEventEnd) })
      }, 0),
    { once: true },
  )

  const marks = new Set<number>()
  addEventListener(
    'scroll',
    () => {
      const d = (scrollY + innerHeight) / document.documentElement.scrollHeight
      local.maxDepth = Math.max(local.maxDepth, d)
      for (const m of [25, 50, 75, 100])
        if (d * 100 >= m - 1 && !marks.has(m)) {
          marks.add(m)
          track('scroll_depth', { pct: m })
        }
    },
    { passive: true },
  )

  watchSections()
  setInterval(() => {
    if (document.hidden) return
    inView.forEach(s => local.sections.set(s.id, (local.sections.get(s.id) || 0) + 1))
    const now = Date.now()
    if (now - lastInput > IDLE) return
    inView.forEach(s => bump(attn.sections, sectionName(s), 1000))
    const middle = sectionName(sectionOf(document.elementFromPoint(innerWidth / 2, innerHeight / 2)))
    if (middle && middle !== current) {
      current = middle
      track('section', { section: middle, label: middle })
    }
  }, 1000)

  // cursor dwell: sampled off a timer so moving the mouse costs nothing per frame
  setInterval(() => {
    if (document.hidden) return
    const now = Date.now()
    if (now - lastInput < IDLE) attn.active += SAMPLE
    if (now - ptr.at > IDLE) return
    const el = document.elementFromPoint(ptr.x, ptr.y)
    if (!el) return
    const s = sectionOf(el),
      c = cell(s, ptr.x, ptr.y)
    bump(attn.elements, describe(el), SAMPLE)
    if (c) bump(attn.heat, `${sectionName(s)}:${c.gx}:${c.gy}`, SAMPLE)
  }, SAMPLE)

  setInterval(() => flush(), 5000)
  const end = () => {
    track('session_end', { secs: Math.round((Date.now() - t0) / 1000), depth: Math.round(local.maxDepth * 100) })
    flush(true)
  }
  addEventListener('pagehide', end)
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flush(true))
}

export function issuePass(name: string, org?: string) {
  const no = String((parseInt(visitorId.replace(/-/g, '').slice(0, 6), 16) % 9000) + 1000)
  const pass: Pass = { name: name.trim().slice(0, 40) || 'Guest', org: org?.trim().slice(0, 60) || undefined, no, issued: new Date().toISOString() }
  passStore.set(() => pass)
  track('pass_issued', { name: pass.name, org: pass.org || null, no })
  return pass
}
