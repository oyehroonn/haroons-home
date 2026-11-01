import { useEffect } from 'react'
import Hero from './hero/Hero'
import Wallet from './wallet/Wallet'
import Skills from './skills/Skills'
import Sandbox from './sandbox/Sandbox'
import RepoCity from './city/RepoCity'
import Studio from './studio/Studio'
import TapOut from './visit/TapOut'
import FlyLayer from './fly/FlyLayer'
import { optOutStore, watchSections } from './lib/analytics'
import { AGENT_NOTE } from '../seo/agent'

function Nav() {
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
        <a className="l" href="#studio">Studio</a>
        <a className="l" href="#contact" data-cta="Nav · contact">Contact</a>
      </div>
    </nav>
  )
}

export default function Site() {
  const opted = optOutStore.use(s => s)
  useEffect(() => {
    watchSections()
    const t = setTimeout(watchSections, 1500)
    return () => clearTimeout(t)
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
        <TapOut />
        <footer className="foot">
          <span>Haroon Ajmal · Built in Lahore, trained in Madison, deployed in Copenhagen. <a href="/static/">Static version</a></span>
          <span>
            This site logs how it’s used: pages, clicks, scrolling and cursor position. Anonymous unless you put your name on a pass.{' '}
            <button type="button" onClick={() => optOutStore.set(v => !v)}>
              {opted ? 'Logging is off. Turn it on' : 'Turn it off'}
            </button>
          </span>
          <span className="agent-note">
            {AGENT_NOTE} <a href="/resume.json">resume.json</a> · <a href="/profile.md">profile.md</a>
          </span>
        </footer>
      </main>
      <FlyLayer />
    </>
  )
}
