import { useEffect, useRef, useState } from 'react'

const links = [
  { id: 'journey', label: 'Journey', detail: 'The places that shaped me' },
  { id: 'city', label: 'Work', detail: 'A city built from code' },
  { id: 'sandbox', label: 'Sandbox', detail: 'Take the tools for a spin' },
  { id: 'studio', label: 'Studio', detail: 'Notes from the desk' },
  { id: 'endorsements', label: 'Endorsements', detail: 'Read or leave a note' },
]

export function Arrow({ className = '' }: { className?: string }) {
  return <svg className={className} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 18 18 6M6 6h12v12" /></svg>
}

export default function Navigation() {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState('top')
  const root = useRef<HTMLElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const rail = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const sections = [...document.querySelectorAll<HTMLElement>('main > section[id]')]
    let raf = 0
    const update = () => {
      raf = 0
      let current = 'top'
      for (const section of sections) {
        if (section.getBoundingClientRect().top <= innerHeight * .35) current = section.id
      }
      setActive(current === 'skills' ? 'journey' : current)
      const distance = document.documentElement.scrollHeight - innerHeight
      const progress = distance > 0 ? Math.max(0, Math.min(1, scrollY / distance)) : 0
      if (rail.current) rail.current.style.transform = `scaleX(${progress})`
    }
    const schedule = () => { if (!raf) raf = requestAnimationFrame(update) }
    const resize = new ResizeObserver(schedule)
    resize.observe(document.body)
    addEventListener('scroll', schedule, { passive: true })
    addEventListener('resize', schedule)
    update()
    return () => {
      cancelAnimationFrame(raf)
      resize.disconnect()
      removeEventListener('scroll', schedule)
      removeEventListener('resize', schedule)
    }
  }, [])

  useEffect(() => {
    if (!open) return
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setOpen(false); toggle.current?.focus() }
    }
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    const desktop = matchMedia('(min-width: 761px)')
    const onResize = () => { if (desktop.matches) setOpen(false) }
    document.addEventListener('keydown', close)
    document.addEventListener('pointerdown', outside)
    desktop.addEventListener('change', onResize)
    return () => {
      document.removeEventListener('keydown', close)
      document.removeEventListener('pointerdown', outside)
      desktop.removeEventListener('change', onResize)
    }
  }, [open])

  const go = (id: string) => {
    setOpen(false)
    // Keep keyboard focus in the destination when the mobile menu closes.
    document.getElementById(id)?.focus({ preventScroll: true })
  }

  return (
    <header className={'site-header' + (open ? ' menu-open' : '')} ref={root} onBlur={event => {
      if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget as Node)) setOpen(false)
    }}>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <div className="nav-shell">
        <div className="nav-row">
          <a className="home-mark" href="#top" onClick={() => go('top')} aria-label="Haroon Ajmal — back to top">
            <span className="bars" aria-hidden="true"><i /><i /><i /></span>
            <span>haroon<span className="mark-at">@</span>home</span>
          </a>
          <nav className="desktop-nav" aria-label="Main navigation">
            {links.map(link => <a key={link.id} href={'#' + link.id} aria-current={active === link.id ? 'location' : undefined} onClick={() => go(link.id)}>{link.label}</a>)}
          </nav>
          <a className="nav-contact" href="#contact" onClick={() => go('contact')} data-cta="Nav · contact">Say hello <Arrow /></a>
          <button className="menu-toggle" ref={toggle} type="button" aria-expanded={open} aria-controls="mobile-navigation" onClick={() => setOpen(value => !value)}>
            <span>{open ? 'Close' : 'Menu'}</span><span className="menu-icon" aria-hidden="true"><i /><i /></span>
          </button>
        </div>
        <nav id="mobile-navigation" className="mobile-nav" aria-label="Mobile navigation" hidden={!open}>
          {links.map((link, i) => <a key={link.id} href={'#' + link.id} onClick={() => go(link.id)} aria-current={active === link.id ? 'location' : undefined}>
            <span className="mobile-number">0{i + 1}</span><span><b>{link.label}</b><small>{link.detail}</small></span><Arrow />
          </a>)}
          <a href="#contact" className="mobile-hello" onClick={() => go('contact')}>Have an idea? Let's talk. <Arrow /></a>
        </nav>
        <div className="nav-progress" aria-hidden="true"><span ref={rail} /></div>
      </div>
    </header>
  )
}
