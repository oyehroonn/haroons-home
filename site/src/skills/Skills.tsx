import { useEffect, useRef, useState } from 'react'
import { getContrib, type Day } from '../lib/contrib'
import { reduceMotion } from '../lib/util'
import './skills.css'

const STATS: [string, number, string][] = [
  ['SQL', 93, 'PostgreSQL, MySQL, BigQuery. 50K+ tender rows a day at UNOPS.'],
  ['PYT', 91, 'pandas, NumPy, scikit-learn, Playwright. Most of what I build.'],
  ['ML', 88, 'XGBoost/LightGBM, PyTorch, TensorFlow. 7 production forecasters, CNNs at 95.86%.'],
  ['VIZ', 90, 'Looker Studio, Tableau, Power BI. The medicines report, the exception dashboards.'],
  ['PM', 86, 'Ten-person teams, roadmaps, stakeholder reporting, 25+ exec presentations.'],
  ['LDR', 87, 'Founded DSA (300+), co-founded TechRealm, captained volleyball Team A.'],
]

const TRAITS = [
  ['Languages', 'SQL · Python · R · Java · TypeScript'],
  ['Analytics', 'Looker Studio · Tableau · Power BI · A/B testing · forecasting · cohorts'],
  ['ML & stats', 'Gradient boosting · regression · time series · cross-validation · feature engineering'],
  ['Data eng', 'ETL · Playwright/BS4 · Docker · GCP · Salesforce · Git · Hugging Face'],
]

const CAREER: [string, string][] = [
  ['A* grades', '10'],
  ["Dean's List", '×3'],
  ['GPA', '3.71'],
  ['AI products', '8+'],
  ['Projects', '12'],
  ['Countries lived', '4'],
]


const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** Full-year graph laid out like GitHub's: columns are weeks, rows Sun–Sat. */
function Contributions() {
  const [days, setDays] = useState<Day[] | null>(null)
  const [live, setLive] = useState(false)
  useEffect(() => {
    let dead = false
    getContrib().then(r => {
      if (dead) return
      setDays(r.days)
      setLive(r.live)
    })
    return () => {
      dead = true
    }
  }, [])
  const list = days || []
  const lead = list.length ? new Date(list[0].date + 'T00:00:00').getDay() : 0
  const weeks = Math.ceil((lead + list.length) / 7)
  // a month label sits over the first week column that starts in that month
  const months: { col: number; m: string }[] = []
  list.forEach((d, i) => {
    const dt = new Date(d.date + 'T00:00:00')
    if (dt.getDate() <= 7 && dt.getDay() === 0) months.push({ col: Math.floor((lead + i) / 7), m: MONTHS[dt.getMonth()] })
  })
  const total = list.reduce((s, d) => s + d.count, 0)
  let best = 0,
    run = 0,
    active = 0,
    top: Day | null = null
  for (const d of list) {
    run = d.count ? run + 1 : 0
    best = Math.max(best, run)
    if (d.count) active++
    if (!top || d.count > top.count) top = d
  }
  return (
    <div className="card contrib-card" data-solid>
      <div className="row">
        <span className="eyebrow">GitHub · last 12 months</span>
        <a className="note-ex" href="https://github.com/oyehroonn" target="_blank" rel="noreferrer">
          github.com/oyehroonn
        </a>
      </div>
      <div className="contrib-scroll">
        <div className="contrib-grid" style={{ ['--weeks' as any]: weeks }}>
          <div className="contrib-months" aria-hidden="true">
            {months.map(m => (
              <span key={m.col} style={{ gridColumn: m.col + 1 }}>
                {m.m}
              </span>
            ))}
          </div>
          <div className="contrib-days" aria-hidden="true">
            <span style={{ gridRow: 2 }}>Mon</span>
            <span style={{ gridRow: 4 }}>Wed</span>
            <span style={{ gridRow: 6 }}>Fri</span>
          </div>
          <div className="contrib" role="img" aria-label={live ? `${total} contributions in the last year` : 'Contribution graph'}>
            {Array.from({ length: lead }, (_, i) => (
              <i key={'p' + i} className="pad" />
            ))}
            {list.map((d, i) => (
              <i key={i} className={'l' + d.level} title={live ? `${d.count} contribution${d.count === 1 ? '' : 's'} on ${d.date}` : undefined} />
            ))}
          </div>
        </div>
      </div>
      <div className="contrib-foot">
        <p className="note-ex">
          {live ? (
            <>
              <b>{total}</b> contributions · <b>{active}</b> active days · longest streak <b>{best}</b> days
              {top && top.count > 0 ? (
                <>
                  {' '}
                  · busiest <b>{top.date}</b> ({top.count})
                </>
              ) : null}
            </>
          ) : (
            'Live data loads on the deployed site.'
          )}
        </p>
        <span className="contrib-key" aria-hidden="true">
          Less
          {[0, 1, 2, 3, 4].map(l => (
            <i key={l} className={'l' + l} />
          ))}
          More
        </span>
      </div>
    </div>
  )
}

export default function Skills() {
  const ref = useRef<HTMLDivElement>(null)
  const [hot, setHot] = useState<number | null>(null)
  const move = (e: React.PointerEvent) => {
    const el = ref.current!,
      r = el.getBoundingClientRect(),
      x = (e.clientX - r.left) / r.width,
      y = (e.clientY - r.top) / r.height
    el.style.setProperty('--rx', `${(0.5 - y) * 16}deg`)
    el.style.setProperty('--ry', `${(x - 0.5) * 20}deg`)
    el.style.setProperty('--fx', `${x * 100}%`)
    el.style.setProperty('--fy', `${y * 100}%`)
  }
  const leave = () => {
    const el = ref.current!
    el.style.setProperty('--rx', '0deg')
    el.style.setProperty('--ry', '0deg')
  }
  // while nobody is hovering, the card turns slowly with the page scroll
  useEffect(() => {
    if (reduceMotion) return
    let hovering = false
    const el = ref.current!
    const over = () => (hovering = true)
    const out = () => (hovering = false)
    const onScroll = () => {
      if (hovering) return
      const box = el.getBoundingClientRect()
      const centre = Math.max(-0.6, Math.min(0.6, (box.top + box.height / 2) / innerHeight - 0.5))
      el.style.setProperty('--ry', `${(-centre * 28).toFixed(2)}deg`)
      el.style.setProperty('--rx', `${(centre * 6).toFixed(2)}deg`)
    }
    el.addEventListener('pointerenter', over)
    el.addEventListener('pointerleave', out)
    addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => {
      el.removeEventListener('pointerenter', over)
      el.removeEventListener('pointerleave', out)
      removeEventListener('scroll', onScroll)
    }
  }, [])
  return (
    <section tabIndex={-1} id="skills" aria-labelledby="skills-h">
      <div className="sec-head" data-reveal>
        <span className="eyebrow">02 / The toolkit</span>
        <h2 className="title" id="skills-h">
          The player card.
        </h2>
          <p className="section-note">A mix of data science, engineering, and curiosity.</p>
      </div>
      <div className="skills">
        <div className="fut-wrap" onPointerMove={move} onPointerLeave={leave}>
          <div className="fut" ref={ref}>
            <div className="fut-foil" />
            <div className="fut-head">
              <b className="ovr">89</b>
              <span className="pos">DS</span>
              <span className="nat" title="Pakistan">
                <svg viewBox="0 0 30 20" width="30" height="20" aria-hidden="true">
                  <rect width="30" height="20" fill="#01411C" />
                  <rect width="7.5" height="20" fill="#fff" />
                  <circle cx="19.5" cy="10" r="5.2" fill="#fff" />
                  <circle cx="21" cy="8.8" r="4.6" fill="#01411C" />
                  <path d="M23.6 5.6l.5 1.5 1.6 0-1.3.9.5 1.5-1.3-.9-1.3.9.5-1.5-1.3-.9 1.6 0z" fill="#fff" />
                </svg>
              </span>
              <span className="club">UNOPS</span>
            </div>
            <img src="/img/cutout.png" alt="Haroon Ajmal" className="fut-photo" draggable={false} />
            <div className="fut-name">AJMAL</div>
            <div className="fut-stats">
              {STATS.map(([k, v], i) => (
                <button type="button" key={k} onMouseEnter={() => setHot(i)} onFocus={() => setHot(i)} className={hot === i ? 'on' : ''}>
                  <b>{v}</b> {k}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="skills-r">
          <div className="card evidence" data-solid data-reveal>
            <span className="eyebrow">{hot === null ? 'Hover a stat' : STATS[hot][0]}</span>
            <p>{hot === null ? 'Self-rated. Each one says where it was earned.' : STATS[hot][2]}</p>
            <div className="bars-list">
              {STATS.map(([k, v], i) => (
                <div key={k} className={'bl' + (hot === i ? ' on' : '')}>
                  <span>{k}</span>
                  <i>
                    <b style={{ width: v + '%' }} />
                  </i>
                  <em>{v}</em>
                </div>
              ))}
            </div>
          </div>
          <div className="career">
            {CAREER.map(([k, v]) => (
              <div key={k} className="card cs" data-solid data-reveal>
                <b>{v}</b>
                <span>{k}</span>
              </div>
            ))}
          </div>
          <div className="card traits" data-solid data-reveal>
            {TRAITS.map(([k, v]) => (
              <div key={k} className="tr-row">
                <span className="eyebrow">{k}</span>
                <p>{v}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
      <Contributions />
    </section>
  )
}
