import { useState } from 'react'
import { flush, local, passStore, t0, track } from '../lib/analytics'
import { bus } from '../lib/util'
import { os } from '../sandbox/os-store'
import './visit.css'

export default function TapOut() {
  const pass = passStore.use(s => s)
  const [state, setState] = useState<'idle' | 'tapping' | 'done'>('idle')
  const [lines, setLines] = useState<{ c: string; t: string }[]>([{ c: 'm', t: 'reader: waiting for a badge…' }])

  const tap = () => {
    if (state !== 'idle') return
    setState('tapping')
    const secs = Math.round((Date.now() - t0) / 1000)
    track('tap_out', { secs, depth: Math.round(local.maxDepth * 100), apps: [...local.apps], sections: Object.fromEntries(local.sections) })
    flush()
    try {
      const A = new AudioContext(),
        o = A.createOscillator(),
        g = A.createGain()
      o.frequency.value = 1760
      g.gain.setValueAtTime(0.0001, A.currentTime)
      g.gain.exponentialRampToValueAtTime(0.1 * Math.max(0.2, os.get().volume), A.currentTime + 0.56)
      g.gain.exponentialRampToValueAtTime(0.0001, A.currentTime + 0.78)
      o.connect(g).connect(A.destination)
      o.start(A.currentTime + 0.55)
      o.stop(A.currentTime + 0.8)
    } catch {
      /* no audio */
    }
    const L = [
      { c: 'c', t: '$ ssh haroon@home' },
      { c: 'g', t: pass ? `✓ visitor pass ${pass.no} accepted · ${pass.name}` : '✓ anonymous visitor signed out' },
      { c: '', t: `you spent ${Math.floor(secs / 60)}m ${secs % 60}s here, saw ${[...local.sections.values()].filter(v => v > 2).length} sections, opened ${local.apps.size} apps` },
      { c: '', t: 'LinkedIn   linkedin.com/in/harooon-ajmal' },
      { c: '', t: 'GitHub     github.com/oyehroonn' },
      { c: '', t: 'Email      hajmal@wisc.edu' },
      { c: 'g', t: 'Session closed. Thanks for coming by.' },
    ]
    setTimeout(() => {
      setState('done')
      setLines([])
      L.forEach((l, i) => setTimeout(() => setLines(x => [...x, l]), i * 260))
    }, 750)
  }

  return (
    <section id="contact" aria-labelledby="c-h">
      <div className="sec-head">
        <span className="eyebrow">Badge out</span>
        <h2 className="title" id="c-h">
          {pass ? `Tap out, ${pass.name.split(' ')[0]}. Here’s how to reach me.` : 'Tap out, and here’s how to reach me.'}
        </h2>
      </div>
      <div className="contact">
        <div className={'card reader ' + state} data-solid>
          <div className="rd">
            <div className={'mini' + (pass ? ' guest' : '')} />
            <div className="led" />
            <div className="wave" />
          </div>
          <button type="button" className="btn primary" onClick={tap} data-cta="Contact · tap out">
            {state === 'done' ? 'Signed out' : pass ? 'Tap my visitor pass' : 'Tap out'}
          </button>
          {!pass && (
            <button type="button" className="btn ghost" onClick={() => bus.emit('pass:open')}>
              Get a pass first
            </button>
          )}
        </div>
        <div className="outterm" aria-live="polite">
          {lines.map((l, i) => (
            <div key={i} className={l.c}>
              {l.t}
            </div>
          ))}
          <div className="links">
            <a href="https://www.linkedin.com/in/harooon-ajmal" target="_blank" rel="noreferrer" data-cta="Contact · LinkedIn">
              LinkedIn
            </a>
            <a href="https://github.com/oyehroonn" target="_blank" rel="noreferrer" data-cta="Contact · GitHub">
              GitHub
            </a>
            <a href="mailto:hajmal@wisc.edu" data-cta="Contact · email">
              hajmal@wisc.edu
            </a>
            <a href="/docs/Haroon-Ajmal-Resume.pdf" target="_blank" rel="noreferrer" data-cta="Contact · resume">
              Resume (PDF)
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
