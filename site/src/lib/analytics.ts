/**
 * Visit logging. Every page load is a session. Visitors are anonymous (a random id kept in
 * localStorage) unless they ask for a visitor pass, in which case their name rides along.
 * Events are batched and sent to VITE_COLLECT_URL (api/collect on Vercel). Without that env
 * var nothing leaves the browser; the in-page report still works from `local`.
 */
import { createStore } from './util'

const VID = 'hh_vid'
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
export const sessionId = uuid()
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

export const optOutStore = createStore<boolean>(safeGet(OPT) === '1')
optOutStore.sub(() => safeSet(OPT, optOutStore.get() ? '1' : null))

export const local = {
  clicks: [] as { x: number; y: number }[],
  cta: 0,
  maxDepth: 0,
  sections: new Map<string, number>(),
  apps: new Set<string>(),
  events: 0,
}

let buf: any[] = []
const URL_ = (import.meta as any).env?.VITE_COLLECT_URL as string | undefined

export function track(type: string, data: Record<string, unknown> = {}) {
  local.events++
  if (optOutStore.get()) return
  buf.push({ type, t: Date.now() - t0, ...data })
  if (buf.length >= 40) flush()
}

export function flush(final = false) {
  if (!buf.length) return
  if (!URL_ || optOutStore.get()) {
    buf = []
    return
  }
  const pass = passStore.get()
  const body = JSON.stringify({ visitorId, sessionId, visitor: pass ? { name: pass.name, org: pass.org || null, no: pass.no } : null, events: buf })
  buf = []
  if (final && navigator.sendBeacon) navigator.sendBeacon(URL_, new Blob([body], { type: 'application/json' }))
  else fetch(URL_, { method: 'POST', body, headers: { 'Content-Type': 'application/json' }, keepalive: true }).catch(() => {})
}

function describe(el: Element | null): string {
  if (!el) return ''
  const c = el.closest('[data-cta],button,a,[data-track]') as HTMLElement | null
  if (!c) return el.tagName.toLowerCase()
  return (c.dataset.cta || c.dataset.track || c.getAttribute('aria-label') || c.textContent || c.tagName).trim().slice(0, 60)
}

let started = false
export function initTracking() {
  if (started) return
  started = true
  track('page_view', {
    ref: document.referrer || null,
    path: location.pathname + location.search,
    ua: navigator.userAgent,
    lang: navigator.language,
    tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
    screen: `${screen.width}x${screen.height}`,
    viewport: `${innerWidth}x${innerHeight}`,
    returning: !!safeGet('hh_seen'),
  })
  safeSet('hh_seen', '1')

  document.addEventListener(
    'click',
    e => {
      local.clicks.push({ x: e.clientX / innerWidth, y: e.clientY / innerHeight })
      const t = e.target as Element
      if (t.closest('[data-cta]')) local.cta++
      track('click', { x: Math.round((e.clientX / innerWidth) * 1000) / 1000, y: Math.round(((e.clientY + scrollY) / document.documentElement.scrollHeight) * 1000) / 1000, on: describe(t) })
    },
    true,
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

  const inView = new Set<Element>()
  const io = new IntersectionObserver(es => es.forEach(e => (e.intersectionRatio > 0.25 ? inView.add(e.target) : inView.delete(e.target))), { threshold: [0, 0.25, 0.5] })
  const watchSections = () => document.querySelectorAll('main > section[id]').forEach(s => io.observe(s))
  watchSections()
  setTimeout(watchSections, 1500)
  setInterval(() => {
    if (document.hidden) return
    inView.forEach(s => local.sections.set(s.id, (local.sections.get(s.id) || 0) + 1))
  }, 1000)

  setInterval(() => flush(), 10000)
  const end = () => {
    track('session_end', { secs: Math.round((Date.now() - t0) / 1000), depth: Math.round(local.maxDepth * 100), sections: Object.fromEntries(local.sections), apps: [...local.apps] })
    flush(true)
  }
  addEventListener('pagehide', end)
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flush(true))
}

export function issuePass(name: string, org?: string) {
  const no = String((parseInt(visitorId.replace(/-/g, '').slice(0, 6), 16) % 9000) + 1000)
  const pass: Pass = { name: name.trim().slice(0, 40), org: org?.trim().slice(0, 60) || undefined, no, issued: new Date().toISOString() }
  passStore.set(() => pass)
  track('pass_issued', { name: pass.name, org: pass.org || null, no })
  return pass
}
