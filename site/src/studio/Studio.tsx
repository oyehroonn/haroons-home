import { useEffect, useMemo, useRef, useState } from 'react'
import Reel from './Reel'
import { seeded } from '../lib/util'
import { studio, QUEUE, tableX, type Item } from './store'
import './studio.css'

/** Torn-paper outline: a polygon with small random bites along every edge. */
function torn(seed: number, amt = 1.6) {
  const r = seeded(seed * 97 + 13)
  const pts: string[] = []
  const n = 9
  for (let i = 0; i <= n; i++) pts.push(`${(i / n) * 100}% ${r() * amt}%`)
  for (let i = 1; i <= n; i++) pts.push(`${100 - r() * amt * 0.6}% ${(i / n) * 100}%`)
  for (let i = n - 1; i >= 0; i--) pts.push(`${(i / n) * 100}% ${100 - r() * amt}%`)
  for (let i = n - 1; i >= 1; i--) pts.push(`${r() * amt * 0.6}% ${(i / n) * 100}%`)
  return `polygon(${pts.join(',')})`
}
const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7) >>> 0

function Pin({ kind, color }: { kind: 'pin' | 'tape'; color?: string }) {
  return kind === 'pin' ? <i className="pushpin" style={color ? { ['--pc' as any]: color } : undefined} /> : <i className="tape" />
}

function Flow() {
  const box = (x: number, y: number, t: string, s?: string) => (
    <g>
      <rect x={x} y={y} width="104" height="40" rx="6" />
      <text x={x + 52} y={y + (s ? 18 : 24)}>{t}</text>
      {s && (
        <text x={x + 52} y={y + 31} className="s">
          {s}
        </text>
      )}
    </g>
  )
  return (
    <svg viewBox="0 0 400 210" className="flow-svg" aria-label="Pipeline: SQL tenders, features, seven boosted models, re-forecast, alerts">
      <defs>
        <marker id="ah" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M0 0L8 4L0 8z" />
        </marker>
      </defs>
      <text x="8" y="16" className="h">
        early-warning pipeline
      </text>
      {box(8, 34, 'SQL tenders', '50K+ rows')}
      {box(148, 34, 'features', 'stage, peers')}
      {box(288, 34, '7 × GBT', 'per stage')}
      {box(148, 130, 're-forecast', 'rolling')}
      {box(288, 130, 'alerts', '70% caught')}
      <path d="M112 54h32M252 54h32M340 74v20H200v32M252 150h32" className="arr" markerEnd="url(#ah)" />
      <path d="M60 74c0 60 30 76 84 76" className="arr dash" markerEnd="url(#ah)" />
      <text x="40" y="196" className="hand">
        retrain when drift &gt; p85
      </text>
    </svg>
  )
}

function Chart() {
  const bars = [62, 66, 64, 71, 74, 79, 83, 86]
  return (
    <svg viewBox="0 0 200 120" className="chart-svg" aria-label="Held-out accuracy rising across eight model versions">
      {[30, 60, 90].map(y => (
        <line key={y} x1="10" x2="192" y1={y} y2={y} className="g" />
      ))}
      {bars.map((b, i) => (
        <rect key={i} x={16 + i * 22} y={110 - b} width="12" height={b} rx="2" className={i > 4 ? 'hi' : ''} />
      ))}
      <path d="M22 50 L44 46 L66 48 L88 40 L110 36 L132 30 L154 24 L176 20" className="ln" />
      <text x="150" y="14" className="hand">
        +20%
      </text>
    </svg>
  )
}

function Graph() {
  const nodes: [number, number, string, number][] = [
    [100, 60, 'PK', 1],
    [40, 30, 'inflation', 0],
    [160, 28, 'conflict', 0],
    [170, 95, 'sanctions', 0],
    [36, 100, 'HN', 1],
    [100, 118, 'MM', 1],
  ]
  const edges = [
    [0, 1],
    [0, 2],
    [0, 3],
    [4, 1],
    [5, 2],
    [5, 3],
    [4, 3],
  ]
  return (
    <svg viewBox="0 0 200 140" className="graph-svg" aria-label="Knowledge graph linking countries to risks">
      {edges.map(([a, b], i) => (
        <line key={i} x1={nodes[a][0]} y1={nodes[a][1]} x2={nodes[b][0]} y2={nodes[b][1]} />
      ))}
      {nodes.map(([x, y, t, c]) => (
        <g key={t}>
          <circle cx={x} cy={y} r={c ? 13 : 9} className={c ? 'c' : 'r'} />
          <text x={x} y={y + (c ? 4 : 22)}>{t}</text>
        </g>
      ))}
    </svg>
  )
}

function GradCam() {
  return (
    <div className="gradcam" aria-label="Grad-CAM heatmap over an MRI slice" role="img">
      <i className="brain" />
      <i className="heat" />
    </div>
  )
}

function BoardItem({ it }: { it: Item }) {
  const seed = hash(it.id)
  const clip = useMemo(() => torn(seed, it.type === 'parch' ? 2.2 : 0.6), [seed, it.type])
  const style = { left: it.x + '%', top: it.y + '%', width: it.w + '%', ['--rot' as any]: it.rot + 'deg' }
  const inner = (() => {
    switch (it.type) {
      case 'parch':
        return (
          <div className="parch" style={{ clipPath: clip }}>
            <h5>{it.title}</h5>
            {it.lines?.map((l, i) => <p key={i}>{l}</p>)}
            {it.scrawl && <span className="scrawl">{it.scrawl}</span>}
          </div>
        )
      case 'flow':
        return (
          <div className="paper grid-paper">
            <Flow />
          </div>
        )
      case 'chart':
        return (
          <div className="paper">
            <span className="cap">{it.title}</span>
            <Chart />
            <span className="cap s">{it.caption}</span>
          </div>
        )
      case 'photo':
        return (
          <figure className="polaroid">
            <img src={it.src} alt={it.caption || ''} loading="lazy" draggable={false} />
            <figcaption>{it.caption}</figcaption>
          </figure>
        )
      case 'gradcam':
        return (
          <figure className="polaroid dark">
            <GradCam />
            <figcaption>{it.caption}</figcaption>
          </figure>
        )
      case 'graph':
        return (
          <div className="paper">
            <Graph />
            <span className="cap s">{it.caption}</span>
          </div>
        )
      case 'note':
        return (
          <div className="sticky" style={{ background: it.color }}>
            <h5>{it.title}</h5>
            {it.lines?.map((l, i) => <p key={i}>{l}</p>)}
          </div>
        )
      case 'index':
        return (
          <div className="index">
            <h5>{it.title}</h5>
            {it.lines?.map((l, i) => <p key={i}>{l}</p>)}
          </div>
        )
    }
  })()
  return (
    <div className={'b-item' + (it.fresh ? ' fresh' : '')} style={style} data-board-item={it.id}>
      <Pin kind={it.pin} />
      {inner}
      {it.fresh && <span className="new-stamp">{it.when}</span>}
    </div>
  )
}

export default function Studio() {
  const board = studio.use(s => s.board)
  const table = studio.use(s => s.table)
  const boardRef = useRef<HTMLDivElement>(null)
  const [lines, setLines] = useState<string>('')

  // red string between related notes
  useEffect(() => {
    const el = boardRef.current!
    const draw = () => {
      const R = el.getBoundingClientRect()
      const pin = (id: string) => {
        const e = el.querySelector(`[data-board-item="${id}"] .pushpin, [data-board-item="${id}"] .tape`) as HTMLElement | null
        if (!e) return null
        const r = e.getBoundingClientRect()
        return [((r.left + r.width / 2 - R.left) / R.width) * 1000, ((r.top + r.height / 2 - R.top) / R.height) * 562.5]
      }
      const pairs = [
        ['ews', 'flow'],
        ['flow', 'acc'],
        ['ews', 'kg'],
        ['brain', 'gradcam'],
        ['acc', 'duan'],
        ['med', 'cph'],
      ]
      const fresh = board.filter(b => b.fresh).map(b => b.id)
      for (let i = 1; i < fresh.length; i++) pairs.push([fresh[i - 1], fresh[i]])
      let d = ''
      for (const [a, b] of pairs) {
        const p = pin(a),
          q = pin(b)
        if (!p || !q) continue
        d += `M${p[0]} ${p[1]}Q${(p[0] + q[0]) / 2} ${Math.max(p[1], q[1]) + 30} ${q[0]} ${q[1]}`
      }
      setLines(d)
    }
    const t = setTimeout(draw, 60)
    const ro = new ResizeObserver(draw)
    ro.observe(el)
    return () => {
      clearTimeout(t)
      ro.disconnect()
    }
  }, [board])

  return (
    <section id="studio" className="studio bleed" aria-labelledby="studio-h">
      <div className="studio-head">
        <div className="sec-head">
          <span className="eyebrow">Live · the studio</span>
          <h2 className="title" id="studio-h">
            My <span className="ty" data-ok="workstation" data-bad="workstaton">workstation</span>, and the board the fly keeps for me
          </h2>
          <p className="lede">The board holds what I’m working on. New notes land on the desk, and the fly reads each one, carries it up and pins it wherever there’s room.</p>
        </div>
      </div>
      <Reel />
      <div className="board-frame">
        <div className="board" id="board" ref={boardRef}>
          <svg className="strings" viewBox="0 0 1000 562.5" preserveAspectRatio="none" aria-hidden="true">
            <path d={lines} />
          </svg>
          {board.map(it => (
            <BoardItem key={it.id} it={it} />
          ))}
          <span className="zone-label">latest ↘</span>
        </div>
      </div>
      <div className="table">
        <div className="table-top">
          {table.map(t => {
            const q = QUEUE[t.q]
            return (
              <div key={t.id} className="t-item" style={{ left: tableX(t.slot) + '%', ['--rot' as any]: t.rot + 'deg' }} data-table-id={t.id}>
                <div className={q.type === 'note' ? 'sticky' : q.type === 'index' ? 'index' : 'parch'} style={q.type === 'parch' ? { clipPath: torn(hash(t.id), 2.2) } : q.color ? { background: q.color } : undefined}>
                  <h5>{q.title}</h5>
                  {q.lines?.map((l, i) => <p key={i}>{l}</p>)}
                </div>
              </div>
            )
          })}
          <div className="jar-wrap" data-solid>
            <div className="jar" id="jar">
              <div className="jar-glass" />
              <span className="jar-label">ANALYST · HANDLE WITH CARE</span>
            </div>
          </div>
          <div className="mug" aria-hidden="true" />
          <div className="pens" aria-hidden="true">
            <i />
            <i />
          </div>
        </div>
        <div className="table-edge" aria-hidden="true" />
      </div>
    </section>
  )
}
