import { useEffect, useRef, useState } from 'react'
import { local, passStore, sessionId, t0 } from '../lib/analytics'
import { bus, inView } from '../lib/util'
import { flyLogStore } from '../fly/log'
import './visit.css'

const NAMES: Record<string, string> = { top: 'Hero', journey: 'Journey', skills: 'Skills', sandbox: 'Sandbox', studio: 'Studio', report: 'Report', contact: 'Contact' }

export default function Report() {
  const [, force] = useState(0)
  const [zaps, setZaps] = useState(0)
  const [bounces, setBounces] = useState(0)
  const [flash, setFlash] = useState(false)
  const cm = useRef<HTMLCanvasElement>(null)
  const log = flyLogStore.use(s => s)
  const pass = passStore.use(s => s)

  useEffect(() => {
    const offs = [bus.on('fly:zap', (n: number) => setZaps(n)), bus.on('lid:bounce', (n: number) => setBounces(n)), bus.on('report:refresh', () => (setFlash(true), setTimeout(() => setFlash(false), 700), force(x => x + 1)))]
    const i = setInterval(() => inView(document.getElementById('report')) && force(x => x + 1), 2000)
    return () => {
      offs.forEach(o => o())
      clearInterval(i)
    }
  })

  useEffect(() => {
    const c = cm.current
    if (!c) return
    const r = c.getBoundingClientRect(),
      dpr = Math.min(2, devicePixelRatio || 1)
    c.width = r.width * dpr
    c.height = r.height * dpr
    const g = c.getContext('2d')!
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.fillStyle = 'rgba(255,255,255,.05)'
    for (let x = 0; x < r.width; x += 16) for (let y = 0; y < r.height; y += 16) g.fillRect(x, y, 1, 1)
    g.globalCompositeOperation = 'lighter'
    for (const p of local.clicks) {
      const x = p.x * r.width,
        y = p.y * r.height,
        gr = g.createRadialGradient(x, y, 0, x, y, 26)
      gr.addColorStop(0, 'rgba(255,120,80,.55)')
      gr.addColorStop(0.5, 'rgba(255,190,80,.18)')
      gr.addColorStop(1, 'rgba(255,190,80,0)')
      g.fillStyle = gr
      g.beginPath()
      g.arc(x, y, 26, 0, 7)
      g.fill()
    }
    g.globalCompositeOperation = 'source-over'
    if (!local.clicks.length) {
      g.fillStyle = 'rgba(216,225,238,.5)'
      g.font = '500 11px "JetBrains Mono", monospace'
      g.textAlign = 'center'
      g.fillText('click anywhere on the page', r.width / 2, r.height / 2)
    }
  })

  const secs = Math.floor((Date.now() - t0) / 1000)
  const sections = Object.keys(NAMES).map(id => [id, local.sections.get(id) || 0] as const)
  const mx = Math.max(1, ...sections.map(s => s[1]))
  return (
    <section id="report" aria-labelledby="rep-h">
      <div className="sec-head">
        <span className="eyebrow">The fly is also the analyst</span>
        <h2 className="title" id="rep-h">
          Your visit, <span className="ty" data-ok="measured" data-bad="meausred">measured</span> live
        </h2>
        <p className="lede">Every visit is logged as a session: how far you scrolled, where you clicked, which sections held you, which apps you opened. {pass ? `You’re logged as ${pass.name}.` : 'You’re anonymous until you take a visitor pass.'}</p>
      </div>
      <div className={'report-kpis' + (flash ? ' flash' : '')} id="reportKpis">
        <div className="card rk" data-solid>
          <div className="v">{Math.round(local.maxDepth * 100)}%</div>
          <div className="l">Scroll depth</div>
        </div>
        <div className="card rk" data-solid>
          <div className="v">
            {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, '0')}
          </div>
          <div className="l">Time on page</div>
        </div>
        <div className="card rk" data-solid>
          <div className="v">{local.clicks.length}</div>
          <div className="l">Clicks · {local.cta} on buttons</div>
        </div>
        <div className="card rk" data-solid>
          <div className="v">{local.apps.size}</div>
          <div className="l">Sandbox apps opened</div>
        </div>
      </div>
      <div className="report">
        <div className="card laptop" data-solid>
          <span className="eyebrow">Where you clicked on your screen</span>
          <div className="lp-screen">
            <canvas ref={cm} aria-label="Map of your clicks across the screen" />
          </div>
          <div className="lp-base" />
        </div>
        <div className="card secrows" data-solid>
          <span className="eyebrow">Time in each section</span>
          {sections.map(([id, t]) => (
            <div className="secrow" key={id}>
              <span>{NAMES[id]}</span>
              <span className="bar">
                <i style={{ width: (t / mx) * 100 + '%' }} />
              </span>
              <span className="s">{t}s</span>
              <span>{t > 2 ? <span className="chip green">seen</span> : <span className="chip">not yet</span>}</span>
            </div>
          ))}
          <p className="note-ex mono">
            session {sessionId.slice(0, 8)} · fly zaps {zaps} · lid bounces {bounces}
          </p>
        </div>
        <div className="card flylog" data-solid>
          <span className="eyebrow">Fly changelog</span>
          <ul>
            {log.map((l, i) => (
              <li key={i}>
                <time>{l.t}</time>
                <span>{l.text}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
