import { useEffect, useRef, useState } from 'react'
import { seeded } from '../lib/util'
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

type Day = { date: string; count: number; level: number }

function Contributions() {
  const [days, setDays] = useState<Day[] | null>(null)
  const [live, setLive] = useState(false)
  useEffect(() => {
    let dead = false
    fetch('https://github-contributions-api.jogruber.de/v4/oyehroonn?y=last')
      .then(r => (r.ok ? r.json() : Promise.reject()))
      .then(d => {
        if (dead) return
        setDays(d.contributions.slice(-182))
        setLive(true)
      })
      .catch(() => {
        const r = seeded(11)
        const out: Day[] = []
        for (let i = 0; i < 182; i++) {
          const v = r()
          out.push({ date: '', count: 0, level: v > 0.85 ? 4 : v > 0.68 ? 3 : v > 0.5 ? 2 : v > 0.32 ? 1 : 0 })
        }
        if (!dead) setDays(out)
      })
    return () => {
      dead = true
    }
  }, [])
  const total = days?.reduce((s, d) => s + d.count, 0) || 0
  return (
    <div className="card contrib-card" data-solid>
      <div className="row">
        <span className="eyebrow">GitHub · last 26 weeks</span>
        <a className="note-ex" href="https://github.com/oyehroonn" target="_blank" rel="noreferrer">
          github.com/oyehroonn
        </a>
      </div>
      <div className="contrib" role="img" aria-label={live ? `${total} contributions in the last 26 weeks` : 'Contribution graph'}>
        {(days || []).map((d, i) => (
          <i key={i} className={'l' + d.level} title={d.date ? `${d.count} on ${d.date}` : undefined} />
        ))}
      </div>
      <p className="note-ex">{live ? `${total} contributions, pulled live from GitHub.` : 'Live data loads on the deployed site.'}</p>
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
  return (
    <section id="skills" aria-labelledby="skills-h">
      <div className="sec-head">
        <span className="eyebrow">Skills</span>
        <h2 className="title" id="skills-h">
          The player card. Ratings are self-assessed, and the evidence is next to each one.
        </h2>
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
          <div className="card evidence" data-solid>
            <span className="eyebrow">{hot === null ? 'Hover a stat for the evidence' : STATS[hot][0]}</span>
            <p>{hot === null ? 'Each rating links to where I actually used it.' : STATS[hot][2]}</p>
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
              <div key={k} className="card cs" data-solid>
                <b>{v}</b>
                <span>{k}</span>
              </div>
            ))}
          </div>
          <div className="card traits" data-solid>
            {TRAITS.map(([k, v]) => (
              <div key={k} className="tr-row">
                <span className="eyebrow">{k}</span>
                <p>{v}</p>
              </div>
            ))}
          </div>
          <Contributions />
        </div>
      </div>
    </section>
  )
}
