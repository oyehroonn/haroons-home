import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { CITY, DISTRICTS, LANG, SNAPSHOT, TOTAL_COMMITS, cityStore, pretty, readmeFor, replayDate, type Building } from './layout'
import { bus, reduceMotion } from '../lib/util'
import { track } from '../lib/analytics'
import './city.css'

const CityScene = lazy(() => import('./CityScene'))
const byId = new Map(CITY.buildings.map(b => [b.id, b]))
const ordered = [...CITY.buildings].sort((a, b) => b.h - a.h)

/** The visual README: a cross-section of the building plus what the repo is. */
function Panel({ b }: { b: Building }) {
  const floor = cityStore.use(s => s.floor)
  const r = b.repo
  const rd = readmeFor(r)
  const all = Object.entries(r.languages as unknown as Record<string, number>).sort((a, b) => b[1] - a[1])
  const lt = all.reduce((s, [, v]) => s + v, 0) || 1
  const langs = all.filter(([, v]) => v / lt >= 0.01)
  const wk = r.weekly.length ? r.weekly : Array(52).fill(0)
  const wmax = Math.max(1, ...wk)
  const H = 150,
    W = 120
  const i = ordered.findIndex(x => x.id === b.id)
  const step = (d: number) => bus.emit('city:select', ordered[(i + d + ordered.length) % ordered.length].id)
  return (
    <aside className="rc-panel" aria-label={`${pretty(r.name)}: visual README`}>
      <div className="rc-p-top">
        <span className="rc-chip" style={{ ['--c' as any]: b.district.color }}>
          {b.district.name}
        </span>
        <span className="rc-chip" style={{ ['--c' as any]: b.color }}>
          {r.language}
        </span>
        <button type="button" className="rc-x" aria-label="Close" onClick={() => bus.emit('city:select', null)}>
          ×
        </button>
      </div>
      <h3>{pretty(r.name)}</h3>
      <p className="rc-raw">
        oyehroonn/{r.name}
        {b.crane && <span className="rc-live"> · under construction</span>}
      </p>
      <p className="rc-sum">{rd.summary}</p>
      <p className="rc-src">{rd.source}</p>

      <div className="rc-elev">
        <svg viewBox={`0 0 ${W} ${H}`} className="rc-elev-svg" aria-hidden="true">
          {b.floors.map((f, k) => {
            const y0 = H - ((f.y + f.h) / b.h) * (H - 8),
              hh = (f.h / b.h) * (H - 8)
            const w = W * 0.78 * f.s
            return <rect key={k} x={(W - w) / 2} y={y0} width={w} height={Math.max(2, hh - 1.5)} rx="1.5" className={floor === k ? 'on' : ''} style={{ ['--c' as any]: b.color }} />
          })}
          <line x1="0" x2={W} y1={H - 0.5} y2={H - 0.5} />
        </svg>
        <ol className="rc-floors">
          {[...b.floors].reverse().map((f, j) => {
            const k = b.floors.length - 1 - j
            return (
              <li key={k} className={floor === k ? 'on' : ''} onPointerEnter={() => cityStore.set(s => ({ ...s, floor: k }))} onPointerLeave={() => cityStore.set(s => ({ ...s, floor: null }))}>
                <span className="mono">L{k}</span>
                <b>{f.name}/</b>
                <em>{f.files.toLocaleString()} files</em>
              </li>
            )
          })}
        </ol>
      </div>

      <div className="rc-stats">
        <div>
          <b>{r.commits}</b>
          <span>commits</span>
        </div>
        <div>
          <b>{r.files.toLocaleString()}</b>
          <span>files</span>
        </div>
        <div>
          <b>{r.created.slice(0, 7)}</b>
          <span>broke ground</span>
        </div>
        <div>
          <b>{r.pushed.slice(5)}</b>
          <span>last push</span>
        </div>
      </div>

      {langs.length > 0 && (
        <div className="rc-langs">
          <div className="rc-lbar">
            {langs.map(([l, v]) => (
              <i key={l} style={{ width: (v / lt) * 100 + '%', background: LANG[l] || '#5F6673' }} title={l} />
            ))}
          </div>
          <p>
            {langs.slice(0, 4).map(([l, v]) => (
              <span key={l}>
                <i style={{ background: LANG[l] || '#5F6673' }} />
                {l} {((v / lt) * 100).toFixed(0)}%
              </span>
            ))}
          </p>
        </div>
      )}

      <div className="rc-act">
        <span className="rc-lab">Commits per week · last 52 weeks</span>
        <div className="rc-spark">
          {wk.map((v, k) => (
            <i key={k} style={{ height: 2 + (v / wmax) * 30, opacity: v ? 1 : 0.25, background: v ? b.color : undefined }} />
          ))}
        </div>
      </div>

      {r.readme.headings.length > 1 && (
        <div className="rc-toc">
          <span className="rc-lab">README contents</span>
          <p>
            {r.readme.headings.slice(1, 8).map(h => (
              <span key={h}>{h.replace(/[^\w\s&→·'’()/.-]/g, '').trim()}</span>
            ))}
          </p>
        </div>
      )}

      <div className="rc-log">
        <span className="rc-lab">git log</span>
        {r.recent.slice(0, 4).map(c => (
          <p key={c.sha}>
            <span className="rc-sha">{c.sha}</span> {c.msg} <em>{c.date.slice(5)}</em>
          </p>
        ))}
      </div>

      <div className="rc-p-foot">
        <a className="rc-btn primary" href={r.url} target="_blank" rel="noreferrer" onClick={() => track('city_repo_open', { repo: r.name })}>
          Open on GitHub ↗
        </a>
        <button type="button" className="rc-btn" onClick={() => step(-1)} aria-label="Previous building">
          ←
        </button>
        <button type="button" className="rc-btn" onClick={() => step(1)} aria-label="Next building">
          →
        </button>
      </div>
    </aside>
  )
}

export default function RepoCity() {
  const sec = useRef<HTMLElement>(null)
  const prog = useRef(reduceMotion ? 1 : 0)
  const [p, setP] = useState(prog.current)
  const [mount, setMount] = useState(false)
  const [active, setActive] = useState(false)
  const st = cityStore.use(s => s)
  const open = st.open || reduceMotion

  // fetch the scene early, mount it ~2 screens ahead (it warms up off screen), render only near the viewport
  useEffect(() => {
    const early = setTimeout(() => import('./CityScene'), 2500)
    const near = new IntersectionObserver(([e]) => e.isIntersecting && setMount(true), { rootMargin: '1600px 0px' })
    const vis = new IntersectionObserver(([e]) => setActive(e.isIntersecting), { rootMargin: '250px 0px' })
    near.observe(sec.current!)
    vis.observe(sec.current!)
    return () => {
      clearTimeout(early)
      near.disconnect()
      vis.disconnect()
    }
  }, [])

  useEffect(() => {
    if (reduceMotion) {
      cityStore.set(s => ({ ...s, open: true }))
      return
    }
    const on = () => {
      const r = sec.current!.getBoundingClientRect()
      const total = Math.max(1, r.height - innerHeight)
      const v = Math.min(1, Math.max(0, -r.top / (total * 0.7)))
      if (cityStore.get().open) return
      prog.current = v
      setP(v)
      if (v >= 1) {
        cityStore.set(s => ({ ...s, open: true }))
        track('city_opened')
      }
    }
    on()
    addEventListener('scroll', on, { passive: true })
    return () => removeEventListener('scroll', on)
  }, [])

  useEffect(() => {
    const offs = [
      bus.on('city:select', (id: string | null) => {
        cityStore.set(s => ({ ...s, sel: id, floor: null }))
        bus.emit('city:fly', id ? byId.get(id) : null)
        if (id) track('city_select', { repo: id })
      }),
    ]
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && cityStore.get().sel) bus.emit('city:select', null)
    }
    addEventListener('keydown', key)
    return () => {
      offs.forEach(f => f())
      removeEventListener('keydown', key)
    }
  }, [])

  // replay the year: the city grows in the order repos were created
  const replay = () => {
    if (cityStore.get().replay != null) return
    bus.emit('city:select', null)
    track('city_replay')
    const t0 = performance.now(),
      D = 9000
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / D)
      cityStore.set(s => ({ ...s, replay: t }))
      if (t < 1) requestAnimationFrame(tick)
      else setTimeout(() => cityStore.set(s => ({ ...s, replay: null })), 900)
    }
    requestAnimationFrame(tick)
  }

  const sel = st.sel ? byId.get(st.sel) : null
  const hov = st.hover && st.hover !== st.sel ? byId.get(st.hover) : null
  return (
    <section tabIndex={-1} id="city" ref={sec} className={'rc bleed' + (open ? ' is-open' : '')} aria-labelledby="rc-h">
      <div className="rc-sticky">
        <div className="rc-canvas">
          {mount && (
            <Suspense fallback={<div className="rc-loading mono">raising the city…</div>}>
              <CityScene prog={prog} open={open} blueprint={st.blueprint} active={active} />
            </Suspense>
          )}
        </div>

        <div className="rc-copy" style={{ opacity: open ? 0 : Math.max(0, 1 - p * 2.2), transform: `translateY(${-p * 40}px)` }}>
          <span className="eyebrow">03 / Work, in public</span>
          <h2 id="rc-h">Every repo, built to scale.</h2>
          <p>A year of commits is the ground plan. Scroll and the buildings go up.</p>
        </div>

        <div className="rc-hud mono" aria-hidden={!open}>
          <b>REPO_CITY</b>
          <span>
            github.com/oyehroonn · {CITY.buildings.length} public repos · {TOTAL_COMMITS.toLocaleString()} commits · snapshot {SNAPSHOT}
          </span>
          {st.replay != null && <span className="rc-date">{replayDate(st.replay)}</span>}
        </div>

        {open && (
          <>
            <div className="rc-ctl" role="toolbar" aria-label="City controls">
              <button type="button" onClick={() => bus.emit('city:select', null)}>
                Overview
              </button>
              <button type="button" aria-pressed={st.blueprint} onClick={() => (cityStore.set(s => ({ ...s, blueprint: !s.blueprint })), track('city_blueprint'))}>
                Blueprint
              </button>
              <button type="button" aria-pressed={st.replay != null} onClick={replay}>
                {st.replay != null ? 'Replaying…' : 'Replay year'}
              </button>
              <span className="rc-sep" />
              <button type="button" aria-label="Rotate left" onClick={() => bus.emit('city:orbit', 0.5)}>
                ⟲
              </button>
              <button type="button" aria-label="Rotate right" onClick={() => bus.emit('city:orbit', -0.5)}>
                ⟳
              </button>
              <button type="button" aria-label="Zoom in" onClick={() => bus.emit('city:zoom', 1)}>
                +
              </button>
              <button type="button" aria-label="Zoom out" onClick={() => bus.emit('city:zoom', -1)}>
                −
              </button>
            </div>

            <div className="rc-legend">
              <span className="rc-lab">Districts</span>
              {DISTRICTS.map(d => (
                <button key={d.id} type="button" style={{ ['--c' as any]: d.color }} onClick={() => bus.emit('city:district', d.id)}>
                  <i />
                  {d.name}
                  <em>{d.repos.length}</em>
                </button>
              ))}
              <p className="rc-key">
                height = commits · footprint = files · floors = top-level folders · glow = last 8 weeks · crane = pushed this fortnight
              </p>
            </div>

            <p className="rc-hint mono">{sel ? 'Hover a floor in the panel to light it up. Esc to leave.' : 'Drag to orbit · click a building to read it'}</p>
          </>
        )}

        {hov && !sel && (
          <div className="rc-hover">
            <b>{pretty(hov.repo.name)}</b>
            <span className="mono">
              {hov.repo.commits} commits · {hov.repo.files.toLocaleString()} files · {hov.repo.language}
            </span>
          </div>
        )}
        {sel && <Panel key={sel.id} b={sel} />}
      </div>
    </section>
  )
}
