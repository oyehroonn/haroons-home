import { memo, useEffect, useRef, useState } from 'react'
import OSBase from './OS'
import { reduceMotion } from '../lib/util'
import { track } from '../lib/analytics'
import './sandbox.css'

/** A thin laptop, lid closed, that opens as you scroll and becomes a working machine. */
const OS = memo(OSBase)

export default function Sandbox() {
  const sec = useRef<HTMLElement>(null)
  const [p, setP] = useState(reduceMotion ? 1 : 0)
  const [open, setOpen] = useState(reduceMotion)
  useEffect(() => {
    if (reduceMotion) return
    const on = () => {
      const r = sec.current!.getBoundingClientRect()
      const total = Math.max(1, r.height - innerHeight)
      const v = Math.min(1, Math.max(0, -r.top / (total * 0.62)))
      setP(v)
      if (v >= 1 && !open) {
        setOpen(true)
        track('sandbox_opened')
      }
    }
    on()
    addEventListener('scroll', on, { passive: true })
    addEventListener('resize', on)
    return () => {
      removeEventListener('scroll', on)
      removeEventListener('resize', on)
    }
  }, [open])
  const e = open ? 1 : 1 - Math.pow(1 - p, 2.2)
  const lid = 90 - 90 * e
  const tilt = 24 * (1 - e)
  return (
    <section tabIndex={-1} id="sandbox" ref={sec} className={'sandbox bleed' + (open ? ' is-open' : '')} aria-labelledby="sb-h">
      <div className="sb-sticky">
        <div className="sb-copy" style={{ opacity: open ? 0.9 : 1 - e * 0.15 }}>
          <span className="eyebrow">04 / Built to be used</span>
          <h2 id="sb-h">Two tools I built. Try them.</h2>
          <p className="sb-sub">{open ? 'Forecast Lab and Site X-ray are in the dock.' : 'Scroll to open the lid.'}</p>
        </div>
        <div className="mb-stage">
          <div className="mb-scene" style={open ? undefined : { transform: `translateY(calc(var(--H) * ${(-0.95 * (1 - e)).toFixed(3)})) rotateX(${tilt}deg)` }}>
            <div className="mb-lid" style={open ? undefined : { transform: `rotateX(${lid}deg)` }}>
              <div className="mb-lid-back" aria-hidden="true">
                <span className="bars">
                  <i />
                  <i />
                  <i />
                </span>
              </div>
              <div className="mb-screen">
                <div className="mb-notch" aria-hidden="true" />
                <div className="mb-display" style={{ pointerEvents: open ? 'auto' : 'none' }} inert={!open}>
                  <OS live={open} />
                </div>
                <div className="mb-glare" aria-hidden="true" style={{ opacity: 1 - e * 0.85 }} />
              </div>
            </div>
            <div className="mb-deck" aria-hidden="true" style={{ opacity: open ? 0 : 1 }} />
            <div className="mb-base" aria-hidden="true">
              <i />
            </div>
          </div>
          <div className="mb-shadow" aria-hidden="true" />
        </div>
      </div>
    </section>
  )
}
