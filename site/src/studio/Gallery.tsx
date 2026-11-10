import { useEffect, useRef } from 'react'
import { reduceMotion } from '../lib/util'
import { track } from '../lib/analytics'
import { studio } from './store'
import './gallery.css'

/** Short clips from UN City. Each one is painted into its polaroid from a video that never joins the DOM. */
const CLIPS = [
  { id: 'arrival', caption: 'Arrival, 07/21' },
  { id: 'stairs', caption: 'The stairs, 07/14' },
  { id: 'desk', caption: 'Desk, 07/28' },
  { id: 'atrium', caption: 'Town hall, 10/21' },
  { id: 'team', caption: 'The team, 10/23' },
]

const CARD_W = 200
const GAP = 44
const BASE_SPEED = 28 // pixels per second
const LINE_Y = 30

type Frame = { kind: 'clip' | 'photo'; id: string; src: string; caption: string }

/**
 * Polaroids on a line that never stops moving. Hover slows it, dragging scrubs it, and scrolling
 * the page gives it a shove. The list is repeated enough times to fill the width, then wraps.
 */
export default function Gallery() {
  const photos = studio.use(s => s.photos)
  const wrap = useRef<HTMLDivElement>(null)
  const trackEl = useRef<HTMLDivElement>(null)

  const frames: Frame[] = [...CLIPS.map(c => ({ kind: 'clip' as const, id: c.id, src: `/reel/${c.id}.jpg`, caption: c.caption })), ...photos.map(p => ({ kind: 'photo' as const, id: p.id, src: p.src, caption: p.caption }))]
  const stride = CARD_W + GAP
  const loopWidth = frames.length * stride
  // enough copies to cover the widest screen we care about, plus one to wrap behind
  const copies = Math.max(2, Math.ceil(1920 / loopWidth) + 1)

  useEffect(() => {
    const host = wrap.current!
    const trackNode = trackEl.current!
    const motion = { x: 0, speed: reduceMotion ? 0 : BASE_SPEED, swing: 0, swingV: 0, hover: false, held: false }
    const drag = { lastX: 0, lastT: 0, velocity: 0 }
    let raf = 0
    let last = performance.now()
    let visible = false

    const scroll = { lastY: scrollY, shove: 0 }
    const onScroll = () => {
      const dy = scrollY - scroll.lastY
      scroll.lastY = scrollY
      scroll.shove += dy * 0.9
    }

    const step = (now: number) => {
      raf = requestAnimationFrame(step)
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (!visible) return
      const target = reduceMotion ? 0 : motion.hover ? BASE_SPEED * 0.2 : BASE_SPEED
      if (!motion.held) {
        if (Math.abs(drag.velocity) > 1) {
          motion.speed = -drag.velocity
          drag.velocity *= Math.pow(0.08, dt)
        } else motion.speed += (target - motion.speed) * Math.min(1, dt * 3)
        motion.x -= (motion.speed + scroll.shove) * dt
        scroll.shove *= Math.pow(0.02, dt)
      }
      motion.x = ((motion.x % loopWidth) + loopWidth) % loopWidth
      // the whole line swings a little against its own motion, like clothespins on twine
      const want = Math.max(-6, Math.min(6, -(motion.speed + scroll.shove) * 0.025))
      motion.swingV += (want - motion.swing) * 14 * dt - motion.swingV * 5 * dt
      motion.swing += motion.swingV * dt * 10
      trackNode.style.transform = `translate3d(${(-motion.x).toFixed(2)}px,0,0)`
      trackNode.style.setProperty('--swing', motion.swing.toFixed(3) + 'deg')
    }

    const down = (e: PointerEvent) => {
      if (e.button !== 0) return
      motion.held = true
      drag.lastX = e.clientX
      drag.lastT = performance.now()
      drag.velocity = 0
      host.setPointerCapture(e.pointerId)
      host.classList.add('gal-held')
    }
    const move = (e: PointerEvent) => {
      if (!motion.held) return
      const now = performance.now()
      const dx = e.clientX - drag.lastX
      const dtMs = Math.max(8, now - drag.lastT)
      drag.velocity = drag.velocity * 0.6 + ((dx / dtMs) * 1000) * 0.4
      drag.lastX = e.clientX
      drag.lastT = now
      motion.x -= dx
    }
    const up = () => {
      if (!motion.held) return
      motion.held = false
      host.classList.remove('gal-held')
      if (Math.abs(drag.velocity) > 40) track('gallery_throw')
    }
    const enter = () => (motion.hover = true)
    const leave = () => (motion.hover = false)

    host.addEventListener('pointerdown', down)
    host.addEventListener('pointermove', move)
    host.addEventListener('pointerup', up)
    host.addEventListener('pointercancel', up)
    host.addEventListener('pointerenter', enter)
    host.addEventListener('pointerleave', leave)
    addEventListener('scroll', onScroll, { passive: true })

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
    }, { rootMargin: '80px 0px' })
    io.observe(host)

    // videos stay off the page; each new frame is painted into every polaroid showing that clip
    const players = CLIPS.map(clip => {
      const video = document.createElement('video')
      video.src = `/reel/${clip.id}.mp4`
      video.muted = true
      video.loop = true
      video.playsInline = true
      video.preload = 'metadata'
      const canvases = [...trackNode.querySelectorAll<HTMLCanvasElement>(`canvas[data-clip="${clip.id}"]`)]
      const paint = () => {
        if (video.readyState < 2) return
        for (const canvas of canvases) canvas.getContext('2d')!.drawImage(video, 0, 0, canvas.width, canvas.height)
      }
      const onFrame = () => {
        paint()
        if (!video.paused) video.requestVideoFrameCallback(onFrame)
      }
      const play = () => video.play().then(() => video.requestVideoFrameCallback(onFrame), () => {})
      return { video, play }
    })
    const clipWatcher = new IntersectionObserver(([entry]) => {
      for (const p of players) {
        if (entry.isIntersecting) p.play()
        else p.video.pause()
      }
    }, { threshold: 0.05 })
    clipWatcher.observe(host)

    raf = requestAnimationFrame(step)
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      clipWatcher.disconnect()
      removeEventListener('scroll', onScroll)
      host.removeEventListener('pointerdown', down)
      host.removeEventListener('pointermove', move)
      host.removeEventListener('pointerup', up)
      host.removeEventListener('pointercancel', up)
      host.removeEventListener('pointerenter', enter)
      host.removeEventListener('pointerleave', leave)
      for (const p of players) {
        p.video.pause()
        p.video.removeAttribute('src')
        p.video.load()
      }
    }
  }, [loopWidth])

  const cards = []
  for (let copy = 0; copy < copies; copy++)
    for (let i = 0; i < frames.length; i++) {
      const f = frames[i]
      const tilt = ((i * 7 + copy * 3) % 5) - 2 // a little crooked, like real ones
      cards.push(
        <figure key={copy + ':' + f.id} className="gal-card" style={{ ['--tilt' as string]: tilt * 0.9 + 'deg' }}>
          <span className="gal-peg" aria-hidden="true" />
          <div className="gal-photo">
            {f.kind === 'clip' ? <canvas data-clip={f.id} width={360} height={360} style={{ backgroundImage: `url(${f.src})` }} /> : <img src={f.src} alt={f.caption} loading="lazy" draggable={false} />}
          </div>
          <figcaption>{f.caption}</figcaption>
        </figure>,
      )
    }

  return (
    <div className="gal" ref={wrap} aria-label="Photos from UN City on a line. Drag to move it.">
      <svg className="gal-line" aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 100 10">
        <path d={`M0 ${LINE_Y / 10} Q50 ${LINE_Y / 10 + 1.4} 100 ${LINE_Y / 10}`} vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="gal-track" ref={trackEl} style={{ gap: GAP, paddingTop: LINE_Y }}>
        {cards}
      </div>
    </div>
  )
}
