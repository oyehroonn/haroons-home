import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { reduceMotion } from '../lib/util'
import './endorsements.css'

type Note = { id: string; name: string; position: string; message: string; pending: boolean }

function Pencil() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M15 5l4 4M4 20l4.7-1L21 6.7a2 2 0 0 0 0-2.8L20.1 3a2 2 0 0 0-2.8 0L5 15.3 4 20Z" />
    </svg>
  )
}

function WriteNote({ onSent }: { onSent: (note: Note) => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [length, setLength] = useState(0)

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    const fields = Object.fromEntries(new FormData(form))
    setBusy(true)
    setError('')
    try {
      const response = await fetch('/api/endorsements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fields),
      })
      const result = await response.json()
      if (!response.ok) {
        setError(result.error || 'Your note could not be sent. Please try again.')
        return
      }
      form.reset()
      setLength(0)
      onSent(result)
    } catch {
      setError('Could not reach the studio. Your draft is still here. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="en-form" onSubmit={submit}>
      <h3 id="en-title">Leave an endorsement</h3>
      <p>Haroon will review your note. Once approved, your name, position and message will be public.</p>
      <label>Your name<input name="name" autoComplete="name" maxLength={80} pattern=".*\S.*" required dir="auto" /></label>
      <label>Position<input name="position" autoComplete="organization-title" placeholder="Role and company" maxLength={120} pattern=".*\S.*" required dir="auto" /></label>
      <label>Your note
        <textarea name="message" rows={5} maxLength={1200} required placeholder="What stood out about working with Haroon?" dir="auto" onChange={e => setLength(e.target.value.length)} />
      </label>
      <small>{length} / 1200</small>
      {error && <p className="en-error" role="alert">{error}</p>}
      <button className="btn primary" disabled={busy}>{busy ? 'Sending…' : 'Send for approval'}</button>
    </form>
  )
}

function Signature({ note }: { note: Note }) {
  return (
    <span className="en-signature">
      <span dir="auto">{note.name}</span>
      <small dir="auto">{note.position}</small>
    </span>
  )
}

export default function Endorsements() {
  const section = useRef<HTMLElement>(null)
  const rail = useRef<HTMLDivElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const [notes, setNotes] = useState<Note[]>([])
  const [selected, setSelected] = useState<Note | null>(null)
  const [failed, setFailed] = useState(false)
  const [arrows, setArrows] = useState({ back: false, next: false })
  const [sent, setSent] = useState('')
  const drag = useRef({ start: 0, left: 0, moved: false })
  const request = useRef<AbortController | null>(null)
  const hasNotes = notes.length > 0

  // A browser can stay snapped to the invitation when notes are inserted ahead of it.
  useLayoutEffect(() => {
    const el = rail.current!
    el.scrollLeft = 0
    if (sent) el.querySelector<HTMLButtonElement>('.en-new')?.focus({ preventScroll: true })
  }, [sent, hasNotes])

  useEffect(() => {
    const root = section.current!
    if (location.hash === '#endorsements') root.scrollIntoView({ behavior: 'instant' })
    let visible = false
    const load = async () => {
      if (!visible || document.hidden || dialog.current?.open) return
      request.current?.abort()
      const controller = new AbortController()
      request.current = controller
      try {
        const response = await fetch('/api/endorsements', { signal: controller.signal })
        if (!response.ok) throw new Error()
        const data = await response.json()
        if (!Array.isArray(data)) throw new Error()
        if (!controller.signal.aborted) {
          setNotes(data)
          setFailed(false)
        }
      } catch {
        if (!controller.signal.aborted) setFailed(true)
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) load()
    }, { rootMargin: '300px' })
    observer.observe(root)
    const timer = setInterval(load, 30000)
    window.addEventListener('focus', load)
    return () => {
      observer.disconnect()
      clearInterval(timer)
      window.removeEventListener('focus', load)
      request.current?.abort()
    }
  }, [])

  useEffect(() => {
    const el = rail.current!
    const update = () => {
      const back = el.scrollLeft > 2
      const next = el.scrollLeft + el.clientWidth < el.scrollWidth - 2
      setArrows(prev => prev.back === back && prev.next === next ? prev : { back, next })
    }
    const resize = new ResizeObserver(update)
    resize.observe(el)
    el.addEventListener('scroll', update)
    update()
    return () => {
      el.removeEventListener('scroll', update)
      resize.disconnect()
    }
  }, [notes.length])

  const step = (direction: number) => {
    const el = rail.current!
    const [first, second] = el.querySelectorAll<HTMLElement>('.en-sheet')
    if (second) el.scrollBy({ left: direction * (second.offsetLeft - first.offsetLeft), behavior: reduceMotion ? 'instant' : 'smooth' })
  }

  const open = (note: Note | null) => {
    setSelected(note)
    dialog.current!.showModal()
  }

  const onSent = (note: Note) => {
    request.current?.abort()
    setNotes(prev => [note, ...prev])
    setSent(note.id)
    setFailed(false)
    dialog.current!.close()
  }

  const pending = notes.some(note => note.pending)
  return (
    <section ref={section} id="endorsements" tabIndex={-1} aria-labelledby="en-heading" data-track="Endorsements">
      <div className="en-head">
        <div className="sec-head">
          <span className="eyebrow">06 / Endorsements</span>
          <h2 className="title" id="en-heading">In their words.</h2>
        </div>
        <div className="en-actions">
          {(arrows.next || arrows.back) && <>
            <button className="btn" aria-label="Previous note" disabled={!arrows.back} onClick={() => step(-1)}>←</button>
            <button className="btn" aria-label="Next note" disabled={!arrows.next} onClick={() => step(1)}>→</button>
          </>}
          {notes.length > 0 && <button className="btn primary" onClick={() => open(null)}><Pencil /> Leave a note</button>}
        </div>
      </div>
      <div role="status">
        {pending && <p className="en-status">Your note is visible in this browser. It will be public once Haroon approves it.</p>}
        {failed && <p className="en-error">Couldn’t refresh the notes. We’ll try again shortly.</p>}
      </div>
      <div className={'en-line bleed' + (!notes.length ? ' en-empty' : '')}>
        <div className="en-rail" ref={rail}
          onPointerDown={e => {
            drag.current = { start: e.clientX, left: e.currentTarget.scrollLeft, moved: false }
          }}
          onPointerMove={e => {
            if (e.pointerType !== 'mouse' || e.buttons !== 1 || !(arrows.back || arrows.next)) return
            const dx = e.clientX - drag.current.start
            if (!drag.current.moved && Math.abs(dx) < 5) return
            drag.current.moved = true
            e.currentTarget.setPointerCapture(e.pointerId)
            e.currentTarget.classList.add('dragging')
            e.currentTarget.scrollLeft = drag.current.left - dx
          }}
          onLostPointerCapture={e => e.currentTarget.classList.remove('dragging')}
          onClickCapture={e => { if (drag.current.moved && e.detail) e.stopPropagation() }}
        >
          {notes.map(note => (
            <button key={note.id} className={'en-sheet' + (sent === note.id ? ' en-new' : '')} onClick={() => open(note)} data-track="Read endorsement">
              <span className="gal-peg" aria-hidden="true" />
              <span className="en-top">
                <span aria-hidden="true">“</span>
                {note.pending && <span className="en-pending">Pending approval</span>}
                <span className="en-expand" aria-hidden="true">↗</span>
              </span>
              <span className="en-copy" dir="auto">{note.message}</span>
              <Signature note={note} />
            </button>
          ))}
          <button key={notes.length ? 'more' : 'first'} className="en-sheet en-invite" onClick={() => open(null)}>
            <span className="gal-peg" aria-hidden="true" />
            <span className="en-question">Worked together?</span>
            <span>Tell me about a moment you remember from our time together.</span>
            <span className="en-write"><Pencil /> Leave a note</span>
          </button>
        </div>
      </div>
      <dialog ref={dialog} className="en-dialog" aria-labelledby="en-title" onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close() }}>
        <div>
          <button className="en-close" aria-label="Close" onClick={() => dialog.current!.close()}>×</button>
          {selected ? (
            <article className="en-read">
              <h3 id="en-title" className="eyebrow">{selected.pending ? 'Pending approval' : 'Endorsement'}</h3>
              <p dir="auto">{selected.message}</p>
              <Signature note={selected} />
            </article>
          ) : <WriteNote onSent={onSent} />}
        </div>
      </dialog>
    </section>
  )
}
