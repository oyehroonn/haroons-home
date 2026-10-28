import { useEffect } from 'react'
import Hero from './hero/Hero'
import Wallet from './wallet/Wallet'
import Skills from './skills/Skills'
import Sandbox from './sandbox/Sandbox'
import RepoCity from './city/RepoCity'
import Studio from './studio/Studio'
import Report from './visit/Report'
import TapOut from './visit/TapOut'
import VisitorPass from './visit/VisitorPass'
import FlyLayer from './fly/FlyLayer'
import { lensStore, LENSES } from './lib/lens'
import { optOutStore, passStore } from './lib/analytics'
import { bus } from './lib/util'
import { AGENT_NOTE } from '../seo/agent'

function Nav() {
  const lens = lensStore.use(s => s)
  const pass = passStore.use(s => s)
  return (
    <nav className="nav" aria-label="Sections">
      <div className="nav-in">
        <a className="mark" href="#top">
          <span className="bars" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          HAROON AJMAL
        </a>
        <a className="l" href="#journey">Journey</a>
        <a className="l" href="#skills">Skills</a>
        <a className="l" href="#city">City</a>
        <a className="l" href="#sandbox">Sandbox</a>
        <a className="l" href="#studio">Studio</a>
        <a className="l" href="#contact" data-cta="Nav · contact">Contact</a>
        <div className="lens" role="group" aria-label="Read me as">
          {LENSES.map((l, i) => (
            <button key={l} type="button" aria-pressed={lens === i} onClick={() => lensStore.set(() => i as 0 | 1 | 2)}>
              {l}
            </button>
          ))}
        </div>
        <button type="button" className="pass-btn" data-cta="Nav · pass" onClick={() => bus.emit('pass:open')}>
          {pass ? `Pass · ${pass.name.split(' ')[0]}` : 'Visitor pass'}
        </button>
      </div>
    </nav>
  )
}

export default function App() {
  const opted = optOutStore.use(s => s)
  useEffect(() => {
    document.documentElement.dataset.ready = '1'
  }, [])
  return (
    <>
      <div className="haze" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <Nav />
      <main className="wrap">
        <Hero />
        <Wallet />
        <Skills />
        <RepoCity />
        <Sandbox />
        <Studio />
        <Report />
        <TapOut />
        <footer className="foot">
          <span>Haroon Ajmal · Built in Lahore, trained in Madison, deployed in Copenhagen.</span>
          <span>
            This site keeps a log of how it’s used (anonymous unless you take a visitor pass).{' '}
            <button type="button" onClick={() => optOutStore.set(v => !v)}>
              {opted ? 'Logging is off. Turn it on' : 'Turn it off'}
            </button>
          </span>
          <span className="agent-note">
            {AGENT_NOTE} <a href="/resume.json">resume.json</a> · <a href="/profile.md">profile.md</a>
          </span>
        </footer>
      </main>
      <VisitorPass />
      <FlyLayer />
    </>
  )
}
