import { createStore } from '../lib/util'

export type ItemType = 'parch' | 'flow' | 'chart' | 'photo' | 'gradcam' | 'graph' | 'note' | 'index'

export type Item = {
  id: string
  type: ItemType
  x: number
  y: number
  w: number
  rot: number
  pin: 'pin' | 'tape'
  title?: string
  lines?: string[]
  scrawl?: string
  src?: string
  caption?: string
  color?: string
  fresh?: boolean
  when?: string
}

/** A note waiting on the desk: the fly reads it, carries it up and pins it. */
export type QueueNote = Omit<Item, 'x' | 'y' | 'rot' | 'pin'>

export type Photo = { id: string; src: string; caption: string }

/* What the board shows when the server has nothing saved yet. Everything here is work I can stand behind. */
const BOARD: Item[] = [
  { id: 'ews', type: 'parch', x: 3, y: 4, w: 19, rot: -2.5, pin: 'pin', title: 'Tender timeline predictor', lines: ['stage-by-stage forecasts, org-wide', '7 boosted models · 50K+ tenders', '70% of late tenders caught 2 stages early', '20-day average lead time'], scrawl: '180+ offices' },
  { id: 'flow', type: 'flow', x: 24, y: 3, w: 25, rot: 1.2, pin: 'tape' },
  { id: 'acc', type: 'chart', x: 26, y: 41, w: 16, rot: -1.8, pin: 'pin', title: 'Held-out accuracy', caption: 'log target + Duan smearing: +20%' },
  { id: 'cph', type: 'photo', x: 50.5, y: 5, w: 12, rot: 3.5, pin: 'tape', src: '/img/copenhagen.jpg', caption: 'UN City, week one' },
  { id: 'drift', type: 'parch', x: 4, y: 46, w: 18, rot: 2, pin: 'pin', title: 'Drift & critical-health alerts', lines: ['rolling re-forecast per stage', 'a slipping tender is flagged before the date moves', 'routed to the country office'] },
  { id: 'gradcam', type: 'gradcam', x: 43.5, y: 43, w: 11.5, rot: -3, pin: 'pin', caption: 'Grad-CAM · slice 112' },
  { id: 'kg', type: 'graph', x: 56, y: 46, w: 16, rot: 1.5, pin: 'tape', caption: 'External supply-chain risk tracker' },
  { id: 'duan', type: 'note', x: 21.5, y: 74, w: 10, rot: -4, pin: 'pin', title: 'Duan smearing ✓', lines: ['kills retransform bias'], color: '#FFE88A' },
  { id: 'award', type: 'parch', x: 33, y: 70, w: 17, rot: -1, pin: 'pin', title: 'Bid-award predictor', lines: ['competitive or single-bid, from peer benchmarks', 'capacity-building starts 40% earlier', 'doubles as market research'] },
  { id: 'med', type: 'index', x: 64, y: 20, w: 13, rot: -2, pin: 'pin', title: 'EPM health pilot', lines: ['CY2025 medicines report', 'supplier response × region', 'fed the supplier policy'] },
  { id: 'price', type: 'index', x: 52, y: 78, w: 12, rot: 3, pin: 'tape', title: 'Health price estimator', lines: ['reference price per medicine', 'flags quotes off the band'] },
  { id: 'brain', type: 'parch', x: 5, y: 77, w: 15, rot: 1.5, pin: 'pin', title: 'Brain tumor: CNN vs LLM', lines: ['7K+ MRI · leakage 69.6% → 0%', 'DenseNet121 · 95.86%', 'LLaMA Vision trails by 30%+'] },
  { id: 'ask', type: 'note', x: 66, y: 72, w: 9.5, rot: 5, pin: 'pin', title: 'ask PG:', lines: ['supplier tiers v2?'], color: '#FFB7C9' },
]

const DESK: QueueNote[] = [
  { id: 'q-roll', type: 'parch', w: 15, title: 'Re-forecast v2', lines: ['rolling features per stage', 'drift alerts → country office'] },
  { id: 'q-risk', type: 'parch', w: 15, title: 'Risk tracker: FX signal', lines: ['currency shocks → lead time', 'one BigQuery table per signal'] },
  { id: 'q-price', type: 'index', w: 13, title: 'Price bands v2', lines: ['per medicine, per region', 'quote vs. reference'] },
  { id: 'q-badge', type: 'note', w: 10, title: 'badge v3', lines: ['rapier rope joints ✓'], color: '#B9F0D2' },
  { id: 'q-vpo', type: 'parch', w: 14, title: 'VPO brand brief', lines: ['palette v0.3', 'next badge, in progress'] },
  { id: 'q-levy', type: 'index', w: 13, title: 'Sponsor-tier scoring', lines: ['350–400 orgs ranked', 'fit → tier → outreach'] },
  { id: 'q-cens', type: 'note', w: 10, title: 'right-censoring!', lines: ['open tenders ≠ fast'], color: '#FFE88A' },
]

export const PHOTOS: Photo[] = [
  { id: 'cph', src: '/img/copenhagen.jpg', caption: 'UN City, week one' },
  { id: 'off', src: '/img/offduty.jpg', caption: 'Off duty' },
]

export type DeskNote = { id: string; slot: number; rot: number; note: QueueNote }

export const studio = createStore({
  board: BOARD,
  queue: DESK,
  photos: PHOTOS,
  table: [] as DeskNote[],
  dealt: 0,
})

const SLOTS = [8, 30, 52, 70]
export const tableX = (slot: number) => SLOTS[slot]

const widthFor = (kind: string) => (kind === 'note' ? 10 : kind === 'index' ? 13 : 15)

/** Puts the next queued note on a free spot of the desk. */
export function spawn() {
  studio.set(s => {
    // Deal each note once; an exhausted queue leaves the remaining desk slots empty.
    if (s.dealt >= s.queue.length) return s
    const used = new Set(s.table.map(t => t.slot))
    const slot = [0, 1, 2, 3].find(i => !used.has(i))
    if (slot === undefined) return s
    const note = s.queue[s.dealt]
    const dealt = { id: 't' + s.dealt + '-' + note.id, slot, rot: (Math.random() - 0.5) * 14, note }
    return { ...s, dealt: s.dealt + 1, table: [...s.table, dealt] }
  })
}
for (let i = 0; i < 3; i++) spawn()

/** The fly lifted a note off the desk. */
export function takeFromTable(id: string) {
  const found = studio.get().table.find(t => t.id === id)
  if (!found) return null
  studio.set(s => ({ ...s, table: s.table.filter(t => t.id !== id) }))
  setTimeout(spawn, 2600)
  return found.note
}

/** Find a loose spot in the "latest" corner of the board, never too tidy. */
export function freeSpot(w: number) {
  const items = studio.get().board
  let best = { x: 78, y: 10, d: -1 }
  for (let i = 0; i < 26; i++) {
    const x = 74 + Math.random() * (96 - 74 - w * 0.5)
    const y = 4 + Math.random() * 74
    const d = Math.min(...items.map(o => Math.hypot(o.x + o.w / 2 - (x + w / 2), (o.y - y) * 0.7)))
    if (d > best.d) best = { x, y, d }
  }
  return best
}

export function pinToBoard(note: QueueNote, at: { x: number; y: number }) {
  studio.set(s => {
    const fresh = s.board.filter(i => i.fresh)
    let board = s.board.map(i => (i.fresh && i.when === 'just now' ? { ...i, when: 'this week' } : i))
    if (fresh.length >= 5) board = board.filter(i => i.id !== fresh[0].id)
    const item: Item = { ...note, id: note.id + '-' + Date.now(), x: at.x, y: at.y, rot: (Math.random() - 0.5) * 16, pin: Math.random() < 0.6 ? 'pin' : 'tape', fresh: true, when: 'just now' }
    return { ...s, board: [...board, item] }
  })
}

type ServerNote = { id: string; kind: 'parch' | 'note' | 'index'; title: string; lines: string[]; color: string | null; scrawl: string | null }
type ServerView = { board: ServerNote[]; desk: ServerNote[]; photos: Photo[] }

/* Spots for notes that come from the server: the drawings stay where they are, text notes fill the rest. */
const DRAWINGS = BOARD.filter(i => i.type === 'flow' || i.type === 'chart' || i.type === 'gradcam' || i.type === 'graph' || i.type === 'photo')
const TEXT_SPOTS = BOARD.filter(i => !DRAWINGS.includes(i)).map(i => ({ x: i.x, y: i.y, rot: i.rot, pin: i.pin }))

function placeServerNotes(notes: ServerNote[]): Item[] {
  return notes.slice(0, TEXT_SPOTS.length).map((note, i) => {
    const spot = TEXT_SPOTS[i]
    return { id: note.id, type: note.kind, x: spot.x, y: spot.y, w: widthFor(note.kind), rot: spot.rot, pin: spot.pin, title: note.title, lines: note.lines, scrawl: note.scrawl || undefined, color: note.color || undefined }
  })
}

/** Pulls what I saved from the terminal. If the server is away, the defaults above stay. */
export async function loadStudio() {
  try {
    const response = await fetch('/api/studio')
    if (!response.ok) return
    const view = (await response.json()) as ServerView
    studio.set(s => {
      const next = { ...s }
      if (view.board.length) next.board = [...DRAWINGS, ...placeServerNotes(view.board)]
      next.queue = view.desk.map(n => ({ id: n.id, type: n.kind, w: widthFor(n.kind), title: n.title, lines: n.lines, color: n.color || undefined, scrawl: n.scrawl || undefined }))
      next.table = []
      next.dealt = 0
      if (view.photos.length) next.photos = [...view.photos, ...PHOTOS]
      return next
    })
    for (let i = 0; i < 3; i++) spawn()
  } catch {
    // offline or dev server without the backend: defaults it is
  }
}
