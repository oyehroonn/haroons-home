import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react'
import { CLIPS, fmt, type ClipT } from './clips'
import { seeded } from '../lib/util'

/* ---------- shared ---------- */

/** Muted inline loop that only plays while it's on screen. */
function Clip({ clip, play = true, className = '', vref, loop = true, onTime, scrub }: { clip: ClipT; play?: boolean; className?: string; vref?: RefObject<HTMLVideoElement | null>; loop?: boolean; onTime?: (t: number) => void; scrub?: boolean }) {
  const own = useRef<HTMLVideoElement>(null)
  const ref = vref || own
  useEffect(() => {
    const v = ref.current!
    if (!play) {
      v.pause()
      return
    }
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()), { threshold: 0.25 })
    io.observe(v)
    return () => io.disconnect()
  }, [play, ref])
  return (
    <video
      ref={ref}
      className={'lx-video ' + className}
      src={scrub ? '/lab/clips/arrival-scrub.mp4' : clip.src}
      poster={clip.poster}
      muted
      playsInline
      loop={loop}
      preload={play ? 'metadata' : 'none'}
      onTimeUpdate={onTime ? e => onTime(e.currentTarget.currentTime) : undefined}
    />
  )
}

const PICKS_KEY = 'lab_picks'
function loadPicks(): number[] {
  try {
    return JSON.parse(localStorage.getItem(PICKS_KEY) || '[]')
  } catch {
    return []
  }
}

function Approach({ n, name, idea, picks, toggle, children, dark }: { n: number; name: string; idea: string; picks: number[]; toggle: (n: number) => void; children: ReactNode; dark?: boolean }) {
  const on = picks.includes(n)
  return (
    <section className={'lx' + (dark ? ' lx-dark' : '')} id={'a' + n}>
      <header className="lx-head">
        <span className="lx-n">{String(n).padStart(2, '0')}</span>
        <div>
          <h2>{name}</h2>
          <p>{idea}</p>
        </div>
        <button type="button" className={'lx-pick' + (on ? ' on' : '')} aria-pressed={on} onClick={() => toggle(n)}>
          {on ? '★ Picked' : '☆ Pick'}
        </button>
      </header>
      <div className="lx-body">{children}</div>
    </section>
  )
}

/* ---------- 01 git log --video ---------- */

function GitLog() {
  const [open, setOpen] = useState(0)
  const [sel, setSel] = useState(0)
  const key = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') setSel(s => Math.min(CLIPS.length - 1, s + 1))
    else if (e.key === 'ArrowUp') setSel(s => Math.max(0, s - 1))
    else if (e.key === 'Enter' || e.key === ' ') setOpen(o => (o === sel ? -1 : sel))
    else return
    e.preventDefault()
  }
  const sorted = [...CLIPS].sort((a, b) => b.date.localeCompare(a.date))
  return (
    <div className="term" tabIndex={0} onKeyDown={key} aria-label="Terminal. Arrow keys to move, Enter to play.">
      <div className="term-bar">
        <i />
        <i />
        <i />
        <span>haroon@un-city — zsh — 96×32</span>
      </div>
      <div className="term-body">
        <p>
          <span className="t-dim">~/life</span> <span className="t-acc">(main)</span> $ git log --video --since=2026-06
        </p>
        {sorted.map((c, i) => (
          <div key={c.id}>
            <button type="button" className={'t-row' + (sel === i ? ' sel' : '')} onClick={() => (setSel(i), setOpen(o => (o === i ? -1 : i)))}>
              <span className="t-y">{c.hash}</span> {i === 0 && <span className="t-head">(HEAD → main) </span>}
              <span>{c.msg}</span>
              <span className="t-dim">
                {' '}
                · {c.date} {c.time} · {c.place}
              </span>
              <span className="t-play">{open === i ? '▾ playing' : '▸ play'}</span>
            </button>
            {open === i && (
              <div className="t-clip">
                <Clip clip={c} className={c.land ? 'land' : ''} />
                <div className="t-meta">
                  <span>commit {c.hash}</span>
                  <span>Author: Haroon Ajmal</span>
                  <span>Date: {c.date}</span>
                  <span className="t-msg">{c.lines[0].text}</span>
                  <span className="t-dim">
                    +{Math.round(c.dur * 24)} frames · {c.dur.toFixed(1)}s · muted
                  </span>
                </div>
              </div>
            )}
          </div>
        ))}
        <p>
          <span className="t-dim">~/life</span> <span className="t-acc">(main)</span> $ <span className="t-caret" />
        </p>
      </div>
    </div>
  )
}

/* ---------- 02 contribution graph archive ---------- */

function GraphArchive() {
  const days = useMemo(() => {
    const r = seeded(7)
    const end = new Date('2026-10-28T00:00:00')
    const start = new Date(end)
    start.setDate(start.getDate() - 364)
    const out: { date: string; level: number; clip?: ClipT }[] = []
    for (const d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const iso = d.toISOString().slice(0, 10)
      const v = r()
      out.push({ date: iso, level: v > 0.86 ? 4 : v > 0.7 ? 3 : v > 0.52 ? 2 : v > 0.34 ? 1 : 0, clip: CLIPS.find(c => c.date === iso) })
    }
    return { out, lead: start.getDay() }
  }, [])
  const [hover, setHover] = useState<{ clip: ClipT; x: number; y: number } | null>(null)
  const wrap = useRef<HTMLDivElement>(null)
  return (
    <div className="ga" ref={wrap}>
      <div className="ga-grid">
        {Array.from({ length: days.lead }, (_, i) => (
          <i key={'p' + i} className="pad" />
        ))}
        {days.out.map(d =>
          d.clip ? (
            <button
              key={d.date}
              type="button"
              className="ga-film"
              aria-label={`${d.clip.title}, ${d.date}`}
              onPointerEnter={e => {
                const r = e.currentTarget.getBoundingClientRect(),
                  w = wrap.current!.getBoundingClientRect()
                setHover({ clip: d.clip!, x: r.left - w.left + r.width / 2, y: r.top - w.top })
              }}
              onPointerLeave={() => setHover(null)}
              onFocus={e => {
                const r = e.currentTarget.getBoundingClientRect(),
                  w = wrap.current!.getBoundingClientRect()
                setHover({ clip: d.clip!, x: r.left - w.left + r.width / 2, y: r.top - w.top })
              }}
              onBlur={() => setHover(null)}
            />
          ) : (
            <i key={d.date} className={'l' + d.level} />
          ),
        )}
      </div>
      <div className="ga-foot">
        <span>
          <b className="ga-dot" /> {CLIPS.length} days have footage. Hover one.
        </span>
        <span className="mono">github.com/oyehroonn · contributions + camera roll</span>
      </div>
      {hover && (
        <div className="ga-pop" style={{ left: Math.min(Math.max(hover.x, 120), (wrap.current?.clientWidth || 999) - 120), top: hover.y }}>
          <Clip clip={hover.clip} className={hover.clip.land ? 'land' : ''} />
          <div>
            <b>{hover.clip.title}</b>
            <span className="mono">
              {hover.clip.date} · {hover.clip.hash}
            </span>
          </div>
        </div>
      )}
    </div>
  )
}

/* ---------- 03 CI pipeline reel ---------- */

function Pipeline() {
  const order = ['arrival', 'stairs', 'desk', 'atrium', 'people'].map(id => CLIPS.find(c => c.id === id)!)
  const [i, setI] = useState(0)
  const [t, setT] = useState(0)
  const [run, setRun] = useState(true)
  const v = useRef<HTMLVideoElement>(null)
  const c = order[i]
  useEffect(() => {
    const el = v.current
    if (!el) return
    el.currentTime = 0
    if (run) el.play().catch(() => {})
  }, [i, run])
  const total = order.reduce((s, x) => s + x.dur, 0)
  const done = order.slice(0, i).reduce((s, x) => s + x.dur, 0) + t
  return (
    <div className="pl">
      <div className="pl-top">
        <span className="pl-badge">{i === order.length - 1 && t > c.dur - 0.3 ? '✓ passed' : run ? '● running' : '❚❚ paused'}</span>
        <span className="mono">workflow: life.yml · run #214 · trigger: push to main</span>
        <button type="button" className="pl-btn" onClick={() => setRun(r => !r)}>
          {run ? 'Pause' : 'Resume'}
        </button>
      </div>
      <ol className="pl-stages">
        {order.map((s, k) => (
          <li key={s.id} className={k < i ? 'ok' : k === i ? 'now' : ''}>
            <button type="button" onClick={() => (setI(k), setRun(true))}>
              <span className="pl-ico">{k < i ? '✓' : k === i ? <span className="pl-spin" /> : '○'}</span>
              <span>
                <b>{s.stage}</b>
                <em>{s.title}</em>
              </span>
              <span className="mono">{k < i ? s.dur.toFixed(1) + 's' : k === i ? t.toFixed(1) + 's' : '—'}</span>
            </button>
          </li>
        ))}
      </ol>
      <div className="pl-prog">
        <b style={{ width: (done / total) * 100 + '%' }} />
      </div>
      <div className="pl-view">
        <video
          ref={v}
          className={'lx-video' + (c.land ? ' land' : '')}
          src={c.src}
          poster={c.poster}
          muted
          playsInline
          onTimeUpdate={e => setT(e.currentTarget.currentTime)}
          onEnded={() => {
            if (i < order.length - 1) setI(i + 1)
            else setRun(false)
          }}
        />
        <pre className="pl-log">
          {order
            .slice(0, i + 1)
            .map((s, k) => `[${fmt(order.slice(0, k).reduce((a, x) => a + x.dur, 0))}] ${k < i ? '✓' : '›'} ${s.stage.toLowerCase()}: ${s.msg}`)
            .join('\n')}
          {'\n'}
          {`[${fmt(done)}] ${c.lines.filter(l => l.t <= t).slice(-1)[0]?.text || ''}`}
        </pre>
      </div>
    </div>
  )
}

/* ---------- 04 dual-cam devlog ---------- */

const DIFF = [
  { t: 0.2, s: ' ', code: 'def forecast_stage(df, stage):' },
  { t: 0.6, s: '-', code: '    y = df[f"{stage}_days"]' },
  { t: 1.0, s: '+', code: '    y = np.log1p(df[f"{stage}_days"])        # right-skewed target' },
  { t: 1.5, s: '+', code: '    model = xgb.XGBRegressor(max_depth=6, reg_lambda=2.0)' },
  { t: 2.0, s: '+', code: '    model.fit(X_train, y_train, eval_set=[(X_val, y_val)])' },
  { t: 2.6, s: '+', code: '    smear = np.mean(np.exp(resid))            # Duan’s smearing' },
  { t: 3.2, s: '+', code: '    return np.expm1(model.predict(X)) * smear' },
]

function DualCam() {
  const desk = CLIPS.find(c => c.id === 'desk')!
  const face = CLIPS.find(c => c.id === 'stairs')!
  const [t, setT] = useState(0)
  return (
    <div className="dc">
      <div className="dc-cam">
        <Clip clip={desk} onTime={setT} />
        <div className="dc-pip">
          <Clip clip={face} />
        </div>
        <span className="dc-rec">● REC {fmt(t)}</span>
      </div>
      <div className="dc-ed">
        <div className="dc-tabs">
          <span className="on">forecast.py</span>
          <span>features.sql</span>
          <span>eval.ipynb</span>
        </div>
        <pre>
          {DIFF.map((d, i) => (
            <span key={i} className={'dc-line ' + (d.s === '+' ? 'add' : d.s === '-' ? 'del' : '') + (t >= d.t ? ' on' : '')}>
              <em>{i + 41}</em>
              <b>{d.s}</b>
              {d.code}
              {'\n'}
            </span>
          ))}
        </pre>
        <p className="dc-sub">{desk.lines.filter(l => l.t <= t).slice(-1)[0]?.text}</p>
        <p className="lx-note">Concept: the code is illustrative. The real version would pair a screen recording with the actual commit diff.</p>
      </div>
    </div>
  )
}

/* ---------- 05 moving polaroids ---------- */

function Polaroids() {
  const [on, setOn] = useState<string | null>(null)
  const tilt = [-5, 3.5, -2, 4.5, -3.5]
  return (
    <div className="pol-board">
      {CLIPS.map((c, i) => (
        <figure key={c.id} className={'pol' + (on === c.id ? ' on' : '')} style={{ ['--r' as any]: tilt[i] + 'deg' }} onPointerEnter={() => setOn(c.id)} onPointerLeave={() => setOn(null)} onClick={() => setOn(o => (o === c.id ? null : c.id))}>
          <span className="pol-pin" />
          <div className="pol-ph">
            <Clip clip={c} play={on === c.id} className={c.land ? 'land' : ''} />
          </div>
          <figcaption>
            {c.title}, {c.date.slice(5).replace('-', '/')}
          </figcaption>
        </figure>
      ))}
    </div>
  )
}

/* ---------- 06 Finder + QuickTime ---------- */

function Finder() {
  const [open, setOpen] = useState<ClipT | null>(null)
  const [t, setT] = useState(0)
  const [paused, setPaused] = useState(false)
  const v = useRef<HTMLVideoElement>(null)
  return (
    <div className="mac">
      <div className="mac-win">
        <div className="mac-bar">
          <i className="r" />
          <i className="y" />
          <i className="g" />
          <span>Clips — UN City</span>
        </div>
        <div className="mac-side">
          <span className="eyebrow">Favourites</span>
          <span className="on">🎞 Clips</span>
          <span>🗂 Projects</span>
          <span>📄 Résumé.pdf</span>
        </div>
        <div className="mac-grid">
          {CLIPS.map(c => (
            <button key={c.id} type="button" onDoubleClick={() => (setOpen(c), setPaused(false))} onClick={e => e.detail === 1 && window.matchMedia('(pointer:coarse)').matches && setOpen(c)}>
              <img src={c.poster} alt="" />
              <span>{c.id.toUpperCase()}.MOV</span>
              <em>{c.dur.toFixed(0)}s · 720p</em>
            </button>
          ))}
        </div>
        <p className="mac-hint">Double-click a clip</p>
      </div>
      {open && (
        <div className="qt">
          <div className="mac-bar">
            <button type="button" className="r" aria-label="Close" onClick={() => setOpen(null)} />
            <i className="y" />
            <i className="g" />
            <span>{open.id.toUpperCase()}.MOV</span>
          </div>
          <video ref={v} className={'lx-video' + (open.land ? ' land' : '')} src={open.src} poster={open.poster} muted playsInline loop autoPlay onTimeUpdate={e => setT(e.currentTarget.currentTime)} />
          <div className="qt-ctl">
            <button
              type="button"
              onClick={() => {
                const el = v.current!
                el.paused ? el.play() : el.pause()
                setPaused(el.paused)
              }}
            >
              {paused ? '▶' : '❚❚'}
            </button>
            <input type="range" min={0} max={open.dur} step={0.01} value={t} onChange={e => (v.current!.currentTime = +e.target.value)} aria-label="Scrub" />
            <span className="mono">
              {fmt(t)} / {fmt(open.dur)}
            </span>
          </div>
        </div>
      )}
    </div>
  )
}

/* ---------- 07 editorial ---------- */

function Editorial() {
  const [cover, ...rest] = [CLIPS[0], CLIPS[3], CLIPS[1]]
  return (
    <article className="ed">
      <div className="ed-mast">
        <span>HAROON/QUARTERLY</span>
        <span>ISSUE 07 · AUTUMN 2026</span>
        <span>UN CITY, COPENHAGEN</span>
      </div>
      <div className="ed-spread">
        <figure className="ed-cover">
          <Clip clip={cover} />
          <figcaption className="mono">
            FIG. 1 · {cover.place.toUpperCase()} · {cover.time} · TC {fmt(0)}–{fmt(cover.dur)}
          </figcaption>
        </figure>
        <div className="ed-text">
          <p className="ed-kicker">Dispatch</p>
          <h3>
            A data analyst <i>walks into</i> the United Nations
          </h3>
          <p className="ed-dek">Forecasting procurement delays for 180+ country offices, from a building that floats on the harbour.</p>
          <div className="ed-cols">
            <p>
              <span className="ed-drop">T</span>he commute ends on a boardwalk. UN City sits at the tip of Nordhavn, eight wings around an atrium. Inside, a stage-wise model is re-forecasting tender durations every time new data lands.
            </p>
            <blockquote>“Models don’t fail loudly. They drift quietly, two stages before anyone notices.”</blockquote>
            <p>The work is unglamorous on purpose: censored data, skewed targets, careful splits. The payoff is a warning twenty days early.</p>
          </div>
          <div className="ed-figs">
            {rest.map((c, i) => (
              <figure key={c.id}>
                <Clip clip={c} className={c.land ? 'land' : ''} />
                <figcaption className="mono">
                  FIG. {i + 2} · {c.title.toUpperCase()}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </div>
      <div className="ed-folio mono">
        <span>14</span>
        <span>HAROON/QUARTERLY</span>
        <span>15</span>
      </div>
    </article>
  )
}

/* ---------- 08 scroll scrub ---------- */

function Scrub() {
  const sec = useRef<HTMLDivElement>(null)
  const v = useRef<HTMLVideoElement>(null)
  const [p, setP] = useState(0)
  const clip = CLIPS[0]
  useEffect(() => {
    let raf = 0
    const on = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const r = sec.current!.getBoundingClientRect()
        const q = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)))
        setP(q)
        const el = v.current
        if (el && el.readyState >= 1) el.currentTime = q * (el.duration - 0.05)
      })
    }
    on()
    addEventListener('scroll', on, { passive: true })
    return () => removeEventListener('scroll', on)
  }, [])
  const beats = [
    { at: 0.05, big: '08:52', small: 'Copenhagen, Nordhavn' },
    { at: 0.32, big: 'Marmorvej 51', small: 'The boardwalk' },
    { at: 0.6, big: 'UN City', small: 'Eleven UN agencies, one atrium' },
    { at: 0.82, big: 'Deployed.', small: 'Data Analyst Intern, UNOPS' },
  ]
  return (
    <div className="sc" ref={sec}>
      <div className="sc-sticky">
        <video ref={v} className="sc-video" src="/lab/clips/arrival-scrub.mp4" poster={clip.poster} muted playsInline preload="auto" />
        <div className="sc-shade" />
        {beats.map((b, i) => {
          const next = beats[i + 1]?.at ?? 1.05
          const o = p >= b.at && p < next ? 1 : 0
          return (
            <div key={i} className="sc-beat" style={{ opacity: o, transform: `translateY(${o ? 0 : 14}px)` }}>
              <b>{b.big}</b>
              <span>{b.small}</span>
            </div>
          )
        })}
        <div className="sc-meter mono">
          frame {String(Math.round(p * 274)).padStart(3, '0')}/274
          <i>
            <b style={{ width: p * 100 + '%' }} />
          </i>
          scroll to scrub
        </div>
      </div>
    </div>
  )
}

/* ---------- 09 hologram badge ---------- */

function Holo() {
  const [flip, setFlip] = useState(false)
  const card = useRef<HTMLDivElement>(null)
  const move = (e: React.PointerEvent) => {
    const r = card.current!.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width,
      y = (e.clientY - r.top) / r.height
    card.current!.style.setProperty('--rx', (0.5 - y) * 16 + 'deg')
    card.current!.style.setProperty('--ry', (x - 0.5) * 22 + 'deg')
    card.current!.style.setProperty('--hx', x * 100 + '%')
  }
  return (
    <div className="holo-stage">
      <div ref={card} className={'holo' + (flip ? ' flip' : '')} onPointerMove={move} onClick={() => setFlip(f => !f)} role="button" tabIndex={0} aria-pressed={flip} onKeyDown={e => e.key === 'Enter' && setFlip(f => !f)}>
        <div className="holo-face holo-front">
          <span className="holo-org">PROCUREMENT GROUP</span>
          <img src="/img/headshot-card.jpg" alt="" />
          <b>AJMAL</b>
          <span>Haroon</span>
          <em>DATA ANALYST</em>
          <small>UN CITY · COPENHAGEN</small>
        </div>
        <div className="holo-face holo-back">
          <Clip clip={CLIPS[1]} play={flip} />
          <div className="holo-scan" />
          <div className="holo-foil" />
          <span className="holo-tag mono">REC · {CLIPS[1].place.toUpperCase()}</span>
        </div>
      </div>
      <p className="lx-note">Click the card to flip it. The back is a looping clip with scanlines and foil.</p>
    </div>
  )
}

/* ---------- 10 searchable subtitles ---------- */

function Subtitles() {
  const [q, setQ] = useState('')
  const [cur, setCur] = useState<{ id: string; t: number }>({ id: CLIPS[0].id, t: 0 })
  const v = useRef<HTMLVideoElement>(null)
  const clip = CLIPS.find(c => c.id === cur.id)!
  const all = CLIPS.flatMap(c => c.lines.map((l, i) => ({ c, l, end: c.lines[i + 1]?.t ?? c.dur })))
  const hits = q.trim() ? all.filter(x => x.l.text.toLowerCase().includes(q.toLowerCase())) : all
  const seek = (c: ClipT, t: number) => {
    if (c.id !== cur.id) setCur({ id: c.id, t })
    else if (v.current) v.current.currentTime = t
  }
  useEffect(() => {
    const el = v.current
    if (!el) return
    const go = () => {
      el.currentTime = cur.t
      el.play().catch(() => {})
    }
    el.readyState >= 1 ? go() : el.addEventListener('loadedmetadata', go, { once: true })
  }, [cur.id])
  const hl = (s: string) => {
    if (!q.trim()) return s
    const i = s.toLowerCase().indexOf(q.toLowerCase())
    return i < 0 ? (
      s
    ) : (
      <>
        {s.slice(0, i)}
        <mark>{s.slice(i, i + q.length)}</mark>
        {s.slice(i + q.length)}
      </>
    )
  }
  const [now, setNow] = useState(0)
  return (
    <div className="st">
      <div className="st-view">
        <video ref={v} className={'lx-video' + (clip.land ? ' land' : '')} src={clip.src} poster={clip.poster} muted playsInline loop onTimeUpdate={e => setNow(e.currentTarget.currentTime)} />
        <p className="st-cap">{clip.lines.filter(l => l.t <= now).slice(-1)[0]?.text}</p>
      </div>
      <div className="st-side">
        <label className="st-search">
          <span aria-hidden="true">⌕</span>
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search everything I said… try “model” or “harbour”" />
          <span className="mono">{hits.length}</span>
        </label>
        <ol className="st-list">
          {hits.map(x => {
            const active = x.c.id === cur.id && now >= x.l.t && now < x.end
            return (
              <li key={x.c.id + x.l.t}>
                <button type="button" className={active ? 'on' : ''} onClick={() => seek(x.c, x.l.t)}>
                  <span className="mono">
                    {x.c.id} {fmt(x.l.t)}
                  </span>
                  <span>{hl(x.l.text)}</span>
                </button>
              </li>
            )
          })}
          {!hits.length && <li className="lx-note">Nothing matches “{q}”.</li>}
        </ol>
      </div>
    </div>
  )
}

/* ---------- page ---------- */

const LIST: [string, string, () => ReactNode, boolean?][] = [
  ['git log --video', 'Each clip is a commit in a terminal. Arrow keys and Enter work.', GitLog, true],
  ['Contribution graph, as a film archive', 'Days with footage glow on the year grid. Hover one to play it.', GraphArchive],
  ['Launch reel as a CI pipeline', 'Stages run like a deploy. Each stage is a clip; the log writes itself.', Pipeline, true],
  ['Dual-cam devlog', 'Footage on the left, the diff on the right, lines landing in sync with the video.', DualCam, true],
  ['Moving polaroids', 'Pinned photos that come alive on hover, for the studio corkboard.', Polaroids],
  ['Finder + QuickTime', 'A Clips folder inside the sandbox laptop. Double-click to play.', Finder],
  ['Editorial issue', 'A magazine spread: serif headline, drop cap, figures with timecodes.', Editorial],
  ['Scroll-scrubbed film', 'Scrolling drives the frames, Apple-style, with beats of text.', Scrub, true],
  ['Hologram badge', 'Flip the ID card; the back is a clip under scanlines and foil.', Holo, true],
  ['Searchable subtitles', 'Search everything said across all clips and jump to that second.', Subtitles],
]

export default function Lab() {
  const [picks, setPicks] = useState<number[]>(loadPicks)
  const toggle = (n: number) =>
    setPicks(p => {
      const next = p.includes(n) ? p.filter(x => x !== n) : [...p, n].sort((a, b) => a - b)
      try {
        localStorage.setItem(PICKS_KEY, JSON.stringify(next))
      } catch {}
      return next
    })
  return (
    <div className="lab">
      <header className="lab-top">
        <a href="/" className="lab-back">
          ← haroons-home
        </a>
        <span className="eyebrow">Test tab · not linked from the site</span>
        <h1>Video lab</h1>
        <p>Ten ways to show clips, all running on the five UN City videos. Captions, hashes and transcripts are placeholders. Pick the ones you like; your picks are saved in this browser.</p>
        <nav className="lab-index" aria-label="Approaches">
          {LIST.map(([name], i) => (
            <a key={i} href={'#a' + (i + 1)} className={picks.includes(i + 1) ? 'on' : ''}>
              <span className="mono">{String(i + 1).padStart(2, '0')}</span> {name}
            </a>
          ))}
        </nav>
        <p className="lab-picks mono">{picks.length ? `Your picks: ${picks.map(n => String(n).padStart(2, '0')).join(', ')}` : 'No picks yet.'}</p>
      </header>
      {LIST.map(([name, idea, C, dark], i) => (
        <Approach key={i} n={i + 1} name={name} idea={idea} picks={picks} toggle={toggle} dark={dark}>
          <C />
        </Approach>
      ))}
      <footer className="lab-foot">Before anything here goes public: the people in the team clip should agree to it, and the desk screens stay blurred.</footer>
    </div>
  )
}
