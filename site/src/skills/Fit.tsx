import { ROLES, STACK } from '../../seo/data'

/** The titles and tools recruiters search for, said plainly and visibly. */
export default function Fit() {
  return (
    <div className="card fit-card" data-solid>
      <div className="fit-col">
        <span className="eyebrow">Roles I fit · entry level, graduating May 2027</span>
        {Object.entries(ROLES).map(([k, v]) => (
          <div key={k} className="fit-group">
            <h3>{k}</h3>
            <p>
              {v.map(r => (
                <span key={r} className="chip">
                  {r}
                </span>
              ))}
            </p>
          </div>
        ))}
      </div>
      <div className="fit-col">
        <span className="eyebrow">Stack · every item backed by the résumé or a public repo</span>
        {Object.entries(STACK).map(([k, v]) => (
          <div key={k} className="fit-group">
            <h3>{k}</h3>
            <p className="mono fit-stack">{v.join(' · ')}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
