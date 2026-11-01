import { useEffect, useRef, useState } from 'react'
import { issuePass, optOutStore, passStore, track, type Pass } from '../lib/analytics'
import { reduceMotion } from '../lib/util'
import './gate.css'

type Step = 'menu' | 'name' | 'org' | 'printing' | 'ticket' | 'off' | 'pass' | 'leaving'

const pause = (ms: number) => new Promise(r => setTimeout(r, reduceMotion ? 0 : ms))
const startAt = (): Step => (new URLSearchParams(location.search).get('view') === 'tour' ? 'name' : 'menu')

/** First screen: a 1960s console that asks which site you want, then builds your pass. */
export default function Gate({ onPreload, onEnter, onGone }: { onPreload: () => void; onEnter: () => void; onGone: () => void }) {
  const [step, setStep] = useState<Step>(startAt)
  const [pick, setPick] = useState(0)
  const [name, setName] = useState('')
  const [org, setOrg] = useState('')
  const [pass, setPass] = useState<Pass | null>(passStore.get())
  const opted = optOutStore.use(s => s)
  const field = useRef<HTMLInputElement>(null)
  const enterBtn = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (step === 'menu') track('gate_view')
    if (step === 'name' || step === 'org') field.current?.focus()
    if (step === 'pass') enterBtn.current?.focus()
  }, [step])

  const remember = (view: string) => {
    track('view_choice', { view })
    try {
      sessionStorage.setItem('hh_view', view)
    } catch {
      /* private mode */
    }
  }

  const build = async (who: string, company: string, reuse = false) => {
    const issued = reuse && pass ? pass : issuePass(who, company)
    setPass(issued)
    setStep('printing')
    await pause(1500)
    setStep('off')
    await pause(520)
    setStep('pass')
  }

  const tour = () => {
    onPreload()
    remember('tour')
    if (passStore.get()) build('', '', true)
    else setStep('name')
  }
  // the static page links straight here with ?view=tour
  useEffect(() => {
    if (startAt() === 'name') tour()
  }, [])
  const plain = async () => {
    remember('static')
    setStep('ticket')
    await pause(1300)
    setStep('off')
    await pause(420)
    location.href = '/static/'
  }
  const choose = (i: number) => (i === 0 ? tour() : plain())

  useEffect(() => {
    if (step !== 'menu') return
    const key = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        setPick(p => 1 - p)
      } else if (e.key === 'Enter') {
        e.preventDefault()
        choose(pick)
      } else if (e.key === '1' || e.key === '2') choose(+e.key - 1)
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  })

  const submitField = (e: React.FormEvent) => {
    e.preventDefault()
    if (step === 'name') {
      if (name.trim()) setStep('org')
      else build('', '')
    } else build(name, org)
  }

  const enter = async () => {
    onEnter()
    setStep('leaving')
    await pause(640)
    onGone()
  }

  const onPassScene = step === 'pass' || step === 'leaving'
  return (
    <div id="gate" data-section="gate" className={'gt' + (onPassScene ? ' gt-scene' : '') + (step === 'leaving' ? ' gt-leaving' : '')}>
      {!onPassScene && (
        <div className="gt-set">
          <div className={'gt-crt' + (step === 'off' ? ' gt-off' : '')}>
            <div className="gt-screen">
              {step === 'menu' && (
                <div className="gt-page">
                  <p className="gt-dim">HAROON AJMAL · CONSOLE 1964</p>
                  <h1 className="gt-title">
                    SELECT A VIEW<i className="gt-cursor" />
                  </h1>
                  <div className="gt-opts" role="menu">
                    {['TAKE THE TOUR', 'STATIC WEB'].map((label, i) => (
                      <button key={label} type="button" role="menuitem" className={'gt-opt' + (pick === i ? ' on' : '')} data-cta={'Gate · ' + label} onPointerEnter={() => setPick(i)} onClick={() => choose(i)}>
                        <span className="gt-num">{i + 1}</span>
                        <span>
                          <b>{label}</b>
                          <small>{i === 0 ? 'The full site. We build your pass first.' : 'Plain HTML. Black and white. Short.'}</small>
                        </span>
                      </button>
                    ))}
                  </div>
                  <p className="gt-dim gt-keys gt-menu-keys">PRESS 1 OR 2</p>
                </div>
              )}
              {(step === 'name' || step === 'org') && (
                <form className="gt-page" onSubmit={submitField}>
                  <p className="gt-dim">VISITOR PASS · STEP {step === 'name' ? 1 : 2} OF 2</p>
                  <label className="gt-title gt-ask" htmlFor="gt-field">
                    {step === 'name' ? 'YOUR NAME?' : 'COMPANY?'}
                  </label>
                  <div className="gt-input">
                    <span aria-hidden="true">&gt;</span>
                    <input id="gt-field" ref={field} key={step} value={step === 'name' ? name : org} maxLength={step === 'name' ? 40 : 60} autoComplete={step === 'name' ? 'name' : 'organization'} spellCheck={false} onChange={e => (step === 'name' ? setName : setOrg)(e.target.value)} />
                  </div>
                  <button type="submit" className="gt-go" data-cta={step === 'name' ? 'Gate · name' : 'Gate · company'}>
                    {step === 'name' ? (name.trim() ? 'CONTINUE' : 'STAY ANONYMOUS') : org.trim() ? 'BUILD MY PASS' : 'SKIP'}
                  </button>
                  <p className="gt-dim gt-keys">{step === 'name' ? 'SAVED WITH YOUR VISIT LOG. OPTIONAL.' : 'OPTIONAL.'}</p>
                </form>
              )}
              {step === 'printing' && (
                <div className="gt-page gt-print" aria-live="polite">
                  <p>ENCODING VISITOR {pass?.no}</p>
                  <p>WRITING TO CARD</p>
                  <p>BUILDING PASS</p>
                </div>
              )}
              {step === 'ticket' && (
                <div className="gt-page gt-print" aria-live="polite">
                  <p>LOADING PLAIN TEXT</p>
                  <pre>{'+--------------------+\n|  ADMIT ONE         |\n|  NO FRILLS         |\n+--------------------+'}</pre>
                </div>
              )}
            </div>
          </div>
          <div className="gt-plate">
            <span className="gt-knob" />
            <span className="gt-knob" />
            <p>
              Visits are logged.{' '}
              <button type="button" onClick={() => optOutStore.set(v => !v)}>
                {opted ? 'Logging off. Turn on' : 'Turn off'}
              </button>
            </p>
            <i className="gt-led" />
          </div>
        </div>
      )}
      {onPassScene && pass && (
        <div className="gt-passwrap">
          <div className="gt-pass">
            <i className="gt-sweep" />
            <div className="gt-pass-top">
              <span className="bars" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              <span>Visitor</span>
            </div>
            <div className="gt-pass-name">{pass.name}</div>
            <div className="gt-pass-org">{pass.org || 'Guest of Haroon Ajmal'}</div>
            <div className="gt-pass-foot">
              <span>No. {pass.no}</span>
              <span>{new Date(pass.issued).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
            </div>
          </div>
          <button type="button" ref={enterBtn} className="btn primary gt-enter" data-cta="Gate · enter" onClick={enter}>
            Enter
          </button>
        </div>
      )}
    </div>
  )
}
