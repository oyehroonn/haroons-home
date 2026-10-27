import { useEffect, useRef, useState } from 'react'
import { issuePass, passStore, track } from '../lib/analytics'
import { bus } from '../lib/util'
import './visit.css'

/** Optional visitor pass: name in, a GUEST badge drops onto the lanyard next to Haroon's. */
export default function VisitorPass() {
  const pass = passStore.use(s => s)
  const [open, setOpen] = useState(false)
  const [prompt, setPrompt] = useState(false)
  const name = useRef<HTMLInputElement>(null)
  const org = useRef<HTMLInputElement>(null)

  useEffect(() => bus.on('pass:open', () => setOpen(true)), [])
  useEffect(() => {
    if (pass) return
    let dismissed = false
    try {
      dismissed = sessionStorage.getItem('hh_prompt') === '1'
    } catch {
      /* ignore */
    }
    if (dismissed) return
    const t = setTimeout(() => setPrompt(true), 2600)
    return () => clearTimeout(t)
  }, [pass])
  useEffect(() => {
    if (open) setTimeout(() => name.current?.focus(), 60)
  }, [open])

  const dismiss = () => {
    setPrompt(false)
    try {
      sessionStorage.setItem('hh_prompt', '1')
    } catch {
      /* ignore */
    }
    track('pass_prompt_dismissed')
  }
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const n = name.current!.value.trim()
    if (!n) {
      name.current!.focus()
      return
    }
    issuePass(n, org.current!.value)
    setOpen(false)
    setPrompt(false)
    document.getElementById('top')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <>
      {prompt && !pass && !open && (
        <div className="pass-prompt" role="dialog" aria-label="Visitor pass">
          <div>
            <b>Visiting? Take a visitor pass.</b>
            <span>Type your name and your badge hangs next to mine.</span>
          </div>
          <button type="button" className="btn primary" data-cta="Prompt · get pass" onClick={() => (setOpen(true), setPrompt(false))}>
            Get my pass
          </button>
          <button type="button" className="btn ghost" onClick={dismiss}>
            Not now
          </button>
        </div>
      )}
      {open && (
        <div className="modal-scrim" onPointerDown={e => e.target === e.currentTarget && setOpen(false)}>
          <form className="modal card" onSubmit={submit} aria-labelledby="pass-h">
            <span className="eyebrow">Reception</span>
            <h3 id="pass-h">{pass ? 'Update your visitor pass' : 'Your visitor pass'}</h3>
            <label>
              Your name
              <input ref={name} id="pass-name" defaultValue={pass?.name || ''} maxLength={40} autoComplete="name" placeholder="Jane Doe" />
            </label>
            <label>
              Company or role <small>optional</small>
              <input ref={org} id="pass-org" defaultValue={pass?.org || ''} maxLength={60} autoComplete="organization" placeholder="Recruiter at …" />
            </label>
            <p className="note-ex">Your name is saved with your visit log so I can see who stopped by. You can turn logging off in the footer.</p>
            <div className="modal-actions">
              <button type="button" className="btn ghost" onClick={() => setOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="btn primary" data-cta="Pass · issue">
                {pass ? 'Reissue pass' : 'Issue my pass'}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  )
}
