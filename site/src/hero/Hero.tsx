import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { passStore } from '../lib/analytics'
import { lensStore } from '../lib/lens'
import { bus } from '../lib/util'
import type { BadgeSpec } from './textures'
import './hero.css'

const Badge3D = lazy(() => import('./Badge3D'))

const STAFF: BadgeSpec = {
  id: 'haroon',
  kind: 'staff',
  surname: 'AJMAL',
  given: 'Haroon',
  role: 'DATA ANALYST',
  photo: '/img/headshot-card.jpg',
  band: { bg: '#18315A', fg: '#D6E6FF', text: 'UNOPS  ·  HAROON AJMAL  ·  DATA  ·  ' },
}

const BIO = [
  'I build forecasting systems at the UN. Right now that’s an early-warning model that flags at-risk tenders across 180+ country offices two stages before they slip. Data Science at UW–Madison.',
  'I take projects from a vague brief to something people use every week: scoped, staffed, shipped and measured. Ten-person teams, directors as stakeholders, deadlines that don’t move.',
  'I co-founded TechRealm during my A Levels. Since then: 8+ AI products, a ten-person team, and a lead engine that converts at 80%.',
]

function Dots() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const cv = ref.current!,
      g = cv.getContext('2d')!,
      host = cv.parentElement!
    let pts: { u: number; v: number; s: number; dx: number; dy: number }[] = []
    let Wd = 0,
      Hd = 0,
      energy = 1,
      raf = 0
    const m = { x: -9999, y: -9999 }
    const GW = 70,
      GH = 88
    const img = new Image()
    img.onload = () => {
      const o = document.createElement('canvas')
      o.width = GW
      o.height = GH
      const c = o.getContext('2d')!
      c.drawImage(img, 0, 0, GW, GH)
      const d = c.getImageData(0, 0, GW, GH).data
      for (let y = 0; y < GH; y++)
        for (let x = 0; x < GW; x++) {
          const i = (y * GW + x) * 4,
            a = d[i + 3] / 255
          if (a < 0.35) continue
          const l = (0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]) / 255
          pts.push({ u: x / GW, v: y / GH, s: Math.min(1, Math.max(0.15, 1.15 - l)), dx: 0, dy: 0 })
        }
      energy = 1
    }
    img.src = '/img/cutout.png'
    const layout = () => {
      const r = host.getBoundingClientRect()
      Wd = r.width
      Hd = r.height
      const dpr = Math.min(2, devicePixelRatio || 1)
      cv.width = Wd * dpr
      cv.height = Hd * dpr
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      energy = 1
    }
    const ro = new ResizeObserver(layout)
    ro.observe(host)
    const mv = (e: PointerEvent) => {
      const r = host.getBoundingClientRect()
      m.x = e.clientX - r.left
      m.y = e.clientY - r.top
      energy = 1
    }
    const lv = () => {
      m.x = m.y = -9999
      energy = 1
    }
    host.addEventListener('pointermove', mv)
    host.addEventListener('pointerleave', lv)
    const tick = () => {
      raf = requestAnimationFrame(tick)
      if (!pts.length || energy < 0.01) return
      energy *= 0.97
      const ph = Math.min(Hd * 0.92, Wd * 1.1),
        pw = (ph * GW) / GH,
        ox = Wd - pw * 0.92,
        oy = Hd - ph,
        cell = pw / GW
      g.clearRect(0, 0, Wd, Hd)
      g.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--fg')
      let moving = false
      for (const p of pts) {
        const hx = ox + p.u * pw,
          hy = oy + p.v * ph,
          dx = hx - m.x,
          dy = hy - m.y,
          d2 = dx * dx + dy * dy
        let tx = 0,
          ty = 0
        if (d2 < 12000) {
          const d = Math.sqrt(d2) || 1,
            f = (1 - d / 110) * 30
          tx = (dx / d) * f
          ty = (dy / d) * f
        }
        p.dx += (tx - p.dx) * 0.16
        p.dy += (ty - p.dy) * 0.16
        if (Math.abs(tx - p.dx) + Math.abs(ty - p.dy) > 0.1) moving = true
        const r = cell * 0.42 * p.s + 0.25
        g.globalAlpha = 0.035 + 0.1 * p.s
        g.fillRect(hx + p.dx - r, hy + p.dy - r, r * 2, r * 2)
      }
      g.globalAlpha = 1
      if (moving) energy = Math.max(energy, 0.3)
    }
    tick()
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      host.removeEventListener('pointermove', mv)
      host.removeEventListener('pointerleave', lv)
    }
  }, [])
  return <canvas ref={ref} className="hero-dots" aria-hidden="true" />
}

export default function Hero() {
  // the badge only simulates and renders while it's on screen
  const badgeBox = useRef<HTMLDivElement>(null)
  const [badgeOn, setBadgeOn] = useState(true)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setBadgeOn(e.isIntersecting), { rootMargin: '120px 0px' })
    io.observe(badgeBox.current!)
    return () => io.disconnect()
  }, [])
  const pass = passStore.use(s => s)
  const lens = lensStore.use(s => s)
  const cards = useMemo<BadgeSpec[]>(() => {
    const list = [STAFF]
    if (pass)
      list.push({
        id: 'visitor',
        kind: 'visitor',
        surname: '',
        given: pass.name,
        org: pass.org,
        role: 'VISITOR',
        no: pass.no,
        issued: new Date(pass.issued).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase(),
        band: { bg: '#FF7A2F', fg: '#1A1D24', text: 'VISITOR  ·  GUEST  ·  ' },
      })
    return list
  }, [pass])

  return (
    <section id="top" className="hero card">
      <div className="hero-l">
        <Dots />
        <div className="hero-copy">
          <h1>
            Built in Lahore.
            <br />
            Trained in Madison.
            <br />
            <em>Deployed in Copenhagen.</em>
          </h1>
          <p className="hero-bio" key={lens}>
            {BIO[lens]}
          </p>
          <div className="ctas">
            <button type="button" className="btn primary" data-cta="Hero · visitor pass" onClick={() => bus.emit('pass:open')}>
              {pass ? 'Your pass is hanging →' : 'Get a visitor pass'}
            </button>
            <a href="#sandbox" className="btn" data-cta="Hero · sandbox">
              Open the sandbox
            </a>
          </div>
        </div>
        <div className="kpis" id="kpis">
          <div className="kpi" data-solid>
            <div className="v">
              12
              <svg width="54" height="22" viewBox="0 0 54 22" aria-hidden="true">
                <g fill="var(--accent-3)">
                  <rect x="0" y="12" width="2.5" height="10" rx="1" />
                  <rect x="6" y="9" width="2.5" height="13" rx="1" />
                  <rect x="12" y="13" width="2.5" height="9" rx="1" />
                  <rect x="18" y="7" width="2.5" height="15" rx="1" />
                  <rect x="24" y="10" width="2.5" height="12" rx="1" />
                  <rect x="30" y="6" width="2.5" height="16" rx="1" />
                </g>
                <g fill="var(--green)">
                  <rect x="36" y="5" width="2.5" height="17" rx="1" />
                  <rect x="42" y="3" width="2.5" height="19" rx="1" />
                  <rect x="48" y="1" width="2.5" height="21" rx="1" />
                </g>
              </svg>
            </div>
            <div className="l">Projects completed</div>
          </div>
          <div className="kpi" data-solid>
            <div className="v">
              8+<span className="chip green" data-fly-chip>shipped</span>
            </div>
            <div className="l">AI products at TechRealm</div>
          </div>
          <div className="kpi" data-solid>
            <div className="v">180+</div>
            <div className="l">UN country offices my models cover</div>
          </div>
        </div>
      </div>
      <div className="hero-r" ref={badgeBox}>
        <Suspense fallback={<div className="badge-loading">Loading badge…</div>}>
          <Badge3D cards={cards} active={badgeOn} />
        </Suspense>
        <div className="hint">
          <kbd>click</kbd>flip<kbd>drag</kbd>swing
        </div>
      </div>
    </section>
  )
}
