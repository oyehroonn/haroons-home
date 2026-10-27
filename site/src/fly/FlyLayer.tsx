import { useEffect, useRef, useState } from 'react'
import { bus, clamp, hhmm, inView, reduceMotion, rnd, tok } from '../lib/util'
import { track } from '../lib/analytics'
import { freeSpot, pinToBoard, studio, takeFromTable, QUEUE } from '../studio/store'
import { buildVpo } from '../wallet/vpo'
import { notify, os } from '../sandbox/os-store'
import { flyLog } from './log'
import './fly.css'

type Task = { id: string; w: number; label: string; find: () => Element | null | undefined; at: (el: Element) => { x: number; y: number }; work: number; done: (el: Element) => string | { carry: (typeof QUEUE)[number] } | void }

const top = (el: Element) => {
  const r = el.getBoundingClientRect()
  return { x: r.left + r.width / 2, y: r.top + Math.min(18, r.height / 2) }
}
const mid = (el: Element) => {
  const r = el.getBoundingClientRect()
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
}

function breakTypo(el: HTMLElement) {
  el.textContent = el.dataset.bad || ''
  el.classList.add('bad')
}
function fixTypo(el: HTMLElement) {
  el.classList.add('fixing')
  setTimeout(() => {
    el.textContent = el.dataset.ok || ''
    el.classList.remove('bad', 'fixing')
    el.classList.add('fixed')
    setTimeout(() => el.classList.remove('fixed'), 1400)
  }, 380)
}

export default function FlyLayer() {
  const cv = useRef<HTMLCanvasElement>(null)
  const lidEl = useRef<HTMLDivElement>(null)
  const [ticker, setTicker] = useState('On duty.')
  const [inJar, setInJar] = useState(false)
  const api = useRef<{ recall: () => void; release: () => void }>({ recall: () => {}, release: () => {} })

  useEffect(() => {
    const c = cv.current!,
      g = c.getContext('2d')!
    let W = 0,
      H = 0
    const size = () => {
      W = innerWidth
      H = innerHeight
      const dpr = Math.min(2, devicePixelRatio || 1)
      c.width = W * dpr
      c.height = H * dpr
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    size()
    addEventListener('resize', size)
    const say = (t: string, log = false) => {
      setTicker(t)
      if (log) flyLog.add(t)
    }

    const f = { x: innerWidth * 0.62, y: -30, vx: 0, vy: 3, h: Math.PI / 2, state: 'free' as 'free' | 'jar' | 'home' | 'stun' | 'cursor', prev: 'free' as any, stun: 0, task: null as Task | null, el: null as Element | null, phase: '', work: 0, cool: 160, wander: 0, carry: null as null | (typeof QUEUE)[number], dest: null as null | { x: number; y: number }, goal: null as null | { x: number; y: number }, goalT: 0, lost: 0 }
    let frame = 0,
      zaps = 0,
      sparks: { x: number; y: number; ex: number; ey: number; life: number }[] = []
    const ptr = { x: -1, y: -1 }
    let cursorZone: HTMLElement | null = null
    let cursorLocked = false

    const TASKS: Task[] = [
      {
        id: 'read',
        w: 6,
        label: 'Reading a new note on Haroon’s desk',
        find: () => [...document.querySelectorAll('[data-table-id]')].filter(e => inView(e, 30) && !e.classList.contains('taken'))[0],
        at: top,
        work: 120,
        done: el => {
          const id = (el as HTMLElement).dataset.tableId!
          el.classList.add('taken')
          const q = takeFromTable(id)
          return q ? { carry: q } : 'The note blew away'
        },
      },
      { id: 'typo', w: 5, label: 'Fixing a typo Haroon shipped', find: () => [...document.querySelectorAll('.ty.bad')].find(e => inView(e)), at: top, work: 70, done: el => (fixTypo(el as HTMLElement), `Fixed a typo: “${(el as HTMLElement).dataset.bad}” → “${(el as HTMLElement).dataset.ok}”`) },
      { id: 'align', w: 4, label: 'Nudging a panel back onto the grid', find: () => [...document.querySelectorAll('.mis')].find(e => inView(e)), at: el => { const r = el.getBoundingClientRect(); return { x: r.left + 30, y: r.top + 14 } }, work: 60, done: el => (el.classList.remove('mis'), `Re-aligned ${(el as HTMLElement).dataset.name || 'a panel'} to the grid`) },
      {
        id: 'chip',
        w: 1,
        label: 'Trying a new chip colour',
        find: () => [...document.querySelectorAll('[data-fly-chip]')].find(e => inView(e)),
        at: mid,
        work: 45,
        done: el => {
          const cl = ['green', 'blue', 'amber'],
            cur = cl.findIndex(x => el.classList.contains(x))
          cl.forEach(x => el.classList.remove(x))
          el.classList.add(cl[(cur + 1) % cl.length])
          return `Recoloured the “${el.textContent}” chip (A/B test)`
        },
      },
      { id: 'vpo', w: 3, label: 'Building the next badge (Founder · VPO)', find: () => (inView(document.getElementById('vpo'), 40) ? document.getElementById('vpo') : null), at: mid, work: 90, done: () => buildVpo() },
      {
        id: 'dock',
        w: 2,
        label: 'Tidying the sandbox dock',
        find: () => {
          const d = [...document.querySelectorAll('.is-open .dock-i')]
          const e = d.length ? rnd(d) : null
          return e && inView(e) && f.state !== 'cursor' ? e : null
        },
        at: top,
        work: 40,
        done: el => {
          el.classList.remove('bounce')
          void (el as HTMLElement).offsetWidth
          el.classList.add('bounce')
          notify('The fly tidied your dock.', 'Fly')
          return `Tidied the dock (${el.getAttribute('aria-label')})`
        },
      },
      { id: 'report', w: 2, label: 'Updating your visit report', find: () => (inView(document.getElementById('reportKpis')) ? document.getElementById('reportKpis') : null), at: top, work: 55, done: () => (bus.emit('report:refresh'), 'Refreshed your visit report') },
    ]

    const pick = () => {
      const cands: { t: Task; el: Element }[] = []
      for (const t of TASKS) {
        const el = t.find()
        if (el) cands.push({ t, el })
      }
      if (!cands.length) return null
      let r = Math.random() * cands.reduce((s, x) => s + x.t.w, 0)
      for (const x of cands) if ((r -= x.t.w) <= 0) return x
      return cands[0]
    }
    const finish = (msg?: string | void) => {
      if (msg) say(msg, true)
      f.task = null
      f.el = null
      f.cool = 70 + Math.random() * 110
      setTimeout(() => !f.task && f.state === 'free' && setTicker('Looking for the next job…'), 2000)
    }
    const seek = (tx: number, ty: number, max: number, k = 0.09) => {
      const dx = tx - f.x,
        dy = ty - f.y,
        d = Math.hypot(dx, dy) || 1,
        sp = Math.min(max, d / 14 + 0.4)
      f.vx += ((dx / d) * sp - f.vx) * k
      f.vy += ((dy / d) * sp - f.vy) * k
      return d
    }
    const zap = () => {
      zaps++
      bus.emit('fly:zap', zaps)
      const ex = f.x < 10 ? 0 : f.x > W - 10 ? W : f.x,
        ey = f.y < 10 ? 0 : f.y > H - 10 ? H : f.y
      sparks.push({ x: f.x, y: f.y, ex, ey, life: 16 })
      if (f.x < 10 || f.x > W - 10) f.vx *= -1.7
      if (f.y < 10 || f.y > H - 10) f.vy *= -1.7
      f.x = clamp(f.x, 12, W - 12)
      f.y = clamp(f.y, 12, H - 12)
      if (f.state !== 'stun') f.prev = f.state
      f.state = 'stun'
      f.stun = 34
      if (zaps === 1) say('Touched the edge of the screen. Got zapped. Noted.', true)
      track('fly_zap', { n: zaps })
    }
    const jar = () => document.getElementById('jar')

    // ---------- the lid: a rigid body in page coordinates ----------
    const lid = lidEl.current!,
      LW = 98,
      LH = 22,
      I = (LW * LW + LH * LH) / 12
    const L = { mode: 'parked' as 'parked' | 'onjar' | 'held' | 'free' | 'rest', x: 0, y: 0, vx: 0, vy: 0, a: 0.12, w: 0, grab: { x: 0, y: 0 }, ptr: { x: 0, y: 0 }, client: { x: 0, y: 0 }, lp: { x: 0, y: 0 }, pv: { x: 0, y: 0 }, rest: 0, restOn: null as Element | null, ignore: new Set<Element>(), bounces: 0 }
    let obs: { e: Element; l: number; t: number; r: number; b: number }[] = [],
      obsT = 0
    const docPt = (cx: number, cy: number) => ({ x: cx + scrollX, y: cy + scrollY })
    const jarTop = () => {
      const r = jar()?.getBoundingClientRect()
      if (!r) return { x: -999, y: -999 }
      return { x: r.left + scrollX + r.width / 2, y: r.top + scrollY - LH / 2 + 5 }
    }
    const parkSpot = () => {
      const r = jar()?.getBoundingClientRect()
      if (!r) return { x: -999, y: -999 }
      return { x: r.left + scrollX - 70, y: r.bottom + scrollY - LH / 2 - 2 }
    }
    const place = () => (lid.style.transform = `translate(${(L.x - LW / 2).toFixed(1)}px,${(L.y - LH / 2).toFixed(1)}px) rotate(${L.a.toFixed(4)}rad)`)
    const collect = () => {
      const out: typeof obs = []
      document.querySelectorAll('main h2, main h3, main .card, main [data-solid], .board-frame, .mb-stage, .b-item').forEach(e => {
        if (L.ignore.has(e)) return
        const r = e.getBoundingClientRect()
        if (r.width < 4 || r.height < 4) return
        out.push({ e, l: r.left + scrollX, t: r.top + scrollY, r: r.right + scrollX, b: r.bottom + scrollY })
      })
      obs = out
    }
    const ignoreContaining = () => {
      L.ignore = new Set()
      const x = L.x - scrollX,
        y = L.y - scrollY
      document.querySelectorAll('main .card, main [data-solid], .board-frame, .mb-stage, .b-item').forEach(e => {
        const r = e.getBoundingClientRect()
        if (x > r.left - 50 && x < r.right + 50 && y > r.top - 20 && y < r.bottom + 20) L.ignore.add(e)
      })
    }
    const onLidDown = (e: PointerEvent) => {
      e.preventDefault()
      const p = docPt(e.clientX, e.clientY)
      const dx = p.x - L.x,
        dy = p.y - L.y,
        cs = Math.cos(-L.a),
        sn = Math.sin(-L.a)
      L.grab = { x: dx * cs - dy * sn, y: dx * sn + dy * cs }
      L.client = { x: e.clientX, y: e.clientY }
      L.ptr = p
      L.lp = { ...p }
      L.pv = { x: 0, y: 0 }
      const wasOn = L.mode === 'onjar'
      L.mode = 'held'
      lid.setPointerCapture(e.pointerId)
      if (wasOn) release('Lid’s off. Back to work.')
      track('lid_grab')
    }
    const onLidMove = (e: PointerEvent) => {
      if (L.mode !== 'held') return
      L.client = { x: e.clientX, y: e.clientY }
      L.ptr = docPt(e.clientX, e.clientY)
    }
    const onLidUp = () => {
      if (L.mode !== 'held') return
      const t = jarTop()
      if (Math.hypot(L.x - t.x, L.y - t.y) < 34 && f.state === 'jar') {
        L.mode = 'onjar'
        return
      }
      L.mode = 'free'
      L.vx = clamp(L.pv.x, -30, 30)
      L.vy = clamp(L.pv.y, -30, 30)
      ignoreContaining()
      collect()
      obsT = 30
    }
    lid.addEventListener('pointerdown', onLidDown)
    lid.addEventListener('pointermove', onLidMove)
    lid.addEventListener('pointerup', onLidUp)
    lid.addEventListener('pointercancel', onLidUp)
    const onScrollHeld = () => {
      if (L.mode === 'held') L.ptr = docPt(L.client.x, L.client.y)
    }
    addEventListener('scroll', onScrollHeld, { passive: true })

    const contact = (px: number, py: number, nx: number, ny: number, pen: number) => {
      L.x += nx * pen
      L.y += ny * pen
      const rx = px - L.x,
        ry = py - L.y
      const vpx = L.vx - L.w * ry,
        vpy = L.vy + L.w * rx,
        vn = vpx * nx + vpy * ny
      if (vn >= 0) return
      const rn = rx * ny - ry * nx,
        e = Math.abs(vn) > 2 ? 0.38 : 0,
        j = (-(1 + e) * vn) / (1 + (rn * rn) / I)
      L.vx += j * nx
      L.vy += j * ny
      L.w += (rn * j) / I
      const tx = -ny,
        ty = nx,
        vt = (L.vx - L.w * ry) * tx + (L.vy + L.w * rx) * ty,
        rt = rx * ty - ry * tx
      const jt = clamp(-vt / (1 + (rt * rt) / I), -0.45 * j, 0.45 * j)
      L.vx += jt * tx
      L.vy += jt * ty
      L.w += (rt * jt) / I
      if (Math.abs(vn) > 3) {
        L.bounces++
        bus.emit('lid:bounce', L.bounces)
      }
    }
    const lidStep = (dt: number) => {
      if (L.mode === 'onjar') {
        const t = jarTop()
        L.x = t.x
        L.y = t.y
        L.a = 0
        L.w = 0
        return place()
      }
      if (L.mode === 'parked') {
        const t = parkSpot()
        L.x = t.x
        L.y = t.y
        L.a = 0.12
        return place()
      }
      if (L.mode === 'held') {
        const gp = L.ptr,
          pv = { x: gp.x - L.lp.x, y: gp.y - L.lp.y },
          pa = { x: pv.x - L.pv.x, y: pv.y - L.pv.y }
        L.pv = pv
        L.lp = { ...gp }
        let cs = Math.cos(L.a),
          sn = Math.sin(L.a)
        let rx = -(cs * L.grab.x - sn * L.grab.y),
          ry = -(sn * L.grab.x + cs * L.grab.y)
        const Fx = -clamp(pa.x, -8, 8),
          Fy = 0.55 - clamp(pa.y, -8, 8)
        L.w += ((rx * Fy - ry * Fx) / (I + rx * rx + ry * ry)) * dt
        L.w *= 0.94
        L.a += L.w * dt
        cs = Math.cos(L.a)
        sn = Math.sin(L.a)
        rx = -(cs * L.grab.x - sn * L.grab.y)
        ry = -(sn * L.grab.x + cs * L.grab.y)
        L.x = gp.x + rx
        L.y = gp.y + ry
        return place()
      }
      if (L.mode === 'rest') return place()
      L.vy += 0.55 * dt
      L.vx *= 0.998
      L.w *= 0.996
      L.x += L.vx * dt
      L.y += L.vy * dt
      L.a += L.w * dt
      if ((obsT -= dt) <= 0) {
        collect()
        obsT = 40
      }
      const docH = document.documentElement.scrollHeight,
        docW = document.documentElement.clientWidth
      const cs = Math.cos(L.a),
        sn = Math.sin(L.a)
      let touching: (typeof obs)[number] | null = null,
        onFloor = false
      for (let it = 0; it < 2; it++)
        for (const [lx, ly] of [
          [-LW / 2, -LH / 2],
          [LW / 2, -LH / 2],
          [LW / 2, LH / 2],
          [-LW / 2, LH / 2],
          [0, LH / 2],
          [0, -LH / 2],
        ]) {
          const px = L.x + lx * cs - ly * sn,
            py = L.y + lx * sn + ly * cs
          if (py > docH - 3) {
            contact(px, py, 0, -1, py - (docH - 3))
            onFloor = true
            continue
          }
          if (px < 2) {
            contact(px, py, 1, 0, 2 - px)
            continue
          }
          if (px > docW - 2) {
            contact(px, py, -1, 0, px - (docW - 2))
            continue
          }
          for (const o of obs)
            if (px > o.l && px < o.r && py > o.t && py < o.b) {
              const l = px - o.l,
                r = o.r - px,
                t = py - o.t,
                b = o.b - py,
                m = Math.min(l, r, t, b)
              if (m === t) {
                contact(px, py, 0, -1, t)
                touching = o
              } else if (m === b) contact(px, py, 0, 1, b)
              else if (m === l) contact(px, py, -1, 0, l)
              else contact(px, py, 1, 0, r)
              break
            }
        }
      const slow = Math.abs(L.vx) < 0.8 && Math.abs(L.vy) < 0.8 && Math.abs(L.w) < 0.02
      if (touching && slow) {
        if (L.restOn !== touching.e) {
          L.restOn = touching.e
          L.rest = 0
        }
        L.rest += dt
        const dir = L.x - touching.l < touching.r - L.x ? -1 : 1
        L.vx += dir * 0.35
        L.w += dir * 0.004
        if (L.rest > 50) {
          L.ignore.add(touching.e)
          obs = obs.filter(o => o !== touching)
          L.rest = 0
        }
      } else if (!touching) L.restOn = null
      if (onFloor && slow) {
        L.mode = 'rest'
        L.vx = L.vy = L.w = 0
      }
      place()
    }

    function release(why: string) {
      if (f.state !== 'jar') return
      const r = jar()!.getBoundingClientRect()
      f.x = r.left + r.width / 2
      f.y = r.top + 8
      f.vx = (Math.random() - 0.5) * 3
      f.vy = -7
      f.state = 'free'
      f.cool = 60
      setInJar(false)
      say(why, true)
    }
    function recall() {
      f.carry = null
      f.task = null
      f.state = 'home'
      say('Heading back to the jar')
      track('fly_recall')
    }
    api.current = {
      recall,
      release: () => {
        if (f.state === 'jar') {
          L.mode = 'parked'
          release('Released. Back to work.')
        }
      },
    }

    // cursor mode inside the sandbox
    const onPtr = (e: PointerEvent) => {
      ptr.x = e.clientX
      ptr.y = e.clientY
    }
    addEventListener('pointermove', onPtr, { passive: true })
    const offCursor = bus.on('fly:cursor', (el: HTMLElement | null) => {
      if (reduceMotion) return
      if (el && f.state !== 'jar' && f.state !== 'home') {
        cursorZone = el
        if (f.carry) {
          f.carry = null
        }
        f.task = null
        f.prev = 'free'
        f.state = 'cursor'
        cursorLocked = false
        say('Being your cursor in the sandbox')
      } else if (!el && cursorZone) {
        cursorZone.classList.remove('flycursor')
        cursorZone = null
        if (f.state === 'cursor') {
          f.state = 'free'
          f.cool = 40
          say('Off cursor duty. Back to the desk.')
        }
      }
    })

    // entropy: Haroon ships fast, the fly cleans up
    const entropy = setInterval(() => {
      if (document.hidden || f.state === 'jar') return
      if (document.querySelectorAll('.ty.bad,.mis').length >= 2) return
      if (Math.random() < 0.55) {
        const c = [...document.querySelectorAll<HTMLElement>('.ty:not(.bad)')].filter(e => !inView(e))
        c.length && breakTypo(rnd(c))
      } else {
        const c = [...document.querySelectorAll('[data-alignable]:not(.mis)')].filter(e => !inView(e))
        c.length && rnd(c).classList.add('mis')
      }
    }, 11000)

    const update = (dt: number) => {
      frame++
      if (f.state === 'jar') {
        const r = jar()?.getBoundingClientRect()
        if (!r) return
        f.x = r.left + r.width / 2 + Math.sin(frame * 0.27) * r.width * 0.24 + Math.sin(frame * 0.9) * 3
        f.y = r.top + r.height * 0.52 + Math.cos(frame * 0.19) * r.height * 0.2
        f.h = Math.atan2(Math.cos(frame * 0.19) * -0.2, Math.cos(frame * 0.27) * 0.24)
        return
      }
      if (f.state === 'stun') {
        f.vx *= 0.9
        f.vy *= 0.9
        f.x += f.vx
        f.y += f.vy
        if (--f.stun <= 0) f.state = f.prev === 'stun' ? 'free' : f.prev
        return
      }
      if (f.state === 'cursor') {
        const d = Math.hypot(ptr.x - f.x, ptr.y - f.y)
        if (!cursorLocked) {
          seek(ptr.x, ptr.y, 26, 0.35)
          f.x += f.vx
          f.y += f.vy
          if (d < 14) {
            cursorLocked = true
            cursorZone?.classList.add('flycursor')
          }
        } else {
          const nx = f.x + (ptr.x - f.x) * 0.75,
            ny = f.y + (ptr.y - f.y) * 0.75
          if (Math.hypot(nx - f.x, ny - f.y) > 0.6) f.h = Math.atan2(ny - f.y, nx - f.x)
          f.vx = nx - f.x
          f.vy = ny - f.y
          f.x = nx
          f.y = ny
        }
        return
      }
      if (f.state === 'home') {
        const r = jar()?.getBoundingClientRect()
        if (!r || r.bottom < -40 || r.top > H + 40) {
          f.state = 'jar'
          L.mode = 'onjar'
          setInJar(true)
          say('Back in the jar.', true)
          return
        }
        const d = seek(r.left + r.width / 2, r.top + r.height / 2, 5, 0.12)
        f.x += f.vx
        f.y += f.vy
        f.h = Math.atan2(f.vy, f.vx)
        if (d < 14) {
          f.state = 'jar'
          L.mode = 'onjar'
          setInJar(true)
          say('Back in the jar. Lid on.', true)
        }
        return
      }
      const sp = reduceMotion ? 0.6 : 1
      if (!f.task) {
        if ((f.cool -= dt) <= 0) {
          const c = pick()
          if (c) {
            f.task = c.t
            f.el = c.el
            f.phase = 'go'
            f.lost = 0
            say(c.t.label)
          } else f.cool = 40
        }
        if (!f.goal || (f.goalT -= dt) <= 0) {
          f.goal = { x: 60 + Math.random() * (W - 120), y: 90 + Math.random() * (H - 180) }
          f.goalT = 90 + Math.random() * 120
        }
        seek(f.goal.x, f.goal.y, 2.2 * sp, 0.05)
        if (!reduceMotion && Math.random() < 0.003) {
          const a = Math.random() * Math.PI * 2
          f.vx += Math.cos(a) * 10
          f.vy += Math.sin(a) * 10
        }
      } else {
        const t = f.task
        if (f.phase === 'carry') {
          const b = document.getElementById('board')
          const R = b?.getBoundingClientRect()
          if (R && f.dest) {
            const tx = R.left + (f.dest.x / 100) * R.width + 40,
              ty = clamp(R.top + (f.dest.y / 100) * R.height + 10, 40, H - 40)
            const d = seek(tx, ty, 3 * sp)
            f.lost += dt
            if (d < 16 || f.lost > 480) {
              pinToBoard(f.carry!, f.dest)
              finish(`Pinned “${f.carry!.title}” to the board`)
              f.carry = null
            }
          } else finish()
        } else if (!f.el || !inView(f.el, -40)) {
          if ((f.lost += dt) > 80) finish()
        } else {
          const p = t.at(f.el)
          if (f.phase === 'go') {
            if (seek(p.x, p.y, 3.6 * sp) < 10) {
              f.phase = 'work'
              f.work = t.work
            }
          } else {
            if (t.id === 'read') {
              // eyeball the note: sweep left to right, line by line
              const r = f.el.getBoundingClientRect()
              const k = (t.work - f.work) / t.work
              const line = Math.floor(k * 4)
              const sx = r.left + 14 + ((k * 4) % 1) * (r.width - 28)
              seek(sx, r.top + 18 + line * (r.height / 5), 2.4, 0.3)
            } else {
              const a = frame * 0.22
              seek(p.x + Math.cos(a) * 7, p.y + Math.sin(a * 1.4) * 5, 1.4, 0.2)
            }
            if ((f.work -= dt) <= 0) {
              const res = t.done(f.el)
              if (res && typeof res === 'object' && 'carry' in res) {
                f.carry = res.carry
                f.dest = freeSpot(res.carry.w)
                f.phase = 'carry'
                f.lost = 0
                say(`Carrying “${res.carry.title}” to the board`)
              } else finish(res as string)
            }
          }
        }
      }
      f.wander += (Math.random() - 0.5) * 0.5
      f.vx += Math.cos(f.wander) * 0.06
      f.vy += Math.sin(f.wander) * 0.06
      f.x += f.vx * dt
      f.y += f.vy * dt
      if (Math.hypot(f.vx, f.vy) > 0.3) f.h = Math.atan2(f.vy, f.vx)
      if (f.y > -20 && (f.x < 8 || f.x > W - 8 || f.y < 8 || f.y > H - 8)) zap()
    }

    const draw = () => {
      g.clearRect(0, 0, W, H)
      sparks = sparks.filter(s => s.life-- > 0)
      for (const s of sparks) {
        g.strokeStyle = '#7FE3FF'
        g.lineWidth = 2
        g.globalAlpha = s.life / 16
        g.beginPath()
        g.moveTo(s.ex, s.ey)
        for (let i = 1; i <= 7; i++) {
          const t = i / 7
          g.lineTo(s.ex + (s.x - s.ex) * t + (Math.random() - 0.5) * 16, s.ey + (s.y - s.ey) * t + (Math.random() - 0.5) * 16)
        }
        g.stroke()
        g.fillStyle = '#BFF3FF'
        g.globalAlpha = s.life / 48
        g.beginPath()
        g.arc(s.x, s.y, (26 * s.life) / 16, 0, 7)
        g.fill()
        g.globalAlpha = 1
      }
      if (f.state === 'jar') {
        const r = jar()?.getBoundingClientRect()
        if (!r || r.bottom < 0 || r.top > H) return
      }
      const flying = f.state !== 'jar' && f.state !== 'stun'
      if (flying && f.state !== 'cursor') {
        g.fillStyle = 'rgba(0,0,0,.14)'
        g.beginPath()
        g.ellipse(f.x + 10, f.y + 18, 6, 2.4, 0, 0, 7)
        g.fill()
      }
      if (f.carry) {
        g.save()
        g.translate(f.x, f.y + 13)
        g.rotate(Math.sin(frame * 0.1) * 0.12)
        g.fillStyle = '#EBD9B2'
        g.shadowColor = 'rgba(0,0,0,.25)'
        g.shadowBlur = 6
        g.fillRect(-18, -2, 36, 26)
        g.shadowColor = 'transparent'
        g.fillStyle = '#8A6A3A'
        for (let i = 0; i < 4; i++) g.fillRect(-14, 3 + i * 5, i === 3 ? 16 : 28, 1.5)
        g.restore()
      }
      const cursor = f.state === 'cursor' && cursorLocked
      g.save()
      g.translate(f.x, f.y)
      g.rotate(cursor ? -Math.PI / 2 - 0.35 : f.h)
      const sc = cursor ? 1.05 : 1.35
      g.scale(sc, sc)
      if (cursor) g.translate(-7, 0)
      const flap = f.state === 'stun' ? 0.15 : Math.sin(frame * 2.3) * 0.5 + 0.5
      g.fillStyle = `rgba(190,210,240,${0.35 + flap * 0.3})`
      g.strokeStyle = 'rgba(120,140,170,.35)'
      g.lineWidth = 0.5
      g.beginPath()
      g.ellipse(-3, -6 - flap * 2.5, 7.5, 3.2, -0.55, 0, 7)
      g.fill()
      g.stroke()
      g.beginPath()
      g.ellipse(-3, 6 + flap * 2.5, 7.5, 3.2, 0.55, 0, 7)
      g.fill()
      g.stroke()
      const ink = cursor ? '#0B0D11' : tok('--fg') || '#14161B'
      g.strokeStyle = ink
      g.lineWidth = 0.8
      for (let i = -1; i <= 1; i++) {
        g.beginPath()
        g.moveTo(i * 2.5, 2)
        g.lineTo(i * 2.5 - 1, 6)
        g.moveTo(i * 2.5, -2)
        g.lineTo(i * 2.5 - 1, -6)
        g.stroke()
      }
      g.fillStyle = ink
      g.beginPath()
      g.ellipse(-2, 0, 6, 3.4, 0, 0, 7)
      g.fill()
      g.beginPath()
      g.ellipse(3.5, 0, 2.8, 2.6, 0, 0, 7)
      g.fill()
      g.beginPath()
      g.arc(6.5, 0, 2.5, 0, 7)
      g.fill()
      g.fillStyle = '#C2413A'
      g.beginPath()
      g.arc(7.4, -1.7, 1.5, 0, 7)
      g.arc(7.4, 1.7, 1.5, 0, 7)
      g.fill()
      if (cursor) {
        g.strokeStyle = 'rgba(255,255,255,.85)'
        g.lineWidth = 0.8
        g.beginPath()
        g.ellipse(-2, 0, 6.6, 4, 0, 0, 7)
        g.stroke()
      }
      g.restore()
      if (f.state === 'stun') {
        g.fillStyle = '#7FE3FF'
        g.font = '700 12px "JetBrains Mono", monospace'
        g.fillText('⚡', f.x - 4, f.y - 14)
      }
    }

    let last = performance.now(),
      raf = 0
    const loop = (t: number) => {
      const dt = clamp((t - last) / 16.67, 0.2, 2.5)
      last = t
      update(dt)
      lidStep(dt)
      draw()
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    say('Clocked in. Looking for something to fix.', true)

    return () => {
      cancelAnimationFrame(raf)
      clearInterval(entropy)
      removeEventListener('resize', size)
      removeEventListener('pointermove', onPtr)
      removeEventListener('scroll', onScrollHeld)
      offCursor()
      lid.removeEventListener('pointerdown', onLidDown)
      lid.removeEventListener('pointermove', onLidMove)
      lid.removeEventListener('pointerup', onLidUp)
      lid.removeEventListener('pointercancel', onLidUp)
    }
  }, [])

  return (
    <>
      <canvas ref={cv} className="fly-canvas" aria-hidden="true" />
      <div className="phys">
        <div ref={lidEl} className="lid" role="button" tabIndex={0} aria-label="Jar lid. Drag it anywhere and let go to drop it." />
      </div>
      <div className="ticker" role="status">
        <svg width="22" height="16" viewBox="0 0 22 16" aria-hidden="true">
          <ellipse cx="7" cy="5" rx="6" ry="3" fill="var(--accent-3)" opacity=".8" />
          <ellipse cx="7" cy="11" rx="6" ry="3" fill="var(--accent-3)" opacity=".8" />
          <ellipse cx="11" cy="8" rx="7" ry="3.6" fill="var(--fg)" />
          <circle cx="18" cy="8" r="3" fill="var(--fg)" />
          <circle cx="19" cy="6.5" r="1.3" fill="#C2413A" />
          <circle cx="19" cy="9.5" r="1.3" fill="#C2413A" />
        </svg>
        <span>{ticker}</span>
        <button type="button" onClick={() => (inJar ? api.current.release() : api.current.recall())}>
          {inJar ? 'Let it out' : 'Back in the jar'}
        </button>
      </div>
    </>
  )
}

export { hhmm }
