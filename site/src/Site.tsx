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
import { watchReveals, attachMagnets, parallaxHaze } from './lib/reveal'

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
    const stopReveals = watchReveals()
    const stopMagnets = attachMagnets()
    const stopHaze = parallaxHaze()
    return () => {
      clearTimeout(t)
      stopReveals()
      stopMagnets()
      stopHaze()
    }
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
          <span>
            Haroon Ajmal · Lahore → Madison → Copenhagen. <a href="/static/">Text version</a>
          </span>
          <span>
            Visits are logged, anonymously.{' '}
            <button type="button" onClick={() => optOutStore.set(v => !v)}>
              {opted ? 'Logging is off. Turn it on' : 'Turn it off'}
            </button>
          </span>
        </footer>
      </main>
      <FlyLayer />
    </>
  )
}
