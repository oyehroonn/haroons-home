import { useEffect, useMemo, useRef, useState } from 'react'
import { clamp, loadImg } from '../../lib/util'
import { openApp, openNode } from '../os-store'

function boxBlur(src: Float32Array, w: number, h: number, r: number, it: number) {
  let a = Float32Array.from(src)
  const b = new Float32Array(w * h)
  for (let n = 0; n < it; n++) {
    for (let y = 0; y < h; y++) {
      let acc = 0
      for (let x = -r; x <= r; x++) acc += a[y * w + clamp(x, 0, w - 1)]
      for (let x = 0; x < w; x++) {
        b[y * w + x] = acc / (2 * r + 1)
        acc += a[y * w + clamp(x + r + 1, 0, w - 1)] - a[y * w + clamp(x - r, 0, w - 1)]
      }
    }
    for (let x = 0; x < w; x++) {
      let acc = 0
      for (let y = -r; y <= r; y++) acc += b[clamp(y, 0, h - 1) * w + x]
      for (let y = 0; y < h; y++) {
        a[y * w + x] = acc / (2 * r + 1)
        acc += b[clamp(y + r + 1, 0, h - 1) * w + x] - b[clamp(y - r, 0, h - 1) * w + x]
      }
    }
  }
  return a
}

/* ---------------- Depth: photo → orbitable point cloud ---------------- */
export function Depth() {
  const cv = useRef<HTMLCanvasElement>(null)
  const st = useRef({ yaw: -0.45, pitch: 0.12, K: 0.6, drag: null as null | { x: number; y: number; yaw: number; pitch: number }, idle: 0 })
  const pts = useRef<null | { x: Float32Array; y: Float32Array; z: Float32Array; c: Uint32Array; n: number }>(null)
  const load = (im: HTMLImageElement) => {
    const M = 170,
      sc = Math.min(M / im.width, M / im.height),
      w = Math.max(8, Math.round(im.width * sc)),
      h = Math.max(8, Math.round(im.height * sc))
    const o = document.createElement('canvas')
    o.width = w
    o.height = h
    const c = o.getContext('2d')!
    c.drawImage(im, 0, 0, w, h)
    const d = c.getImageData(0, 0, w, h).data
    const lum = new Float32Array(w * h),
      al = new Float32Array(w * h)
    let trans = 0
    for (let i = 0; i < w * h; i++) {
      lum[i] = (0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2]) / 255
      al[i] = d[i * 4 + 3] / 255
      if (al[i] < 0.5) trans++
    }
    let base: Float32Array
    if (trans > w * h * 0.05) base = boxBlur(al, w, h, 6, 3)
    else {
      const bl = boxBlur(lum, w, h, 5, 2)
      base = new Float32Array(w * h)
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const cx = (x / w - 0.5) * 2,
            cy = (y / h - 0.45) * 2,
            cc = Math.max(0, 1 - Math.sqrt(cx * cx * 0.8 + cy * cy * 0.9))
          base[y * w + x] = 0.65 * cc + 0.35 * bl[y * w + x]
        }
    }
    const det = boxBlur(lum, w, h, 1, 1)
    const xs: number[] = [],
      ys: number[] = [],
      zs: number[] = [],
      cs: number[] = [],
      s = Math.max(w, h)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x
        if (al[i] < 0.3) continue
        xs.push((x - w / 2) / s)
        ys.push((y - h / 2) / s)
        zs.push(base[i] * 0.75 + det[i] * 0.18)
        cs.push((d[i * 4] << 16) | (d[i * 4 + 1] << 8) | d[i * 4 + 2])
      }
    pts.current = { x: Float32Array.from(xs), y: Float32Array.from(ys), z: Float32Array.from(zs), c: Uint32Array.from(cs), n: xs.length }
  }
  useEffect(() => {
    loadImg('/img/cutout.png').then(load)
    const c = cv.current!,
      g = c.getContext('2d')!
    let raf = 0,
      img: ImageData | null = null,
      px: Uint32Array | null = null,
      zb: Float32Array | null = null,
      W = 0,
      H = 0
    const size = () => {
      W = Math.max(16, Math.round(c.clientWidth))
      H = Math.max(16, Math.round(c.clientHeight))
      c.width = W
      c.height = H
      img = g.createImageData(W, H)
      px = new Uint32Array(img.data.buffer)
      zb = new Float32Array(W * H)
    }
    const ro = new ResizeObserver(size)
    ro.observe(c)
    size()
    const tick = () => {
      raf = requestAnimationFrame(tick)
      const P = pts.current,
        S = st.current
      if (!P || !px || !zb || !img) return
      S.idle++
      if (!S.drag && S.idle > 90) S.yaw += Math.sin(S.idle * 0.01) * 0.004
      px.fill(0)
      zb.fill(-1e9)
      const cy = Math.cos(S.yaw),
        sy = Math.sin(S.yaw),
        cp = Math.cos(S.pitch),
        sp = Math.sin(S.pitch),
        sc = Math.min(W, H) * 0.95
      for (let i = 0; i < P.n; i++) {
        const x = P.x[i],
          y = P.y[i],
          z = P.z[i] * S.K * 0.55
        const x1 = x * cy + z * sy,
          z1 = -x * sy + z * cy,
          y1 = y * cp - z1 * sp,
          z2 = y * sp + z1 * cp,
          f = 2.4 / (2.4 - z2)
        const sx = (W / 2 + x1 * f * sc) | 0,
          sy2 = (H / 2 + y1 * f * sc) | 0
        if (sx < 0 || sy2 < 0 || sx >= W - 1 || sy2 >= H - 1) continue
        const k = sy2 * W + sx
        if (z2 <= zb[k]) continue
        const sh = 0.72 + 0.45 * z2,
          col = P.c[i]
        const r = clamp(((col >> 16) & 255) * sh, 0, 255),
          gg = clamp(((col >> 8) & 255) * sh, 0, 255),
          b = clamp((col & 255) * sh, 0, 255)
        const v = (255 << 24) | (b << 16) | (gg << 8) | r
        zb[k] = zb[k + 1] = zb[k + W] = zb[k + W + 1] = z2
        px[k] = px[k + 1] = px[k + W] = px[k + W + 1] = v
      }
      g.putImageData(img, 0, 0)
    }
    tick()
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
    }
  }, [])
  const S = st.current
  return (
    <div className="depth">
      <canvas
        ref={cv}
        aria-label="3D point cloud. Drag to orbit."
        onPointerDown={e => {
          S.drag = { x: e.clientX, y: e.clientY, yaw: S.yaw, pitch: S.pitch }
          ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
        }}
        onPointerMove={e => {
          if (!S.drag) return
          S.yaw = S.drag.yaw + (e.clientX - S.drag.x) * 0.01
          S.pitch = clamp(S.drag.pitch + (e.clientY - S.drag.y) * 0.008, -1.1, 1.1)
          S.idle = 0
        }}
        onPointerUp={() => (S.drag = null)}
      />
      <div className="app-bar">
        <button type="button" className="mbtn" onClick={() => loadImg('/img/cutout.png').then(load)}>
          My portrait
        </button>
        <label className="mbtn">
          Open a photo…
          <input
            type="file"
            accept="image/*"
            hidden
            onChange={e => {
              const f = e.target.files?.[0]
              if (!f) return
              const u = URL.createObjectURL(f)
              loadImg(u).then(im => {
                load(im)
                URL.revokeObjectURL(u)
              })
            }}
          />
        </label>
        <label className="mrange">
          Depth
          <input type="range" min="0" max="100" defaultValue="60" onChange={e => (S.K = +e.target.value / 100)} />
        </label>
        <span className="note-ex">Drag to orbit</span>
      </div>
    </div>
  )
}

/* ---------------- Can I Sleep Yet? ---------------- */
const DR: Record<string, [string, number]> = { espresso: ['Espresso', 63], coffee: ['Filter coffee', 95], tea: ['Black tea', 47], energy: ['Energy drink', 80], cola: ['Cola', 34] }
const toM = (s: string) => {
  const [h, m] = s.split(':').map(Number)
  return (h * 60 + m - 360 + 1440) % 1440
}
const fromM = (m: number) => {
  const t = (m + 360) % 1440
  return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0')
}
export function Sleep() {
  const [list, setList] = useState([
    { t: '08:30', k: 'coffee' },
    { t: '13:10', k: 'espresso' },
    { t: '16:45', k: 'energy' },
  ])
  const [bed, setBed] = useState('23:30')
  const [hl, setHl] = useState(5)
  const c = (t: number) => {
    let s = 0
    for (const d of list) {
      const dt = t - toM(d.t)
      if (dt < 0) continue
      const mg = DR[d.k][1]
      s += dt < 45 ? (mg * dt) / 45 : mg * Math.pow(0.5, (dt - 45) / (hl * 60))
    }
    return s
  }
  const { line, area, top, bv, safe } = useMemo(() => {
    const vals: number[] = []
    let mx = 0
    for (let t = 0; t <= 1440; t += 5) {
      const v = c(t)
      vals.push(v)
      mx = Math.max(mx, v)
    }
    const top = Math.max(150, Math.ceil(mx / 50) * 50)
    const X = (t: number) => 34 + (376 * t) / 1440,
      Y = (v: number) => 200 - (184 * v) / top
    const line = vals.map((v, i) => `${i ? 'L' : 'M'}${X(i * 5).toFixed(1)} ${Y(v).toFixed(1)}`).join('')
    const bv = c(toM(bed))
    const lastIn = Math.max(0, ...list.map(d => toM(d.t)))
    let safe: number | null = null
    for (let t = lastIn + 45; t <= 1440; t += 5)
      if (c(t) < 50) {
        safe = t
        break
      }
    return { line, area: line + 'L410 200L34 200Z', top, bv, safe }
  }, [list, bed, hl])
  const X = (t: number) => 34 + (376 * t) / 1440,
    Y = (v: number) => 200 - (184 * v) / top
  const grid = []
  for (let v = 0; v <= top; v += 50) grid.push(v)
  return (
    <div className="sleep">
      <div className="sleep-l">
        <span className="eyebrow">Today · example</span>
        <ul className="drinks">
          {list.map((d, i) => (
            <li key={i}>
              <input type="time" value={d.t} aria-label="Time" onChange={e => setList(l => l.map((x, j) => (j === i ? { ...x, t: e.target.value || x.t } : x)))} />
              <select value={d.k} aria-label="Drink" onChange={e => setList(l => l.map((x, j) => (j === i ? { ...x, k: e.target.value } : x)))}>
                {Object.entries(DR).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v[0]}
                  </option>
                ))}
              </select>
              <button type="button" aria-label="Remove drink" onClick={() => setList(l => l.filter((_, j) => j !== i))}>
                ×
              </button>
            </li>
          ))}
        </ul>
        <button type="button" className="mbtn" onClick={() => setList(l => [...l, { t: '20:00', k: 'tea' }])}>
          Add a drink
        </button>
        <label className="mfield">
          Bedtime
          <input type="time" value={bed} onChange={e => setBed(e.target.value || bed)} />
        </label>
        <label className="mfield">
          Half-life · {hl.toFixed(1)} h
          <input type="range" min="3" max="7" step=".5" value={hl} onChange={e => setHl(+e.target.value)} />
        </label>
      </div>
      <div className="sleep-r">
        <p className="verdict">
          {bv < 50 ? (
            <>
              You’re clear by bedtime: <b>{Math.round(bv)} mg</b> left at {bed}.
            </>
          ) : (
            <>
              At {bed} you’ll still have <b>{Math.round(bv)} mg</b> of caffeine in you. {safe !== null ? <>Sleep-safe from <b>{fromM(safe)}</b>.</> : 'You are not sleeping tonight.'}
            </>
          )}
        </p>
        <svg className="chart" viewBox="0 0 420 230" role="img" aria-label="Caffeine across the day">
          {grid.map(v => (
            <g key={v}>
              <line x1="34" x2="410" y1={Y(v)} y2={Y(v)} className="gl" />
              <text x="28" y={Y(v) + 3} textAnchor="end" className="ax">
                {v}
              </text>
            </g>
          ))}
          {['06', '12', '18', '00', '06'].map((l, i) => (
            <text key={i} x={X(i * 360)} y="216" textAnchor="middle" className="ax">
              {l}:00
            </text>
          ))}
          <path d={area} className="area" />
          <path d={line} className="ln" />
          <line x1="34" x2="410" y1={Y(50)} y2={Y(50)} className="safe" />
          <text x="410" y={Y(50) - 5} textAnchor="end" className="safe-t">
            50 mg
          </text>
          <line x1={X(toM(bed))} x2={X(toM(bed))} y1="16" y2="200" className="bed" />
          <text x={X(toM(bed)) - 4} y="26" textAnchor="end" className="bed-t">
            bed {bed}
          </text>
          {list.map((d, i) => (
            <circle key={i} cx={X(toM(d.t))} cy="200" r="3.5" className="dot" />
          ))}
        </svg>
        <p className="note-ex">Each drink absorbs over 45 minutes, then halves every half-life. 50 mg is roughly where sleep stops fighting back.</p>
      </div>
    </div>
  )
}

/* ---------------- Fair Split ---------------- */
export function Split() {
  const people = ['You', 'Ana', 'Ben', 'Mo']
  const [payer, setPayer] = useState(0)
  const [tip, setTip] = useState(10)
  const [items, setItems] = useState([
    { n: 'Smørrebrød platter', p: 340, w: [0, 1, 2, 3] },
    { n: 'Craft beers ×5', p: 375, w: [0, 2, 3] },
    { n: 'Kombucha', p: 55, w: [1] },
    { n: 'Fries', p: 85, w: [0, 1, 2, 3] },
    { n: 'Dessert to share', p: 120, w: [1, 2] },
  ])
  const share = people.map((_, k) => items.reduce((s, it) => (it.w.includes(k) && it.w.length ? s + it.p / it.w.length : s), 0) * (1 + tip / 100))
  const total = share.reduce((a, b) => a + b, 0)
  return (
    <div className="split">
      <span className="eyebrow">Dinner in Nørrebro · example bill, DKK</span>
      <div className="split-rows">
        {items.map((it, i) => (
          <div className="split-row" key={i}>
            <input aria-label="Item" value={it.n} onChange={e => setItems(a => a.map((x, j) => (j === i ? { ...x, n: e.target.value } : x)))} />
            <input type="number" min="0" step="5" aria-label="Price" value={it.p} onChange={e => setItems(a => a.map((x, j) => (j === i ? { ...x, p: Math.max(0, +e.target.value || 0) } : x)))} />
            <div className="who">
              {people.map((p, k) => (
                <button key={p} type="button" aria-pressed={it.w.includes(k)} onClick={() => setItems(a => a.map((x, j) => (j === i ? { ...x, w: x.w.includes(k) ? x.w.filter(z => z !== k) : [...x.w, k] } : x)))}>
                  {p}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="split-ctrl">
        <button type="button" className="mbtn" onClick={() => setItems(a => [...a, { n: 'New item', p: 50, w: [0] }])}>
          Add item
        </button>
        <label className="mrange">
          Tip {tip}%
          <input type="range" min="0" max="25" value={tip} onChange={e => setTip(+e.target.value)} />
        </label>
        <label className="mrange">
          Paid by
          <select value={payer} onChange={e => setPayer(+e.target.value)}>
            {people.map((p, i) => (
              <option key={p} value={i}>
                {p}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="owes">
        {people.map((p, k) => (
          <div key={p}>
            <b>{(k === payer ? total : share[k]).toFixed(0)} kr</b>
            <span>{k === payer ? `${p} paid the bill` : `${p} → ${people[payer]}`}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ---------------- Terminal ---------------- */
export function Terminal() {
  const [lines, setLines] = useState<{ t: string; c?: string }[]>([
    { t: 'Last login: ' + new Date().toDateString() + ' on ttys001', c: 'm' },
    { t: 'Welcome to HaroonOS. Type help.', c: 'c' },
  ])
  const box = useRef<HTMLDivElement>(null)
  const inp = useRef<HTMLInputElement>(null)
  useEffect(() => {
    box.current!.scrollTop = box.current!.scrollHeight
  }, [lines])
  const pr = (t: string, c?: string) => setLines(l => [...l, { t, c }])
  const ascii = async () => {
    const im = await loadImg('/img/cutout.png')
    const cw = 64,
      ch = Math.round(((cw * im.height) / im.width) * 0.5)
    const o = document.createElement('canvas')
    o.width = cw
    o.height = ch
    const g = o.getContext('2d')!
    g.drawImage(im, 0, 0, cw, ch)
    const d = g.getImageData(0, 0, cw, ch).data,
      ramp = ' .:-=+*#%@'
    let s = ''
    for (let y = 0; y < ch; y++) {
      for (let x = 0; x < cw; x++) {
        const i = (y * cw + x) * 4
        if (d[i + 3] < 90) {
          s += ' '
          continue
        }
        const l = (0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]) / 255
        s += ramp[Math.min(9, Math.floor(l * 10))]
      }
      s += '\n'
    }
    pr(s, 'a')
    pr('Haroon Ajmal · Data Analyst Intern, UNOPS · Co-founder, TechRealm · B.S. Data Science, UW–Madison', 'g')
  }
  const run = async (v: string) => {
    pr('haroon@home ~ % ' + v, 'm')
    if (!v) return
    const [cmd, ...rest] = v.split(' ')
    const arg = rest.join(' ')
    if (v === 'help') pr('whoami · ls · cat <file> · open <forecast|xray|depth|sleep|split|camera|files|resume> · fly · sudo hire haroon · clear')
    else if (v === 'whoami') await ascii()
    else if (v === 'ls') pr('Projects/  Photos/  Haroon Ajmal – Resume.pdf  Read me.txt')
    else if (cmd === 'cat') pr(arg.includes('read') ? 'Drag icons around. Top-right corner for Control Center. The fly is your cursor.' : 'cat: try “cat readme”')
    else if (cmd === 'open') {
      const map: Record<string, () => void> = { forecast: () => openApp('forecast'), xray: () => openApp('xray'), depth: () => openApp('depth'), sleep: () => openApp('sleep'), split: () => openApp('split'), camera: () => openApp('camera'), files: () => openApp('finder', 'desktop', 'Desktop'), resume: () => openNode('resume') }
      if (map[arg]) {
        map[arg]()
        pr('opening ' + arg + '…', 'g')
      } else pr('open: no such app: ' + arg)
    } else if (v === 'fly') pr('fly: on duty. It reads the notes on the desk and pins them to the board.')
    else if (v === 'sudo hire haroon') {
      pr('[sudo] password for recruiter: ********', 'm')
      pr('Permission granted. Opening contact…', 'g')
      setTimeout(() => document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' }), 700)
    } else if (v === 'clear') setLines([])
    else if (v === 'date') pr(new Date().toString())
    else pr('zsh: command not found: ' + v)
  }
  return (
    <div className="term" onClick={() => inp.current?.focus()}>
      <div className="term-out" ref={box}>
        {lines.map((l, i) => (
          <div key={i} className={l.c}>
            {l.t}
          </div>
        ))}
        <label className="term-in">
          <span>haroon@home ~ %</span>
          <input
            ref={inp}
            aria-label="Terminal command"
            autoComplete="off"
            spellCheck={false}
            onKeyDown={e => {
              if (e.key !== 'Enter') return
              const v = (e.target as HTMLInputElement).value.trim()
              ;(e.target as HTMLInputElement).value = ''
              run(v)
            }}
          />
        </label>
      </div>
    </div>
  )
}

/* ---------------- Launchpad ---------------- */
const IDEAS: [string, string, string, string][] = [
  ['Doodle → Dataset', 'D', '#6E8BFF', 'Draw a squiggle; it finds the real country statistic with the closest shape.'],
  ['Excel Exorcist', 'X', '#1E8C5A', 'Drop a cursed spreadsheet; get a tidy table and a list of every fix.'],
  ['Paper Scanner', 'P', '#3A3F48', 'Photo of a page in, flat clean PDF out. Homography and adaptive threshold.'],
  ['Receipt → Budget', 'R', '#C96E4B', 'OCR in the browser, then categorised spending.'],
  ['Fair Rent', 'F', '#7A5AF8', 'Split rent by room size and light with an envy-free algorithm.'],
  ['Meeting Cost', 'M', '#E04A4A', 'A live ticker of what this meeting costs.'],
  ['Chart Crimes', 'C', '#2468B4', 'Judges your chart: truncated axes, dual axes, pie crimes.'],
  ['Laundry Oracle', 'L', '#2E9E5B', 'When will it dry? From the humidity forecast.'],
  ['Bike or Metro', 'B', '#5FA8E8', 'Copenhagen commute twin: time, cost, CO₂, rain risk.'],
  ['Inbox Weather', 'W', '#4A3C8C', 'Paste subject lines; get your week as a weather forecast.'],
]
const BUILT: [string, string, string, string, () => void][] = [
  ['Depth', 'D', '#5B6BD6', 'A photo as an orbitable point cloud.', () => openApp('depth')],
  ['Can I Sleep Yet?', 'Z', '#3B2F7A', 'Caffeine half-life against your bedtime.', () => openApp('sleep')],
  ['Fair Split', 'F', '#13824F', 'Split a bill without the argument.', () => openApp('split')],
  ['Preview', 'R', '#6B717D', 'The résumé, rendered in here.', () => openNode('resume')],
]
export function Launchpad() {
  const [sel, setSel] = useState<number | null>(null)
  return (
    <div className="pad">
      <div className="pad-grid">
        {BUILT.map(a => (
          <button key={a[0]} type="button" onClick={a[4]} title={a[3]}>
            <i style={{ background: `linear-gradient(160deg, ${a[2]}, color-mix(in srgb, ${a[2]} 60%, #000))` }}>{a[1]}</i>
            <span>{a[0]}</span>
          </button>
        ))}
        {IDEAS.map((a, i) => (
          <button key={a[0]} type="button" aria-pressed={sel === i} onClick={() => setSel(i)}>
            <i style={{ background: `linear-gradient(160deg, ${a[2]}, color-mix(in srgb, ${a[2]} 60%, #000))` }}>{a[1]}</i>
            <span>{a[0]}</span>
          </button>
        ))}
      </div>
      <div className="pad-side">
        <span className="eyebrow">{sel === null ? 'Built, then ideas' : 'In the queue'}</span>
        <h3>{sel === null ? 'Pick one' : IDEAS[sel][0]}</h3>
        <p>{sel === null ? 'The first four open. The rest are next.' : IDEAS[sel][3]}</p>
      </div>
    </div>
  )
}
