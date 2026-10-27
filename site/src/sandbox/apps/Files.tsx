import { useEffect, useRef, useState } from 'react'
import { os, openNode, moveInto, patchWin, rename, setOS } from '../os-store'
import { NodeIcon } from '../icons'
import * as pdfjs from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

const SIDEBAR = ['desktop', 'projects', 'photos']

export function Finder({ arg, wid }: { arg?: string; wid: string }) {
  const fs = os.use(s => s.fs)
  const renaming = os.use(s => s.renaming)
  const [cur, setCur] = useState(arg || 'desktop')
  const [sel, setSel] = useState<string | null>(null)
  const folder = fs[cur]
  const go = (id: string) => {
    setCur(id)
    patchWin(wid, { title: fs[id].name })
  }
  return (
    <div className="finder">
      <aside>
        <span className="eyebrow">Favourites</span>
        {SIDEBAR.map(id => (
          <button key={id} type="button" className={cur === id ? 'on' : ''} onClick={() => go(id)}>
            {fs[id].name}
          </button>
        ))}
        <span className="eyebrow" style={{ marginTop: 10 }}>
          Folders
        </span>
        {Object.values(fs)
          .filter(n => n.kind === 'folder' && !SIDEBAR.includes(n.id))
          .map(n => (
            <button key={n.id} type="button" className={cur === n.id ? 'on' : ''} onClick={() => go(n.id)}>
              {n.name}
            </button>
          ))}
      </aside>
      <div
        className="finder-grid"
        onDragOver={e => e.preventDefault()}
        onDrop={e => {
          const id = e.dataTransfer.getData('text/hh-node')
          if (id && id !== cur) moveInto(id, cur)
        }}
      >
        {(folder?.children || []).map(id => {
          const n = fs[id]
          if (!n) return null
          return (
            <button
              key={id}
              type="button"
              className={'f-item' + (sel === id ? ' sel' : '')}
              draggable
              onDragStart={e => e.dataTransfer.setData('text/hh-node', id)}
              onClick={() => (sel === id && renaming !== id ? setOS({ renaming: id }) : setSel(id))}
              onDoubleClick={() => (n.kind === 'folder' ? go(id) : openNode(id))}
              onDragOver={e => n.kind === 'folder' && e.preventDefault()}
              onDrop={e => {
                e.stopPropagation()
                const src = e.dataTransfer.getData('text/hh-node')
                if (src && n.kind === 'folder') moveInto(src, id)
              }}
            >
              <NodeIcon node={n} />
              {renaming === id ? (
                <input
                  className="rename"
                  autoFocus
                  defaultValue={n.name}
                  onFocus={e => e.target.select()}
                  onBlur={e => rename(id, e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') rename(id, (e.target as HTMLInputElement).value)
                    if (e.key === 'Escape') setOS({ renaming: null })
                  }}
                  onClick={e => e.stopPropagation()}
                />
              ) : (
                <span>{n.name}</span>
              )}
            </button>
          )
        })}
        {!folder?.children?.length && <p className="empty">This folder is empty. Drag something in.</p>}
      </div>
    </div>
  )
}

export function PdfPreview({ arg }: { arg?: string }) {
  const src = os.get().fs[arg || 'resume']?.src || '/docs/Haroon-Ajmal-Resume.pdf'
  const host = useRef<HTMLDivElement>(null)
  const [zoom, setZoom] = useState(1)
  const [pages, setPages] = useState(0)
  const [err, setErr] = useState('')
  useEffect(() => {
    let dead = false
    const el = host.current!
    el.innerHTML = ''
    pdfjs
      .getDocument(src)
      .promise.then(async doc => {
        if (dead) return
        setPages(doc.numPages)
        const width = (el.clientWidth - 40) * zoom
        for (let i = 1; i <= doc.numPages; i++) {
          const page = await doc.getPage(i)
          if (dead) return
          const vp0 = page.getViewport({ scale: 1 })
          const dpr = Math.min(2, devicePixelRatio || 1)
          const vp = page.getViewport({ scale: (width / vp0.width) * dpr })
          const c = document.createElement('canvas')
          c.width = vp.width
          c.height = vp.height
          c.style.width = vp.width / dpr + 'px'
          c.className = 'pdf-page'
          el.appendChild(c)
          await page.render({ canvasContext: c.getContext('2d')!, viewport: vp }).promise
        }
      })
      .catch(() => setErr('Couldn’t open the PDF here.'))
    return () => {
      dead = true
    }
  }, [src, zoom])
  return (
    <div className="preview">
      <div className="toolbar">
        <span className="note-ex">
          {pages ? `${pages} page${pages > 1 ? 's' : ''}` : 'Loading…'} · {Math.round(zoom * 100)}%
        </span>
        <div className="tb-btns">
          <button type="button" className="mbtn" onClick={() => setZoom(z => Math.max(0.6, z - 0.2))} aria-label="Zoom out">
            −
          </button>
          <button type="button" className="mbtn" onClick={() => setZoom(z => Math.min(2, z + 0.2))} aria-label="Zoom in">
            +
          </button>
          <a className="mbtn" href={src} download>
            Download
          </a>
        </div>
      </div>
      <div className="pdf-scroll" ref={host} />
      {err && <p className="empty">{err}</p>}
    </div>
  )
}

export function TextView({ arg }: { arg?: string }) {
  const n = os.use(s => s.fs[arg || 'readme'])
  return (
    <div className="textedit">
      <textarea
        aria-label={n?.name || 'Text'}
        defaultValue={n?.content || ''}
        spellCheck={false}
        onChange={e => os.set(s => ({ ...s, fs: { ...s.fs, [n.id]: { ...n, content: e.target.value } } }))}
      />
    </div>
  )
}

export function ImageView({ arg }: { arg?: string }) {
  const n = os.use(s => s.fs[arg || 'img-head'])
  return (
    <div className="imageview">
      <img src={n?.src} alt={n?.name} draggable={false} />
    </div>
  )
}
