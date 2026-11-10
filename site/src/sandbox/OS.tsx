import { useEffect, useRef, useState, type ReactNode } from 'react'
import { APPS, closeWin, desk, focusWin, newFolder, notify, openApp, openNode, os, patchWin, rename, setOS, trash, moveInto, moveToDesktop, type AppId, type Win } from './os-store'
import { AppIcon, NodeIcon } from './icons'
import { Finder, ImageView, PdfPreview, TextView } from './apps/Files'
import Camera from './apps/Camera'
import { Depth, Launchpad, Sleep, Split, Terminal } from './apps/Tools'
import { Xray } from './apps/Xray'
import { Forecast } from './apps/Forecast'
import { bus } from '../lib/util'
import { track } from '../lib/analytics'

const DOCK: AppId[] = ['finder', 'forecast', 'xray', 'terminal', 'camera', 'launchpad']

function AppBody({ w }: { w: Win }) {
  switch (w.app) {
    case 'finder':
      return <Finder arg={w.arg} wid={w.wid} />
    case 'preview':
      return <PdfPreview arg={w.arg} />
    case 'text':
      return <TextView arg={w.arg} />
    case 'image':
      return <ImageView arg={w.arg} />
    case 'depth':
      return <Depth />
    case 'sleep':
      return <Sleep />
    case 'split':
      return <Split />
    case 'terminal':
      return <Terminal />
    case 'camera':
      return <Camera />
    case 'launchpad':
      return <Launchpad />
    case 'xray':
      return <Xray />
    case 'forecast':
      return <Forecast />
  }
}

function Window({ w, focused }: { w: Win; focused: boolean }) {
  const drag = (e: React.PointerEvent, mode: 'move' | 'size') => {
    if ((e.target as HTMLElement).closest(".tl")) return
    focusWin(w.wid)
    if (w.max && mode === 'move') return
    const sx = e.clientX,
      sy = e.clientY,
      o = { x: w.x, y: w.y, w: w.w, h: w.h }
    const el = e.currentTarget as HTMLElement
    el.setPointerCapture(e.pointerId)
    const mv = (ev: PointerEvent) => {
      const dx = ev.clientX - sx,
        dy = ev.clientY - sy
      if (mode === 'move') patchWin(w.wid, { x: Math.max(-o.w + 90, Math.min(desk.w - 90, o.x + dx)), y: Math.max(0, Math.min(desk.h - 40, o.y + dy)) })
      else patchWin(w.wid, { w: Math.max(300, o.w + dx), h: Math.max(220, o.h + dy) })
    }
    const up = () => {
      el.removeEventListener('pointermove', mv)
      el.removeEventListener('pointerup', up)
    }
    el.addEventListener('pointermove', mv)
    el.addEventListener('pointerup', up)
  }
  return (
    <div
      className={'win' + (focused ? ' focused' : '') + (w.max ? ' max' : '')}
      style={{ left: w.x, top: w.y, width: w.w, height: w.h, zIndex: w.z }}
      hidden={w.min}
      onPointerDown={() => !focused && focusWin(w.wid)}
      role="dialog"
      aria-label={w.title}
    >
      <div className="win-bar" onPointerDown={e => drag(e, 'move')} onDoubleClick={() => patchWin(w.wid, { max: !w.max })}>
        <span className="lights">
          <button type="button" className="tl tl-close" aria-label="Close" onClick={() => closeWin(w.wid)} />
          <button type="button" className="tl tl-min" aria-label="Minimise" onClick={() => patchWin(w.wid, { min: true })} />
          <button type="button" className="tl tl-max" aria-label="Zoom" onClick={() => patchWin(w.wid, { max: !w.max })} />
        </span>
        <span className="win-title">{w.title}</span>
      </div>
      <div className="win-body">
        <AppBody w={w} />
      </div>
      {!w.max && <div className="win-resize" onPointerDown={e => drag(e, 'size')} aria-hidden="true" />}
    </div>
  )
}

function DesktopIcon({ id, x, y }: { id: string; x: number; y: number }) {
  const n = os.use(s => s.fs[id])
  const sel = os.use(s => s.sel === id)
  const renaming = os.use(s => s.renaming === id)
  const left = x < 0 ? desk.w + x : x
  const down = (e: React.PointerEvent) => {
    if (e.button !== 0 || renaming) return
    e.stopPropagation()
    const wasSel = os.get().sel === id
    setOS({ sel: id })
    const sx = e.clientX,
      sy = e.clientY,
      ox = left,
      oy = y
    let moved = false
    const el = e.currentTarget as HTMLElement
    el.setPointerCapture(e.pointerId)
    const mv = (ev: PointerEvent) => {
      const dx = ev.clientX - sx,
        dy = ev.clientY - sy
      if (!moved && Math.hypot(dx, dy) < 4) return
      moved = true
      el.classList.add('dragging')
      os.set(s => ({ ...s, icons: s.icons.map(i => (i.id === id ? { ...i, x: Math.max(0, Math.min(desk.w - 84, ox + dx)), y: Math.max(0, Math.min(desk.h - 110, oy + dy)) } : i)) }))
    }
    const up = (ev: PointerEvent) => {
      el.removeEventListener('pointermove', mv)
      el.removeEventListener('pointerup', up)
      el.classList.remove('dragging')
      if (moved) {
        el.style.pointerEvents = 'none'
        const under = document.elementsFromPoint(ev.clientX, ev.clientY).find(d => (d as HTMLElement).dataset?.folder && (d as HTMLElement).dataset.folder !== id) as HTMLElement | undefined
        el.style.pointerEvents = ''
        if (under) moveInto(id, under.dataset.folder!)
      } else if (wasSel && n.kind !== 'img') setOS({ renaming: id })
    }
    el.addEventListener('pointermove', mv)
    el.addEventListener('pointerup', up)
  }
  if (!n) return null
  return (
    <div
      className={'d-icon' + (sel ? ' sel' : '')}
      style={{ left, top: y }}
      onPointerDown={down}
      onDoubleClick={() => openNode(id)}
      data-folder={n.kind === 'folder' ? id : undefined}
      onContextMenu={e => {
        e.preventDefault()
        e.stopPropagation()
        setOS({ sel: id })
        bus.emit('os:menu', { x: e.clientX, y: e.clientY, id })
      }}
      onDragOver={e => n.kind === 'folder' && e.preventDefault()}
      onDrop={e => {
        const src = e.dataTransfer.getData('text/hh-node')
        if (src && n.kind === 'folder') moveInto(src, id)
      }}
      tabIndex={0}
      onKeyDown={e => {
        if (e.key === 'Enter' && !renaming) openNode(id)
      }}
      role="button"
      aria-label={n.name}
    >
      <NodeIcon node={n} />
      {renaming ? (
        <input
          className="rename"
          autoFocus
          defaultValue={n.name}
          onFocus={e => e.target.select()}
          onBlur={e => rename(id, e.target.value)}
          onPointerDown={e => e.stopPropagation()}
          onKeyDown={e => {
            if (e.key === 'Enter') rename(id, (e.target as HTMLInputElement).value)
            if (e.key === 'Escape') setOS({ renaming: null })
          }}
        />
      ) : (
        <span className="d-name">{n.name}</span>
      )}
    </div>
  )
}

function Toggle({ on, label, sub, onClick, icon }: { on: boolean; label: string; sub?: string; onClick: () => void; icon: ReactNode }) {
  return (
    <button type="button" className={'cc-tog' + (on ? ' on' : '')} onClick={onClick} aria-pressed={on}>
      <span className="cc-ic">{icon}</span>
      <span className="cc-tx">
        <b>{label}</b>
        {sub && <small>{sub}</small>}
      </span>
    </button>
  )
}

function ControlCenter() {
  const s = os.use(x => x)
  const timer = useRef<number>(0)
  const keep = () => clearTimeout(timer.current)
  const leave = () => {
    timer.current = window.setTimeout(() => setOS({ cc: false }), 280)
  }
  useEffect(() => {
    if (s.cc) track('control_center')
  }, [s.cc])
  return (
    <>
      <div className="hot-corner" onPointerEnter={() => (keep(), setOS({ cc: true }))} onPointerLeave={leave} aria-hidden="true">
        <svg viewBox="0 0 16 16" width="12" height="12">
          <path d="M5 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" transform="rotate(-45 8 8)" />
        </svg>
      </div>
      <div className={'cc-shade' + (s.cc ? ' on' : '')} aria-hidden="true" />
      <div className={'cc' + (s.cc ? ' on' : '')} onPointerEnter={keep} onPointerLeave={leave} role="region" aria-label="Control Center">
        <div className="cc-grid">
          <div className="cc-tile cc-net">
            <Toggle on={s.wifi} label="Wi-Fi" sub={s.wifi ? 'HaroonNet' : 'Off'} onClick={() => setOS({ wifi: !s.wifi })} icon={<svg viewBox="0 0 24 24"><path d="M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /><circle cx="12" cy="19.5" r="1.5" fill="currentColor" /></svg>} />
            <Toggle on={s.bt} label="Bluetooth" sub={s.bt ? 'On' : 'Off'} onClick={() => setOS({ bt: !s.bt })} icon={<svg viewBox="0 0 24 24"><path d="M7 7l10 10-5 4V3l5 4L7 17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>} />
            <Toggle on={s.dnd} label="Focus" sub={s.dnd ? 'Notifications off' : 'Off'} onClick={() => setOS({ dnd: !s.dnd })} icon={<svg viewBox="0 0 24 24"><path d="M15 3a9 9 0 1 0 6 15A8 8 0 0 1 15 3z" fill="currentColor" /></svg>} />
          </div>
          <div className="cc-tile cc-media">
            <span className="eyebrow">{s.playing ? 'Now playing' : 'Not playing'}</span>
            <b>Lo-fi to debug to</b>
            <div className={'eq' + (s.playing ? ' on' : '')} aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </div>
            <button type="button" className="cc-play" onClick={() => setOS({ playing: !s.playing })} aria-label={s.playing ? 'Pause' : 'Play'}>
              {s.playing ? '❚❚' : '▶'}
            </button>
          </div>
          <button type="button" className={'cc-tile cc-sq' + (s.dark ? ' on' : '')} onClick={() => setOS({ dark: !s.dark })}>
            <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" /></svg>
            <small>Dark mode</small>
          </button>
          <button type="button" className={'cc-tile cc-sq' + (s.night ? ' on' : '')} onClick={() => setOS({ night: !s.night })}>
            <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4" fill="currentColor" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
            <small>Night Shift</small>
          </button>
          <div className="cc-tile cc-wide">
            <span className="eyebrow">Display</span>
            <label className="cc-slider">
              <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.5" fill="currentColor" /></svg>
              <input type="range" min="0.25" max="1" step="0.01" value={s.brightness} onChange={e => setOS({ brightness: +e.target.value })} aria-label="Brightness" />
              <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.5" fill="currentColor" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
            </label>
          </div>
          <div className="cc-tile cc-wide">
            <span className="eyebrow">Sound</span>
            <label className="cc-slider">
              <svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" /></svg>
              <input type="range" min="0" max="1" step="0.01" value={s.volume} onChange={e => setOS({ volume: +e.target.value })} aria-label="Volume" />
              <svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" /><path d="M16 8a5 5 0 0 1 0 8M18.5 5.5a9 9 0 0 1 0 13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
            </label>
          </div>
        </div>
      </div>
    </>
  )
}

function Clock() {
  const [t, setT] = useState(new Date())
  useEffect(() => {
    const i = setInterval(() => setT(new Date()), 15000)
    return () => clearInterval(i)
  }, [])
  return <span className="mb-clock">{t.toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) + '  ' + t.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
}

export default function OS({ live }: { live: boolean }) {
  const wins = os.use(s => s.wins)
  const icons = os.use(s => s.icons)
  const focus = os.use(s => s.focus)
  const fs = os.use(s => s.fs)
  const dark = os.use(s => s.dark)
  const brightness = os.use(s => s.brightness)
  const night = os.use(s => s.night)
  const wifi = os.use(s => s.wifi)
  const toasts = os.use(s => s.toasts)
  const screen = useRef<HTMLDivElement>(null)
  const deskRef = useRef<HTMLDivElement>(null)
  const [menu, setMenu] = useState<null | { x: number; y: number; id?: string }>(null)
  const [fileMenu, setFileMenu] = useState(false)
  const booted = useRef(false)

  useEffect(() => {
    const el = deskRef.current!
    const ro = new ResizeObserver(() => {
      desk.w = el.clientWidth
      desk.h = el.clientHeight
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  useEffect(() => {
    if (!live || booted.current) return
    booted.current = true
    // the first window opens once scrolling pauses and the browser is idle, so the lid animation stays smooth
    let t = 0
    const boot = () => {
      removeEventListener('scroll', later)
      openApp('forecast')
      notify('Forecast Lab is fitting a model. Paste your own numbers when you like.', 'HaroonOS')
    }
    const later = () => {
      clearTimeout(t)
      t = window.setTimeout(() => ('requestIdleCallback' in window ? requestIdleCallback(boot, { timeout: 1500 }) : boot()), 450)
    }
    addEventListener('scroll', later, { passive: true })
    later()
  }, [live])
  useEffect(() => bus.on('os:menu', (m: any) => setMenu(m)), [])

  const focused = wins.find(w => w.wid === focus)
  const rect = () => screen.current!.getBoundingClientRect()
  const deskPt = (cx: number, cy: number) => {
    const r = deskRef.current!.getBoundingClientRect()
    return { x: cx - r.left, y: cy - r.top }
  }

  return (
    <div
      className={'os' + (dark ? ' dark' : '')}
      ref={screen}
      onPointerEnter={() => live && bus.emit('fly:cursor', screen.current)}
      onPointerLeave={() => bus.emit('fly:cursor', null)}
      onPointerDown={() => {
        setMenu(null)
        setFileMenu(false)
      }}
    >
      <div className="menubar">
        <span className="bars" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <b>{focused ? APPS[focused.app].title : 'HaroonOS'}</b>
        <button type="button" className="mb-m" onPointerDown={e => e.stopPropagation()} onClick={() => setFileMenu(v => !v)}>
          File
        </button>
        <span className="mb-m">Edit</span>
        <span className="mb-m">View</span>
        <span className="mb-m hide-sm">Window</span>
        <span className="mb-m hide-sm">Help</span>
        <span className="grow" />
        <span className="mb-ic" title={wifi ? 'Wi-Fi on' : 'Wi-Fi off'} style={{ opacity: wifi ? 1 : 0.35 }}>
          <svg viewBox="0 0 24 24" width="15" height="15"><path d="M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /><circle cx="12" cy="19.5" r="1.5" fill="currentColor" /></svg>
        </span>
        <span className="mb-ic hide-sm">
          <svg viewBox="0 0 28 14" width="24" height="12"><rect x=".5" y=".5" width="24" height="13" rx="3.5" fill="none" stroke="currentColor" opacity=".5" /><rect x="2.5" y="2.5" width="17" height="9" rx="2" fill="currentColor" /><rect x="25.5" y="4.5" width="2" height="5" rx="1" fill="currentColor" opacity=".5" /></svg>
        </span>
        <button type="button" className="mb-ic cc-btn" aria-label="Control Center" onPointerDown={e => e.stopPropagation()} onClick={() => setOS({ cc: !os.get().cc })}>
          <svg viewBox="0 0 24 24" width="15" height="15"><rect x="3" y="5" width="18" height="6" rx="3" fill="none" stroke="currentColor" strokeWidth="1.8" /><circle cx="8" cy="8" r="1.8" fill="currentColor" /><rect x="3" y="13" width="18" height="6" rx="3" fill="none" stroke="currentColor" strokeWidth="1.8" /><circle cx="16" cy="16" r="1.8" fill="currentColor" /></svg>
        </button>
        <Clock />
        {fileMenu && (
          <div className="ctx file-menu" onPointerDown={e => e.stopPropagation()}>
            <button type="button" onClick={() => (newFolder(40, 40), setFileMenu(false))}>
              New Folder
            </button>
            <button type="button" onClick={() => (openApp('finder', 'desktop', 'Desktop'), setFileMenu(false))}>
              New Files Window
            </button>
            <button type="button" disabled={!focused} onClick={() => (focused && closeWin(focused.wid), setFileMenu(false))}>
              Close Window
            </button>
          </div>
        )}
      </div>
      <div
        className="desk"
        ref={deskRef}
        onPointerDown={() => setOS({ sel: null, renaming: os.get().renaming ? null : null })}
        onContextMenu={e => {
          e.preventDefault()
          setMenu({ x: e.clientX, y: e.clientY })
        }}
        onDragOver={e => e.preventDefault()}
        onDrop={e => {
          const id = e.dataTransfer.getData('text/hh-node')
          if (!id) return
          const p = deskPt(e.clientX, e.clientY)
          moveToDesktop(id, p.x - 40, p.y - 40)
        }}
      >
        <div className="wallmark" aria-hidden="true">
          <span className="bars">
            <i />
            <i />
            <i />
          </span>
        </div>
        {icons.map(i => (
          <DesktopIcon key={i.id} id={i.id} x={i.x} y={i.y} />
        ))}
        {wins.map(w => (
          <Window key={w.wid} w={w} focused={w.wid === focus} />
        ))}
      </div>
      <div className="dock" role="toolbar" aria-label="Dock">
        {DOCK.map(a => (
          <button
            key={a}
            type="button"
            className={'dock-i' + (wins.some(w => w.app === a) ? ' running' : '')}
            data-app={a}
            aria-label={APPS[a].title}
            onClick={e => {
              const b = e.currentTarget
              b.classList.remove('bounce')
              void b.offsetWidth
              b.classList.add('bounce')
              if (a === 'finder') openApp('finder', 'desktop', 'Desktop')
              else if (a === 'preview') openNode('resume')
              else openApp(a)
            }}
          >
            <AppIcon app={a} />
            <span className="tip">{APPS[a].title}</span>
          </button>
        ))}
      </div>
      <ControlCenter />
      <div className="toasts">
        {toasts.map(t => (
          <div key={t.id} className="toast">
            <b>{t.from}</b>
            <span>{t.text}</span>
          </div>
        ))}
      </div>
      {menu &&
        (() => {
          const r = rect()
          const x = Math.min(menu.x - r.left, r.width - 190),
            y = Math.min(menu.y - r.top, r.height - 140)
          return (
            <div className="ctx" style={{ left: x, top: y }} onPointerDown={e => e.stopPropagation()}>
              {menu.id ? (
                <>
                  <button type="button" onClick={() => (openNode(menu.id!), setMenu(null))}>
                    Open
                  </button>
                  <button type="button" onClick={() => (setOS({ renaming: menu.id! }), setMenu(null))}>
                    Rename
                  </button>
                  <button type="button" onClick={() => (trash(menu.id!), setMenu(null))}>
                    Move to Trash
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const p = deskPt(menu.x, menu.y)
                      newFolder(p.x - 40, p.y - 30)
                      setMenu(null)
                    }}
                  >
                    New Folder
                  </button>
                  <button type="button" onClick={() => (openApp('finder', 'desktop', 'Desktop'), setMenu(null))}>
                    Open Files
                  </button>
                  <button type="button" onClick={() => (setOS({ dark: !os.get().dark }), setMenu(null))}>
                    Toggle dark mode
                  </button>
                </>
              )}
            </div>
          )
        })()}
      <div className="dim" style={{ opacity: (1 - brightness) * 0.85 }} aria-hidden="true" />
      <div className="night" style={{ opacity: night ? 1 : 0 }} aria-hidden="true" />
      {Object.keys(fs).length === 0 && null}
    </div>
  )
}
