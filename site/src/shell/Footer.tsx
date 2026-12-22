import { useEffect, useRef, useState } from 'react'
import { optOutStore } from '../lib/analytics'
import { Arrow } from './Navigation'

/** Pointer-driven line, inspired by Annnimate's Elastic Divider. Sleeps at rest. */
function ElasticDivider() {
  const root = useRef<HTMLDivElement>(null)
  const path = useRef<SVGPathElement>(null)
  useEffect(() => {
    const node = root.current!, line = path.current!
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0, displacement = 0, velocity = 0, x = 500, previous = 0
    const draw = () => line.setAttribute('d', `M 0 40 Q ${x} ${40 + displacement} 1000 40`)
    const tick = (now: number) => {
      const dt = Math.min((now - previous) / 16.667 || 1, 2)
      previous = now
      velocity += -displacement * .09 * dt
      velocity *= Math.pow(.78, dt)
      displacement += velocity * dt
      draw()
      if (Math.abs(displacement) + Math.abs(velocity) > .1) frame = requestAnimationFrame(tick)
      else { displacement = 0; draw(); frame = 0 }
    }
    const move = (event: PointerEvent) => {
      if (motion.matches || event.pointerType !== 'mouse') return
      cancelAnimationFrame(frame)
      frame = 0
      const rect = node.getBoundingClientRect()
      x = Math.max(50, Math.min(950, (event.clientX - rect.left) / rect.width * 1000))
      displacement = Math.max(-38, Math.min(38, (event.clientY - rect.top - rect.height / 2) * 1.4))
      velocity = 0
      draw()
    }
    const release = () => { if (!frame && !motion.matches) { previous = performance.now(); frame = requestAnimationFrame(tick) } }
    const reset = () => { if (motion.matches) { cancelAnimationFrame(frame); frame = 0; displacement = 0; draw() } }
    node.addEventListener('pointermove', move)
    node.addEventListener('pointerleave', release)
    motion.addEventListener('change', reset)
    return () => { cancelAnimationFrame(frame); node.removeEventListener('pointermove', move); node.removeEventListener('pointerleave', release); motion.removeEventListener('change', reset) }
  }, [])
  return <div className="elastic-divider" ref={root} aria-hidden="true"><svg viewBox="0 0 1000 80" preserveAspectRatio="none"><path ref={path} d="M 0 40 Q 500 40 1000 40" /></svg><span>Thanks for stopping by.</span><span>Make yourself at home.</span></div>
}

function CopenhagenTime() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => { const timer = setInterval(() => setNow(new Date()), 60_000); return () => clearInterval(timer) }, [])
  return <time dateTime={now.toISOString()}>{now.toLocaleTimeString('en-GB', { timeZone: 'Europe/Copenhagen', hour: '2-digit', minute: '2-digit', hour12: false })}</time>
}

export default function Footer() {
  const opted = optOutStore.use(value => value)
  return <footer className="home-footer" aria-labelledby="footer-heading">
    <ElasticDivider />
    <div className="footer-card" data-reveal>
      <div className="footer-top">
        <div className="footer-invite">
          <span className="eyebrow">The door is always open</span>
          <h2 id="footer-heading">Good things start<br />with a <span>hello.</span></h2>
          <a className="footer-email" href="mailto:hajmal@wisc.edu" data-cta="Footer · email">hajmal@wisc.edu <Arrow /></a>
        </div>
        <div className="footer-directory">
          <div><span className="eyebrow">Around here</span><a href="#journey">Journey</a><a href="#sandbox">Sandbox</a><a href="#studio">Studio</a><a href="#endorsements">Endorsements</a></div>
          <div><span className="eyebrow">Elsewhere</span><a href="https://github.com/oyehroonn" target="_blank" rel="noreferrer" data-cta="Footer · GitHub">GitHub <Arrow /></a><a href="https://www.linkedin.com/in/harooon-ajmal" target="_blank" rel="noreferrer" data-cta="Footer · LinkedIn">LinkedIn <Arrow /></a><a href="/docs/Haroon-Ajmal-Resume.pdf" target="_blank" rel="noreferrer" data-cta="Footer · resume">Résumé <Arrow /></a></div>
        </div>
      </div>
      <div className="footer-location"><span><i aria-hidden="true" /> Copenhagen, DK <CopenhagenTime /></span><span>Lahore → Madison → Copenhagen</span></div>
      <div className="footer-wordmark" aria-hidden="true">haroon<span>@</span>home</div>
    </div>
    <div className="footer-bottom">
      <span>© {new Date().getFullYear()} Haroon Ajmal</span>
      <div className="footer-privacy"><span>Anonymous visit logging.</span><button type="button" aria-pressed={opted} onClick={() => optOutStore.set(value => !value)}>{opted ? 'Off · turn on' : 'On · turn off'}</button></div>
      <a className="footer-source" href="https://github.com/oyehroonn/haroons-home/fork" target="_blank" rel="noreferrer" data-cta="Footer · fork">Fully open source · Fork now <Arrow /></a>
      <a href="/static/">Text version</a>
      <a href="#top" className="back-top">Back to top <span aria-hidden="true">↑</span></a>
    </div>
  </footer>
}
