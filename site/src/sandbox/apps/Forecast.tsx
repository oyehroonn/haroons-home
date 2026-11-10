import { useEffect, useMemo, useRef, useState } from 'react'
import { forecast, parseSeries, type Fit } from '../../lib/forecast'
import { track } from '../../lib/analytics'

/* Box & Jenkins airline passengers, monthly totals in thousands, 1949 to 1960. Public domain. */
const AIRLINE = [112, 118, 132, 129, 121, 135, 148, 148, 136, 119, 104, 118, 115, 126, 141, 135, 125, 149, 170, 170, 158, 133, 114, 140, 145, 150, 178, 163, 172, 178, 199, 199, 184, 162, 146, 166, 171, 180, 193, 181, 183, 218, 230, 242, 209, 191, 172, 194, 196, 196, 236, 235, 229, 243, 264, 272, 237, 211, 180, 201, 204, 188, 235, 227, 234, 264, 302, 293, 259, 229, 203, 229, 242, 233, 267, 269, 270, 315, 364, 347, 312, 274, 237, 278, 284, 277, 317, 313, 318, 374, 413, 405, 355, 306, 271, 306, 315, 301, 356, 348, 355, 422, 465, 467, 404, 347, 305, 336, 340, 318, 362, 348, 363, 435, 491, 505, 404, 359, 310, 337, 360, 342, 406, 396, 420, 472, 548, 559, 463, 407, 362, 405, 417, 391, 419, 461, 472, 535, 622, 606, 508, 461, 390, 432]

/** A made-up weekly series shaped like tender stage durations: a quarterly rhythm, one slow drift, one shock. */
function syntheticTenders() {
  const out: number[] = []
  let seed = 7
  const noise = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647 - 0.5
  }
  for (let week = 0; week < 104; week++) {
    const base = 38 + week * 0.06
    const quarter = 6 * Math.sin((week / 13) * Math.PI * 2)
    const shift = week > 78 ? 7 : 0
    const shock = week === 45 ? 21 : 0
    out.push(Math.round((base + quarter + shift + shock + noise() * 5) * 10) / 10)
  }
  return out
}

const DEMOS = [
  { id: 'tenders', name: 'Tender stage durations, weekly (synthetic)', unit: 'days', values: syntheticTenders(), note: 'Shaped like my UNOPS data: a quarterly rhythm, a drift in the last quarter and one shock.' },
  { id: 'airline', name: 'Airline passengers 1949–60, monthly', unit: 'thousands', values: AIRLINE, note: 'The classic Box & Jenkins series. A clean yearly season on top of a trend.' },
]

const CHART_W = 680
const CHART_H = 300
const PAD = { l: 44, r: 16, t: 18, b: 26 }

const fmt = (v: number) => (Math.abs(v) >= 1000 ? Math.round(v).toLocaleString() : v.toFixed(Math.abs(v) < 10 ? 1 : 0))

export function Forecast() {
  const [demo, setDemo] = useState(DEMOS[0].id)
  const [own, setOwn] = useState('')
  const [horizon, setHorizon] = useState(12)
  const [season, setSeason] = useState<'auto' | number>('auto')
  const [drawn, setDrawn] = useState(0)
  const [hover, setHover] = useState<number | null>(null)
  const svg = useRef<SVGSVGElement>(null)

  const series = useMemo(() => {
    if (demo === 'own') {
      const parsed = parseSeries(own)
      return { values: parsed.values, labels: parsed.labels, unit: '', note: parsed.values.length ? `${parsed.values.length} points read from what you pasted.` : 'Paste numbers, one per line, or a CSV with the value in the last column.' }
    }
    const d = DEMOS.find(x => x.id === demo)!
    return { values: d.values, labels: d.values.map((_, i) => String(i + 1)), unit: d.unit, note: d.note }
  }, [demo, own])

  const fit: Fit | null = useMemo(() => (series.values.length >= 8 ? forecast(series.values, horizon, season === 'auto' ? undefined : season) : null), [series, horizon, season])

  // the lines draw themselves in over a second each time the fit changes
  useEffect(() => {
    if (!fit) return
    const total = series.values.length + fit.forecast.length
    const started = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const t = Math.min(1, (now - started) / 1300)
      setDrawn(Math.round(total * (1 - Math.pow(1 - t, 2.5))))
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    track('forecast_run', { data: demo, n: series.values.length })
    return () => cancelAnimationFrame(raf)
  }, [fit, series.values.length, demo])

  const n = series.values.length
  const total = n + (fit ? fit.forecast.length : 0)
  const allValues = fit ? [...series.values, ...fit.lower95, ...fit.upper95] : series.values
  const lo = Math.min(...allValues)
  const hi = Math.max(...allValues)
  const span = hi - lo || 1
  const X = (i: number) => PAD.l + ((CHART_W - PAD.l - PAD.r) * i) / Math.max(1, total - 1)
  const Y = (v: number) => PAD.t + (CHART_H - PAD.t - PAD.b) * (1 - (v - lo + span * 0.06) / (span * 1.12))
  const path = (values: number[], offset: number, upto: number) => values.slice(0, Math.max(0, upto - offset)).map((v, i) => `${i ? 'L' : 'M'}${X(offset + i).toFixed(1)} ${Y(v).toFixed(1)}`).join('')
  const band = (lower: number[], upper: number[], upto: number) => {
    const count = Math.max(0, upto - n)
    if (count < 1) return ''
    const top = upper.slice(0, count).map((v, i) => `${X(n + i).toFixed(1)} ${Y(v).toFixed(1)}`)
    const bottom = lower.slice(0, count).map((v, i) => `${X(n + i).toFixed(1)} ${Y(v).toFixed(1)}`).reverse()
    return `M${X(n - 1).toFixed(1)} ${Y(series.values[n - 1]).toFixed(1)} L${top.join(' L')} L${bottom.join(' L')} Z`
  }

  const ticks = useMemo(() => {
    const step = Math.pow(10, Math.floor(Math.log10(span))) / 2
    const out: number[] = []
    for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) out.push(v)
    return out.length > 7 ? out.filter((_, i) => i % 2 === 0) : out
  }, [lo, hi, span])

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const box = svg.current!.getBoundingClientRect()
    const x = ((e.clientX - box.left) / box.width) * CHART_W
    const i = Math.round(((x - PAD.l) / (CHART_W - PAD.l - PAD.r)) * (total - 1))
    setHover(i >= 0 && i < total ? i : null)
  }

  const hovered = hover === null || !fit ? null : hover < n ? { label: series.labels[hover], value: series.values[hover], fitted: fit.fitted[hover], kind: 'actual' as const } : { label: `+${hover - n + 1}`, value: fit.forecast[hover - n], lower: fit.lower80[hover - n], upper: fit.upper80[hover - n], kind: 'forecast' as const }

  return (
    <div className="lab">
      <aside className="lab-side">
        <label className="mfield">
          Data
          <select value={demo} onChange={e => setDemo(e.target.value)}>
            {DEMOS.map(d => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
            <option value="own">Paste your own</option>
          </select>
        </label>
        {demo === 'own' && <textarea className="lab-paste" value={own} onChange={e => setOwn(e.target.value)} placeholder={'date,value\n2026-01-01,41\n2026-01-08,39\n…'} spellCheck={false} />}
        <p className="lab-note">{series.note}</p>
        <label className="mfield">
          Horizon · {horizon} steps
          <input type="range" min={2} max={52} value={horizon} onChange={e => setHorizon(+e.target.value)} />
        </label>
        <label className="mfield">
          Season
          <select value={season} onChange={e => setSeason(e.target.value === 'auto' ? 'auto' : +e.target.value)}>
            <option value="auto">Detect it</option>
            <option value={1}>None</option>
            {[4, 7, 12, 13, 24, 52].map(s => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        {fit && (
          <dl className="lab-model">
            <dt>Model</dt>
            <dd>{fit.season > 1 ? `Holt-Winters, season ${fit.season}` : 'Holt, no season'}</dd>
            <dt>Weights</dt>
            <dd>
              α {fit.alpha} · β {fit.beta}
              {fit.season > 1 ? ` · γ ${fit.gamma}` : ''}
            </dd>
            <dt>Chosen by</dt>
            <dd>holdout on the last 20%</dd>
          </dl>
        )}
      </aside>
      <div className="lab-main">
        {!fit && <p className="empty">Need at least 8 points.</p>}
        {fit && (
          <>
            <div className="lab-tiles">
              <div>
                <b>{fit.mape === null ? '–' : fit.mape.toFixed(1) + '%'}</b>
                <span>backtest error (MAPE)</span>
              </div>
              <div>
                <b>{fit.mape !== null && fit.naiveMape ? (fit.naiveMape - fit.mape > 0 ? '−' : '+') + Math.abs(fit.naiveMape - fit.mape).toFixed(1) + ' pts' : '–'}</b>
                <span>vs. seasonal naive</span>
              </div>
              <div>
                <b>{fmt(fit.forecast[0])}</b>
                <span>next step{series.unit ? ' · ' + series.unit : ''}</span>
              </div>
              <div>
                <b>{fit.anomalies.length}</b>
                <span>anomalies flagged</span>
              </div>
              <div className={fit.drift ? 'warn' : ''}>
                <b>{fit.drift ? 'drifting' : 'stable'}</b>
                <span>last 3 points vs. model</span>
              </div>
            </div>
            <div className="lab-chart">
              <svg ref={svg} viewBox={`0 0 ${CHART_W} ${CHART_H}`} className="chart" role="img" aria-label={`${series.values.length} points with a ${horizon}-step forecast`} onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
                {ticks.map(v => (
                  <g key={v}>
                    <line x1={PAD.l} x2={CHART_W - PAD.r} y1={Y(v)} y2={Y(v)} className="gl" />
                    <text x={PAD.l - 6} y={Y(v) + 3} className="ax" textAnchor="end">
                      {fmt(v)}
                    </text>
                  </g>
                ))}
                <line x1={X(n - 1)} x2={X(n - 1)} y1={PAD.t} y2={CHART_H - PAD.b} className="lab-now" />
                <text x={X(n - 1) + 4} y={PAD.t + 10} className="ax">
                  now
                </text>
                <path d={band(fit.lower95, fit.upper95, drawn)} className="lab-band" />
                <path d={band(fit.lower80, fit.upper80, drawn)} className="lab-band" />
                <path d={path(fit.fitted, 0, Math.min(drawn, n))} className="lab-fit" />
                <path d={path(series.values, 0, Math.min(drawn, n))} className="ln" />
                <path d={drawn > n ? `M${X(n - 1).toFixed(1)} ${Y(series.values[n - 1]).toFixed(1)}` + path(fit.forecast, n, drawn).replace(/^M/, 'L') : ''} className="lab-fc" />
                {fit.changepoint !== null && drawn > fit.changepoint && (
                  <g>
                    <line x1={X(fit.changepoint)} x2={X(fit.changepoint)} y1={PAD.t} y2={CHART_H - PAD.b} className="lab-cp" />
                    <text x={X(fit.changepoint) + 4} y={CHART_H - PAD.b - 6} className="ax lab-cp-t">
                      level shift
                    </text>
                  </g>
                )}
                {fit.anomalies
                  .filter(i => i < drawn)
                  .map(i => (
                    <circle key={i} cx={X(i)} cy={Y(series.values[i])} r="4.5" className="lab-anom">
                      <title>
                        {series.labels[i]}: {fmt(series.values[i])}, expected about {fmt(fit.fitted[i])}
                      </title>
                    </circle>
                  ))}
                {hover !== null && hovered && (
                  <g>
                    <line x1={X(hover)} x2={X(hover)} y1={PAD.t} y2={CHART_H - PAD.b} className="lab-cross" />
                    <circle cx={X(hover)} cy={Y(hovered.value)} r="4" className="lab-dot" />
                  </g>
                )}
                <text x={X(0) + 2} y={Y(series.values[0]) - 8} className="lab-label">
                  actual
                </text>
                {drawn > n + 1 && (
                  <text x={X(total - 1)} y={Y(fit.forecast[fit.forecast.length - 1]) - 10} className="lab-label" textAnchor="end">
                    forecast · 80% and 95% bands
                  </text>
                )}
              </svg>
              {hovered && hover !== null && (
                <div className="lab-tip" style={{ left: `${(X(hover) / CHART_W) * 100}%` }}>
                  <b>{hovered.kind === 'actual' ? hovered.label : `step ${hovered.label}`}</b>
                  {hovered.kind === 'actual' ? (
                    <span>
                      {fmt(hovered.value)} · model said {fmt(hovered.fitted)}
                    </span>
                  ) : (
                    <span>
                      {fmt(hovered.value)} · likely {fmt(hovered.lower)}–{fmt(hovered.upper)}
                    </span>
                  )}
                </div>
              )}
            </div>
            <p className="lab-note">
              {fit.anomalies.length ? `Anomalies are points more than 2.8 robust deviations from the model. ` : ''}
              {fit.changepoint !== null ? `The level shifts around point ${fit.changepoint + 1}. ` : ''}
              {fit.drift ? 'The last three points sit above the model: that is the early-warning signal.' : 'Recent points sit inside the band.'}
            </p>
          </>
        )}
      </div>
    </div>
  )
}
