import { useEffect, useRef } from 'react'
import { reduceMotion } from '../lib/util'
import { track } from '../lib/analytics'
import './reel.css'

/** Clips on the line, left to right. Add more here; the strip scrolls sideways once they outgrow the width. */
export const REEL = [
  { id: 'arrival', caption: 'Arrival, 07/21' },
  { id: 'stairs', caption: 'The stairs, 07/14' },
  { id: 'desk', caption: 'Desk, 07/28' },
  { id: 'atrium', caption: 'Town hall, 10/21' },
  { id: 'team', caption: 'The team, 10/23' },
]

const W = 200, // polaroid
  H = 236,
  LINE_Y = 30,
  PAD = 70,
  MIN_GAP = 236,
  MAX_GAP = 320

type P = { x: number; y: number; ox: number; oy: number }
type Body = { c: P[]; pin: P; rx: number; ry: number; grab: null | { u: number; v: number; tx: number; ty: number } }

const len = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y)

/**
 * Polaroids pegged to a twine line. Each one is a rigid four-corner verlet body hinged at its top centre to a
 * peg; the peg rides an elastic line, so pulling a photo drags the line with it. The loop sleeps when nothing moves.
 */
export default function Reel() {
  const scroll = useRef<HTMLDivElement>(null)
  const trackEl = useRef<HTMLDivElement>(null)
  const path = useRef<SVGPathElement>(null)
  const cards = useRef<(HTMLDivElement | null)[]>([])
  const canv = useRef<(HTMLCanvasElement | null)[]>([])

  useEffect(() => {
    const sc = scroll.current!,
      tr = trackEl.current!
    let bodies: Body[] = []
    let width = 0
    let raf = 0,
      still = 0,
      visible = false,
      top = REEL.length

    const d = Math.hypot(W, H)
    const mk = (x: number, y: number): P => ({ x, y, ox: x, oy: y })

    const layout = () => {
      const avail = sc.clientWidth
      const gap = Math.min(MAX_GAP, Math.max(MIN_GAP, (avail - PAD * 2) / REEL.length))
      width = Math.max(avail, PAD * 2 + gap * REEL.length)
      tr.style.width = width + 'px'
      const start = (width - gap * REEL.length) / 2 + gap / 2
      bodies = REEL.map((_, i) => {
        const rx = start + i * gap,
          ry = LINE_Y + sag(rx)
        const tilt = (i % 2 ? 1 : -1) * 0.04 // pegged a little crooked, like real ones
        const cs = Math.cos(tilt),
          sn = Math.sin(tilt)
        const at = (lx: number, ly: number) => mk(rx + lx * cs - ly * sn, ry + lx * sn + ly * cs)
        return { c: [at(-W / 2, 0), at(W / 2, 0), at(W / 2, H), at(-W / 2, H)], pin: mk(rx, ry), rx, ry, grab: null }
      })
      render()
    }
    // the line's own sag between the two end hooks
    const sag = (x: number) => 26 * 4 * (x / Math.max(1, width)) * (1 - x / Math.max(1, width))

    const step = () => {
      let motion = 0
      for (const b of bodies) {
        for (const p of [...b.c, b.pin]) {
          const vx = (p.x - p.ox) * 0.985,
            vy = (p.y - p.oy) * 0.985
          p.ox = p.x
          p.oy = p.y
          p.x += vx
          p.y += vy + (p === b.pin ? 0 : 0.42)
          motion += Math.abs(vx) + Math.abs(vy)
        }
        // peg: elastic pull back to its spot on the line, with a hard stretch limit
        b.pin.x += (b.rx - b.pin.x) * 0.06
        b.pin.y += (b.ry - b.pin.y) * 0.09
        const sx = b.pin.x - b.rx,
          sy = b.pin.y - b.ry,
          sl = Math.hypot(sx, sy)
        if (sl > 150) {
          b.pin.x = b.rx + (sx / sl) * 150
          b.pin.y = b.ry + (sy / sl) * 150
        }
        for (let it = 0; it < 6; it++) {
          // rigid card: four edges + both diagonals
          stick(b.c[0], b.c[1], W)
          stick(b.c[1], b.c[2], H)
          stick(b.c[2], b.c[3], W)
          stick(b.c[3], b.c[0], H)
          stick(b.c[0], b.c[2], d)
          stick(b.c[1], b.c[3], d)
          // hinge: top-centre of the card sits on the peg
          const hx = (b.c[0].x + b.c[1].x) / 2,
            hy = (b.c[0].y + b.c[1].y) / 2
          const ex = b.pin.x - hx,
            ey = b.pin.y - hy
          b.pin.x -= ex * 0.5
          b.pin.y -= ey * 0.5
          for (const k of [0, 1]) {
            b.c[k].x += ex * 0.5
            b.c[k].y += ey * 0.5
          }
          // the peg's grip resists twisting a little
          const tw = (b.c[1].y - b.c[0].y) * 0.025
          b.c[0].y += tw
          b.c[1].y -= tw
          if (b.grab) {
            const g = b.grab
            const wts = [(1 - g.u) * (1 - g.v), g.u * (1 - g.v), g.u * g.v, (1 - g.u) * g.v]
            let gx = 0,
              gy = 0
            wts.forEach((w, k) => {
              gx += b.c[k].x * w
              gy += b.c[k].y * w
            })
            const dx = g.tx - gx,
              dy = g.ty - gy
            wts.forEach((w, k) => {
              b.c[k].x += dx * w * 0.9
              b.c[k].y += dy * w * 0.9
            })
          }
        }
      }
      return motion
    }
    const stick = (a: P, b: P, L: number) => {
      const dx = b.x - a.x,
        dy = b.y - a.y,
        dl = Math.hypot(dx, dy) || 1
      const k = ((dl - L) / dl) * 0.5
      a.x += dx * k
      a.y += dy * k
      b.x -= dx * k
      b.y -= dy * k
    }

    const render = () => {
      bodies.forEach((b, i) => {
        const el = cards.current[i]
        if (!el) return
        const cx = (b.c[0].x + b.c[2].x) / 2,
          cy = (b.c[0].y + b.c[2].y) / 2
        const a = Math.atan2(b.c[1].y - b.c[0].y, b.c[1].x - b.c[0].x)
        el.style.transform = `translate3d(${(cx - W / 2).toFixed(2)}px,${(cy - H / 2).toFixed(2)}px,0) rotate(${a.toFixed(4)}rad)`
      })
      // twine: hook → each peg → hook, sagging a little between pegs
      let dstr = `M 6 ${LINE_Y}`
      let px = 6,
        py = LINE_Y
      for (const b of bodies) {
        dstr += ` Q ${((px + b.pin.x) / 2).toFixed(1)} ${(Math.max(py, b.pin.y) + 7).toFixed(1)} ${b.pin.x.toFixed(1)} ${b.pin.y.toFixed(1)}`
        px = b.pin.x
        py = b.pin.y
      }
      dstr += ` Q ${((px + width - 6) / 2).toFixed(1)} ${(Math.max(py, LINE_Y) + 7).toFixed(1)} ${width - 6} ${LINE_Y}`
      path.current?.setAttribute('d', dstr)
    }

    const loop = () => {
      const m = step()
      render()
      const busy = bodies.some(b => b.grab)
      still = m < 0.05 && !busy ? still + 1 : 0
      raf = still > 90 || !visible ? 0 : requestAnimationFrame(loop)
    }
    const wake = () => {
      still = 0
      if (!raf && visible && !reduceMotion) raf = requestAnimationFrame(loop)
    }

    // pointer: grab and throw a card, or brush past to push the air
    const local = (e: PointerEvent) => {
      const r = tr.getBoundingClientRect()
      return { x: e.clientX - r.left, y: e.clientY - r.top }
    }
    let held: Body | null = null,
      heldEl: HTMLElement | null = null,
      lastMove = { x: 0, y: 0, t: 0 }
    const down = (e: PointerEvent) => {
      const el = (e.target as HTMLElement).closest('.reel-card') as HTMLElement | null
      if (!el || reduceMotion) return
      const i = +el.dataset.i!
      const b = bodies[i]
      const p = local(e)
      const cx = (b.c[0].x + b.c[2].x) / 2,
        cy = (b.c[0].y + b.c[2].y) / 2
      const a = Math.atan2(b.c[1].y - b.c[0].y, b.c[1].x - b.c[0].x)
      const lx = (p.x - cx) * Math.cos(-a) - (p.y - cy) * Math.sin(-a) + W / 2
      const ly = (p.x - cx) * Math.sin(-a) + (p.y - cy) * Math.cos(-a) + H / 2
      b.grab = { u: Math.min(1, Math.max(0, lx / W)), v: Math.min(1, Math.max(0, ly / H)), tx: p.x, ty: p.y }
      held = b
      heldEl = el
      el.style.zIndex = String(++top)
      el.classList.add('held')
      el.setPointerCapture(e.pointerId)
      e.preventDefault()
      wake()
      track('reel_grab', { clip: REEL[i].id })
    }
    const move = (e: PointerEvent) => {
      const p = local(e)
      if (held?.grab) {
        held.grab.tx = p.x
        held.grab.ty = p.y
        wake()
      } else if (!reduceMotion && e.pointerType === 'mouse') {
        // a quick pass of the mouse nudges the cards it brushes
        const now = performance.now(),
          dt = Math.max(8, now - lastMove.t)
        const vx = ((p.x - lastMove.x) / dt) * 16,
          vy = ((p.y - lastMove.y) / dt) * 16
        lastMove = { x: p.x, y: p.y, t: now }
        if (Math.hypot(vx, vy) > 6) {
          let hit = false
          for (const b of bodies)
            for (const c of b.c) {
              const dd = Math.hypot(c.x - p.x, c.y - p.y)
              if (dd < 90) {
                const f = (1 - dd / 90) * 0.045
                c.ox -= vx * f
                c.oy -= vy * f * 0.4
                hit = true
              }
            }
          if (hit) wake()
        }
      }
    }
    const up = () => {
      if (held) held.grab = null
      heldEl?.classList.remove('held')
      held = null
      heldEl = null
    }
    tr.addEventListener('pointerdown', down)
    tr.addEventListener('pointermove', move)
    tr.addEventListener('pointerup', up)
    tr.addEventListener('pointercancel', up)

    // only simulate and play while on screen
    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting
        if (visible) wake()
      },
      { rootMargin: '100px 0px' },
    )
    io.observe(sc)
    /*
     * Videos: Chrome drops the whole page to 30fps once two or more <video> layers play at once, so the
     * videos stay off the page and each new frame is painted into the polaroid's canvas instead.
     */
    const clips = REEL.map((r, i) => {
      const v = document.createElement('video')
      v.src = `/reel/${r.id}.mp4`
      v.muted = true
      v.loop = true
      v.playsInline = true
      v.preload = 'auto'
      const c = canv.current[i]!,
        g = c.getContext('2d')!
      const paint = () => {
        if (v.readyState >= 2) g.drawImage(v, 0, 0, c.width, c.height)
      }
      const onFrame = () => {
        paint()
        if (!v.paused) v.requestVideoFrameCallback?.(onFrame)
      }
      return { v, paint, onFrame, on: false }
    })
    let rafPaint = 0
    const paintAll = () => {
      clips.forEach(k => k.on && k.paint())
      rafPaint = requestAnimationFrame(paintAll)
    }
    const vio = new IntersectionObserver(
      es =>
        es.forEach(e => {
          const k = clips[+(e.target as HTMLElement).dataset.i!]
          k.on = e.isIntersecting
          if (k.on) {
            k.v.play().then(() => {
              if ('requestVideoFrameCallback' in k.v) k.v.requestVideoFrameCallback(k.onFrame)
              else if (!rafPaint) paintAll()
            }, () => {})
          } else k.v.pause()
        }),
      { threshold: 0.1 },
    )
    canv.current.forEach(c => c && vio.observe(c))
    const ro = new ResizeObserver(() => {
      layout()
      wake()
    })
    ro.observe(sc)
    layout()

    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      vio.disconnect()
      cancelAnimationFrame(rafPaint)
      clips.forEach(k => {
        k.v.pause()
        k.v.removeAttribute('src')
        k.v.load()
      })
      ro.disconnect()
      tr.removeEventListener('pointerdown', down)
      tr.removeEventListener('pointermove', move)
      tr.removeEventListener('pointerup', up)
      tr.removeEventListener('pointercancel', up)
    }
  }, [])

  return (
    <div className="reel" aria-label="Clips from UN City, pegged to a line. Drag one to swing it.">
      <div className="reel-scroll" ref={scroll}>
        <div className="reel-track" ref={trackEl} style={{ height: LINE_Y + H + 70 }}>
          <svg className="reel-line" aria-hidden="true">
            <path ref={path} />
          </svg>
          <span className="reel-hook l" aria-hidden="true" />
          <span className="reel-hook r" aria-hidden="true" />
          {REEL.map((r, i) => (
            <div key={r.id} className="reel-card" data-i={i} ref={el => void (cards.current[i] = el)} style={{ width: W, height: H }}>
              <span className="reel-peg" aria-hidden="true" />
              <div className="reel-photo">
                <canvas ref={el => void (canv.current[i] = el)} data-i={i} width={360} height={360} style={{ backgroundImage: `url(/reel/${r.id}.jpg)` }} />
              </div>
              <p className="reel-cap">{r.caption}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
