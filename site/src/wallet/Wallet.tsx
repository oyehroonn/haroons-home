import { useEffect, useRef, useState } from 'react'
import { CARDS, type JourneyCard } from './cards'
import { track } from '../lib/analytics'
import { reduceMotion } from '../lib/util'
import { vpoStore } from './vpo'
import './wallet.css'

export function CardFace({ c }: { c: JourneyCard }) {
  return (
    <div className={`jc-face ${c.theme}`}>
      <div className="jc-top">
        <div className="jc-mark">{c.mark}</div>
        <span className="jc-when">{c.when}</span>
      </div>
      <div className="jc-mid">
        <h4>{c.title}</h4>
        <p>{c.sub}</p>
      </div>
      <div className="jc-foot">
        <span>{c.place}</span>
        <span>{c.label}</span>
      </div>
    </div>
  )
}

function CardBack({ c }: { c: JourneyCard }) {
  return (
    <div className={`jc-back ${c.theme}`}>
      <h5>{c.back.heading}</h5>
      {c.back.rows && (
        <table>
          <tbody>
            {c.back.rows.map(([a, b], i) => (
              <tr key={i}>
                <td>{a}</td>
                <td className={b === 'C' ? 'g c' : 'g'}>{b}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {c.back.bullets && (
        <ul>
          {c.back.bullets.map((b, i) => (
            <li key={i}>{b}</li>
          ))}
        </ul>
      )}
      {c.back.extra && (
        <>
          <h6>{c.back.extra.heading}</h6>
          <ul>
            {c.back.extra.bullets.map((b, i) => (
              <li key={i}>{b}</li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

function VpoCard() {
  const p = vpoStore.use(s => s)
  const on = (t: number) => (p.pct >= t ? ' on' : '')
  return (
    <div className="jc-face ghost" id="vpo" data-fly-target="vpo">
      <div className={'v-fill' + on(15)} />
      <div className={'v-gold' + on(90)} />
      <div className="jc-top">
        <div className={'jc-mark' + on(55)}>
          <b className="wm">VPO</b>
          <span>Founder</span>
        </div>
        <span className="jc-when">v0.{p.ver}</span>
      </div>
      <div className="jc-mid">
        <h4 className={on(70).trim() ? 'shown' : 'ghosted'}>Next badge</h4>
        <p>The fly is building it · {p.pct}%</p>
      </div>
      <div className="v-bar">
        <i style={{ width: p.pct + '%' }} />
      </div>
    </div>
  )
}

export default function Wallet() {
  const sec = useRef<HTMLElement>(null)
  const stackRef = useRef<HTMLDivElement>(null)
  const [shown, setShown] = useState(reduceMotion ? CARDS.length + 1 : 0)
  const [sel, setSel] = useState(CARDS.length - 1)
  const [flipped, setFlipped] = useState(false)
  const [compact, setCompact] = useState(false)

  useEffect(() => {
    const onResize = () => setCompact(innerWidth < 760)
    onResize()
    addEventListener('resize', onResize)
    if (reduceMotion) return () => removeEventListener('resize', onResize)
    const onScroll = () => {
      const el = stackRef.current
      if (!el) return
      const r = el.getBoundingClientRect()
      const p = Math.min(1, Math.max(0, (innerHeight * 0.92 - r.top) / (r.height * 0.8)))
      setShown(Math.ceil(p * (CARDS.length + 1)))
    }
    onScroll()
    addEventListener('scroll', onScroll, { passive: true })
    return () => {
      removeEventListener('scroll', onScroll)
      removeEventListener('resize', onResize)
    }
  }, [])

  const OFF = compact ? 46 : 54
  const c = CARDS[sel]
  // the big card leans toward the cursor, a few degrees, and settles back when it leaves
  const tilt = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (reduceMotion || e.pointerType !== 'mouse') return
    const box = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - box.left) / box.width - 0.5
    const y = (e.clientY - box.top) / box.height - 0.5
    e.currentTarget.style.setProperty('--tx', `${-y * 10}deg`)
    e.currentTarget.style.setProperty('--ty', `${x * 12}deg`)
  }
  const untilt = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.currentTarget.style.setProperty('--tx', '0deg')
    e.currentTarget.style.setProperty('--ty', '0deg')
  }
  const pick = (i: number) => {
    setSel(i)
    setFlipped(false)
    track('journey_card', { id: CARDS[i].id })
  }

  return (
    <section tabIndex={-1} id="journey" ref={sec} className="journey" aria-labelledby="journey-h">
      <div className="journey-sticky">
        <div className="sec-head" data-reveal>
          <span className="eyebrow">01 / The journey</span>
          <h2 className="title" id="journey-h">
            The wallet.
          </h2>
          <p className="section-note">Places, people, and the work that shaped me.</p>
        </div>
        <div className="journey-grid">
          <div className="detail">
            <button type="button" className={'big' + (flipped ? ' flipped' : '')} onClick={() => setFlipped(f => !f)} onPointerMove={tilt} onPointerLeave={untilt} aria-label={`${c.title}. Press to flip.`}>
              <div className="big-in">
                <CardFace c={c} />
                <CardBack c={c} />
              </div>
              <span className="flip-tag" aria-hidden="true">
                <svg width="13" height="13" viewBox="0 0 24 24">
                  <path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                  <path d="M18 2v5h-5M6 22v-5h5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {flipped ? 'flip back' : 'flip me'}
              </span>
            </button>
            <div className="detail-meta">
              <span className="chip blue">{c.when}</span>
              <span className="chip">{c.place}</span>
            </div>
          </div>
          <div className="stack" ref={stackRef} style={{ height: OFF * CARDS.length + (compact ? 190 : 214) }}>
            {CARDS.map((card, i) => (
              <button
                key={card.id}
                type="button"
                className={'slot' + (i < shown ? ' out' : '') + (i === sel ? ' sel' : '')}
                style={{ ['--y' as any]: `${i * OFF}px`, zIndex: i + 1 }}
                onClick={() => pick(i)}
                onMouseEnter={() => track('journey_hover', { id: card.id })}
                aria-label={`${card.title}, ${card.when}`}
                aria-pressed={i === sel}
              >
                <CardFace c={card} />
              </button>
            ))}
            <div className={'slot ghost-slot' + (shown > CARDS.length ? ' out' : '')} style={{ ['--y' as any]: `${CARDS.length * OFF}px`, zIndex: CARDS.length + 1 }}>
              <VpoCard />
            </div>
            <div className="years" aria-hidden="true">
              {CARDS.map((card, i) => (
                <span key={card.id} style={{ top: i * OFF + 14, opacity: i < shown ? 1 : 0 }}>
                  {card.when}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
