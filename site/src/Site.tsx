import { useEffect } from 'react'
import Hero from './hero/Hero'
import Wallet from './wallet/Wallet'
import Skills from './skills/Skills'
import Sandbox from './sandbox/Sandbox'
import RepoCity from './city/RepoCity'
import Studio from './studio/Studio'
import TapOut from './visit/TapOut'
import Endorsements from './studio/Endorsements'
import Navigation from './shell/Navigation'
import Footer from './shell/Footer'
import './shell/shell.css'
import { watchSections } from './lib/analytics'
import { watchReveals, attachMagnets, parallaxHaze } from './lib/reveal'

export default function Site() {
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
      <Navigation />
      <main className="wrap" id="main-content" tabIndex={-1}>
        <Hero />
        <Wallet />
        <Skills />
        <RepoCity />
        <Sandbox />
        <Studio />
        <Endorsements />
        <TapOut />
      </main>
      <Footer />
    </>
  )
}
