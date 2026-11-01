import { useCallback, useEffect, useRef, useState } from 'react'

type Row = { k: string; n: number }
type Dwell = { k: string; ms: number; n: number }
type Summary = {
  now: number
  grid: { w: number; h: number }
  hourly: boolean
  kpis: Record<string, number>
  series: Row[]
  funnel: [string, number][]
  referrers: Row[]
  countries: Row[]
  devices: Row[]
  browsers: Row[]
  systems: Row[]
  languages: Row[]
  sections: Dwell[]
  cursor: Dwell[]
  clicks: (Row & { people: number })[]
  rage: Row[]
  dead: Row[]
  apps: Row[]
  depth: Row[]
  heat: { section: string; gx: number; gy: number; ms: number; clicks: number }[]
}
type Session = Record<string, any>
type Feed = { session: string; at: number; type: string; label: string | null; section: string | null; flag: string | null }

const TABS = ['overview', 'live', 'attention', 'sessions'] as const
type Tab = (typeof TABS)[number]
const RANGES = ['24h', '7d', '30d', 'all']

const dur = (ms: number) => {
  const s = Math.round((ms || 0) / 1000)
  return s < 60 ? `${s}s` : s < 3600 ? `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s` : `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`
}
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) + '%' : '0%')
const clock = (t: number) => new Date(t).toLocaleTimeString('en-GB')
const stamp = (t: number) => new Date(t).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
const who = (s: Session) => s.name || `visitor ${String(s.visitor).slice(0, 6)}`
const place = (s: Session) => s.country || String(s.tz || '').split('/').pop()?.replace(/_/g, ' ') || 'Unknown'

async function get(path: string) {
  const r = await fetch('/api/terminal/' + path)
  if (r.status === 401) throw new Error('auth')
  return r.json()
}

function Login({ onIn }: { onIn: () => void }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const pw = useRef<HTMLInputElement>(null)
  useEffect(() => pw.current?.focus(), [])
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    const r = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pw.current!.value }) })
    setBusy(false)
    if (r.ok) return onIn()
    setError((await r.json().catch(() => null))?.error || 'Login failed.')
    pw.current!.value = ''
    pw.current!.focus()
  }
  return (
    <main className="tm-login">
      <form className="tm-win" onSubmit={submit}>
        <div className="tm-bar">
          <i />
          <i />
          <i />
        </div>
        <div className="tm-win-body">
          <p className="tm-mute">$ ssh haroon@home</p>
          <label htmlFor="tm-pw">Password</label>
          <input id="tm-pw" ref={pw} type="password" autoComplete="current-password" />
          {error && <p className="tm-err" role="alert">{error}</p>}
          <button type="submit" disabled={busy}>{busy ? 'Connecting' : 'Connect'}</button>
        </div>
      </form>
    </main>
  )
}

function Stat({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="tm-stat">
      <span>{label}</span>
      <b>{value}</b>
      {sub && <small>{sub}</small>}
    </div>
  )
}

/** Horizontal ranking; doubles as the table view for the same numbers. */
function Rank({ title, rows, fmt, hint, empty = 'Nothing yet.' }: { title: string; rows: { k: string; v: number; note?: string }[]; fmt?: (v: number) => string; hint?: string; empty?: string }) {
  const mx = Math.max(1, ...rows.map(r => r.v))
  return (
    <section className="tm-card">
      <h3>{title}</h3>
      {hint && <p className="tm-hint">{hint}</p>}
      {!rows.length && <p className="tm-empty">{empty}</p>}
      <ul className="tm-rank">
        {rows.map(r => (
          <li key={r.k} title={`${r.k}: ${fmt ? fmt(r.v) : r.v}${r.note ? ' · ' + r.note : ''}`}>
            <span className="tm-k">{r.k}</span>
            <span className="tm-v">{fmt ? fmt(r.v) : r.v}</span>
            <span className="tm-track">
              <i style={{ width: (r.v / mx) * 100 + '%' }} />
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

const counts = (rows: Row[]) => rows.map(r => ({ k: r.k, v: r.n }))

function Columns({ rows, hourly }: { rows: Row[]; hourly: boolean }) {
  const [tip, setTip] = useState<Row | null>(null)
  const mx = Math.max(1, ...rows.map(r => r.n))
  const name = (k: string) => (hourly ? k.slice(5).replace('T', ' ') : k.slice(5))
  return (
    <section className="tm-card tm-wide">
      <div className="tm-head">
        <h3>Human visits</h3>
        <span className="tm-hint">{tip ? `${name(tip.k)} · ${tip.n}` : hourly ? 'Per hour, UTC' : 'Per day, UTC'}</span>
      </div>
      {!rows.length && <p className="tm-empty">No human visits in this range.</p>}
      <div className="tm-cols" onPointerLeave={() => setTip(null)}>
        {rows.map(r => (
          <button type="button" key={r.k} aria-label={`${name(r.k)}: ${r.n} visits`} onPointerEnter={() => setTip(r)} onFocus={() => setTip(r)}>
            <i style={{ height: Math.max(3, (r.n / mx) * 100) + '%' }} />
          </button>
        ))}
      </div>
      {rows.length > 0 && (
        <div className="tm-axis">
          <span>{name(rows[0].k)}</span>
          <span>{name(rows[rows.length - 1].k)}</span>
        </div>
      )}
    </section>
  )
}

function Overview({ d }: { d: Summary }) {
  const k = d.kpis
  const start = d.funnel[0]?.[1] || 0
  return (
    <>
      <div className="tm-stats">
        <Stat label="Human visits" value={k.visits} sub={`${k.views} page views`} />
        <Stat label="People" value={k.visitors} sub={`${pct(k.repeats, k.visits)} returning`} />
        <Stat label="Engaged time" value={dur(k.avg_active)} sub={`${pct(k.bounced, k.visits)} left under 10s`} />
        <Stat label="Scroll depth" value={Math.round(k.avg_depth) + '%'} sub={`${k.clicks} clicks`} />
        <Stat label="Passes with a name" value={k.named} sub={`${k.tour} tour · ${k.static} static`} />
        <Stat label="Filtered out" value={k.filtered} sub="Bots and no real input" />
      </div>
      <Columns rows={d.series} hourly={d.hourly} />
      <section className="tm-card tm-wide">
        <h3>Funnel</h3>
        <ol className="tm-funnel">
          {d.funnel.map(([name, n]) => (
            <li key={name}>
              <span>{name}</span>
              <b>{n}</b>
              <small>{pct(n, start)}</small>
              <i style={{ width: (start ? (n / start) * 100 : 0) + '%' }} />
            </li>
          ))}
        </ol>
      </section>
      <div className="tm-grid">
        <Rank title="Came from" rows={counts(d.referrers)} />
        <Rank title="Where" rows={counts(d.countries)} hint="Cloudflare country, otherwise browser time zone" />
        <Rank title="Device" rows={counts(d.devices)} />
        <Rank title="Browser" rows={counts(d.browsers)} />
        <Rank title="System" rows={counts(d.systems)} />
        <Rank title="Language" rows={counts(d.languages)} />
      </div>
    </>
  )
}

const LIVE_SKIP = new Set(['session_end'])
const FEED_TEXT: Record<string, string> = { page_view: 'opened', click: 'clicked', section: 'moved to', view_choice: 'chose', pass_issued: 'took a pass as', app_open: 'opened app', gate_view: 'reached the gate', tap_out: 'tapped out', copy: 'copied text', js_error: 'hit an error' }

function Live({ active, feed }: { active: Session[]; feed: Feed[] }) {
  const byId = new Map(active.map(s => [s.id, s]))
  return (
    <>
      <div className="tm-stats tm-stats-2">
        <Stat label="On the site now" value={active.length} sub={active.length === 1 ? '1 open tab' : `${active.length} open tabs`} />
        <Stat label="Confirmed human" value={active.filter(s => s.human).length} sub="Real input seen" />
      </div>
      <section className="tm-card tm-wide">
        <h3>Right now</h3>
        {!active.length && <p className="tm-empty">Nobody here at the moment. This updates by itself.</p>}
        <div className="tm-table">
          <table>
            <thead>
              <tr>
                <th>Who</th>
                <th>Section</th>
                <th>View</th>
                <th>From</th>
                <th>Device</th>
                <th>Here for</th>
              </tr>
            </thead>
            <tbody>
              {active.map(s => (
                <tr key={s.id}>
                  <td>{who(s)}</td>
                  <td>{s.section || '–'}</td>
                  <td>{s.view || 'deciding'}</td>
                  <td>{place(s)}</td>
                  <td>{s.device}</td>
                  <td>{dur(Date.now() - s.started_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="tm-card tm-wide">
        <h3>Stream</h3>
        {!feed.length && <p className="tm-empty">Waiting for the next event.</p>}
        <ol className="tm-feed" aria-live="polite">
          {feed
            .filter(e => !LIVE_SKIP.has(e.type))
            .slice(0, 80)
            .map((e, i) => (
              <li key={i + ':' + e.at}>
                <time>{clock(e.at)}</time>
                <span className="tm-mute">{byId.get(e.session) ? who(byId.get(e.session)!) : e.session.slice(0, 6)}</span>
                <span>
                  {FEED_TEXT[e.type] || e.type} {e.label && e.type !== 'gate_view' ? <b>{e.label}</b> : null}
                  {e.flag && <em> {e.flag}</em>}
                </span>
              </li>
            ))}
        </ol>
      </section>
    </>
  )
}

function Heat({ d }: { d: Summary }) {
  const [mode, setMode] = useState<'ms' | 'clicks'>('ms')
  const total = (s: string) => d.heat.filter(h => h.section === s).reduce((n, h) => n + h[mode], 0)
  const sections = [...new Set(d.heat.map(h => h.section))].filter(s => total(s) > 0).sort((a, b) => total(b) - total(a))
  const mx = Math.max(1, ...d.heat.map(h => h[mode]))
  return (
    <section className="tm-card tm-wide">
      <div className="tm-head">
        <h3>Heatmap by section</h3>
        <div className="tm-seg">
          <button type="button" aria-pressed={mode === 'ms'} onClick={() => setMode('ms')}>Cursor time</button>
          <button type="button" aria-pressed={mode === 'clicks'} onClick={() => setMode('clicks')}>Clicks</button>
        </div>
      </div>
      <p className="tm-hint">Each tile is one section of the page, stretched to the same shape.</p>
      {!sections.length && <p className="tm-empty">{mode === 'ms' ? 'No cursor data yet.' : 'No clicks yet.'}</p>}
      <div className="tm-heats">
        {sections.map(s => (
          <figure key={s}>
            <div className="tm-heat" style={{ gridTemplateColumns: `repeat(${d.grid.w},1fr)`, gridTemplateRows: `repeat(${d.grid.h},1fr)` }}>
              {d.heat
                .filter(h => h.section === s && h[mode] > 0)
                .map(h => (
                  <i key={h.gx + ':' + h.gy} title={mode === 'ms' ? dur(h.ms) : `${h.clicks} clicks`} style={{ gridColumn: h.gx + 1, gridRow: h.gy + 1, opacity: 0.14 + 0.86 * Math.sqrt(h[mode] / mx) }} />
                ))}
            </div>
            <figcaption>{s}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  )
}

function Attention({ d }: { d: Summary }) {
  return (
    <>
      <Heat d={d} />
      <div className="tm-grid tm-grid-2">
        <Rank title="Where the cursor rests" rows={d.cursor.map(r => ({ k: r.k, v: r.ms, note: `${r.n} people` }))} fmt={dur} />
        <Rank title="Most clicked" rows={d.clicks.map(r => ({ k: r.k || 'Unlabelled', v: r.n, note: `${r.people} people` }))} />
        <Rank title="Time on screen by section" rows={d.sections.map(r => ({ k: r.k, v: r.ms, note: `${r.n} people` }))} fmt={dur} />
        <Rank title="How far people scroll" rows={counts(d.depth)} />
        <Rank title="Sandbox apps opened" rows={counts(d.apps)} />
        <Rank title="Rage clicks" rows={counts(d.rage)} hint="Three fast clicks on one spot" empty="None." />
        <Rank title="Dead clicks" rows={counts(d.dead)} hint="Clicks on things that do nothing. People expected these to work." empty="None." />
      </div>
    </>
  )
}

function Sessions({ range }: { range: string }) {
  const [rows, setRows] = useState<Session[]>([])
  const [open, setOpen] = useState<any>(null)
  useEffect(() => {
    get('sessions?range=' + range).then(setRows).catch(() => {})
  }, [range])
  return (
    <>
      {open && (
        <section className="tm-card tm-wide">
          <div className="tm-head">
            <h3>{who(open.session)}{open.session.org ? ` · ${open.session.org}` : ''}</h3>
            <button type="button" className="tm-link" onClick={() => setOpen(null)}>Close</button>
          </div>
          <p className="tm-hint">
            {stamp(open.session.started_at)} · {place(open.session)} · {open.session.device}, {open.session.browser}, {open.session.os} · {open.session.ref_host} · {dur(open.session.active_ms)} engaged · {open.session.depth}% depth
          </p>
          <ol className="tm-feed">
            {open.events.map((e: Feed, i: number) => (
              <li key={i}>
                <time>{clock(e.at)}</time>
                <span className="tm-mute">{e.type}</span>
                <span>
                  {e.label && <b>{e.label}</b>}
                  {e.flag && <em> {e.flag}</em>}
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}
      <section className="tm-card tm-wide">
        <h3>Visits</h3>
        {!rows.length && <p className="tm-empty">No visits in this range.</p>}
        <div className="tm-table">
          <table>
            <thead>
              <tr>
                <th>When</th>
                <th>Who</th>
                <th>View</th>
                <th>Where</th>
                <th>Source</th>
                <th>Device</th>
                <th>Engaged</th>
                <th>Depth</th>
                <th>Clicks</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(s => (
                <tr key={s.id} className={s.human && !s.bot ? 'tm-row' : 'tm-row tm-bot'} tabIndex={0} onClick={() => get('session/' + s.id).then(setOpen)} onKeyDown={e => e.key === 'Enter' && get('session/' + s.id).then(setOpen)}>
                  <td>{stamp(s.started_at)}</td>
                  <td>{who(s)}{s.org ? ` · ${s.org}` : ''}{s.bot ? ` (${s.bot})` : !s.human ? ' (no input)' : ''}</td>
                  <td>{s.view || '–'}</td>
                  <td>{place(s)}</td>
                  <td>{s.ref_host || '–'}</td>
                  <td>{s.device}</td>
                  <td>{dur(s.active_ms)}</td>
                  <td>{s.depth}%</td>
                  <td>{s.clicks}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}

const HELP = 'overview · live · attention · sessions · range 24h|7d|30d|all · export · refresh · logout'

export default function Terminal() {
  const [state, setState] = useState<'checking' | 'out' | 'in'>('checking')
  const [tab, setTab] = useState<Tab>('overview')
  const [range, setRange] = useState('7d')
  const [data, setData] = useState<Summary | null>(null)
  const [active, setActive] = useState<Session[]>([])
  const [feed, setFeed] = useState<Feed[]>([])
  const [reply, setReply] = useState('')
  const cmd = useRef<HTMLInputElement>(null)

  const load = useCallback(() => {
    get('summary?range=' + range)
      .then(d => (setData(d), setState('in')))
      .catch(() => setState('out'))
  }, [range])
  useEffect(load, [load])

  useEffect(() => {
    if (state !== 'in') return
    const es = new EventSource('/api/terminal/live')
    es.onmessage = m => {
      const d = JSON.parse(m.data)
      setActive(d.active)
      if (d.events.length) setFeed(f => [...d.events.reverse(), ...f].slice(0, 300))
    }
    const t = setInterval(load, 30000)
    return () => {
      es.close()
      clearInterval(t)
    }
  }, [state, load])

  const logout = async () => {
    await fetch('/api/terminal/logout', { method: 'POST' })
    setState('out')
  }

  const run = (e: React.FormEvent) => {
    e.preventDefault()
    const [c, arg] = cmd.current!.value.trim().toLowerCase().split(/\s+/)
    cmd.current!.value = ''
    setReply('')
    if (!c) return
    if ((TABS as readonly string[]).includes(c)) setTab(c as Tab)
    else if (c === 'range' && RANGES.includes(arg)) setRange(arg)
    else if (c === 'refresh') load()
    else if (c === 'export') location.href = '/api/terminal/export?range=' + range
    else if (c === 'logout') logout()
    else setReply(c === 'help' ? HELP : `Unknown command: ${c}. Try help.`)
  }

  if (state === 'checking') return null
  if (state === 'out') return <Login onIn={load} />
  return (
    <div className="tm">
      <header className="tm-top">
        <b>haroon@home</b>
        <nav aria-label="Views">
          {TABS.map(t => (
            <button type="button" key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>
              {t === 'live' && active.length > 0 ? `live ${active.length}` : t}
            </button>
          ))}
        </nav>
        <div className="tm-seg" role="group" aria-label="Range">
          {RANGES.map(r => (
            <button type="button" key={r} aria-pressed={range === r} onClick={() => setRange(r)}>{r}</button>
          ))}
        </div>
      </header>
      <main className="tm-main">
        {tab === 'overview' && data && <Overview d={data} />}
        {tab === 'live' && <Live active={active} feed={feed} />}
        {tab === 'attention' && data && <Attention d={data} />}
        {tab === 'sessions' && <Sessions range={range} />}
      </main>
      <form className="tm-cmd" onSubmit={run}>
        {reply && <p>{reply}</p>}
        <label>
          <span>$</span>
          <input ref={cmd} aria-label="Command" placeholder="help" autoComplete="off" spellCheck={false} />
        </label>
      </form>
    </div>
  )
}
