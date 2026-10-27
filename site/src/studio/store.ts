import { createStore } from '../lib/util'

export type Item = {
  id: string
  type: 'parch' | 'flow' | 'chart' | 'photo' | 'gradcam' | 'graph' | 'note' | 'index'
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

const BOARD: Item[] = [
  { id: 'ews', type: 'parch', x: 3, y: 5, w: 19, rot: -2.5, pin: 'pin', title: 'Tender early-warning', lines: ['7 gradient-boosted regressors', '50K+ tender rows · 180+ offices', 'flags 70% at-risk, 2 stages early', 'avg lead time: 20 days'], scrawl: 'p85 or p95?' },
  { id: 'flow', type: 'flow', x: 24, y: 4, w: 25, rot: 1.2, pin: 'tape' },
  { id: 'acc', type: 'chart', x: 26, y: 42, w: 16, rot: -1.8, pin: 'pin', title: 'Held-out accuracy', caption: 'log target + Duan smearing: +20%' },
  { id: 'cph', type: 'photo', x: 50.5, y: 6, w: 12, rot: 3.5, pin: 'tape', src: '/img/copenhagen.jpg', caption: 'UN City, week one' },
  { id: 'brain', type: 'parch', x: 4, y: 50, w: 18, rot: 2, pin: 'pin', title: 'Brain tumor: CNN vs LLM', lines: ['7K+ MRI images', 'leakage 69.6% → 0%', 'DenseNet121 · 95.86% test acc', 'LLaMA Vision trails by 30%+'] },
  { id: 'gradcam', type: 'gradcam', x: 43.5, y: 44, w: 11.5, rot: -3, pin: 'pin', caption: 'Grad-CAM · slice 112' },
  { id: 'kg', type: 'graph', x: 56, y: 47, w: 16, rot: 1.5, pin: 'tape', caption: 'Country risk graph' },
  { id: 'duan', type: 'note', x: 21.5, y: 74, w: 10, rot: -4, pin: 'pin', title: 'Duan smearing ✓', lines: ['kills retransform bias'], color: '#FFE88A' },
  { id: 'tr', type: 'parch', x: 33, y: 70, w: 17, rot: -1, pin: 'pin', title: 'TechRealm', lines: ['LogicPacks · RealmAI', 'RevOps lead engine: 80% conv.', '8+ products, 10 people'] },
  { id: 'med', type: 'index', x: 64, y: 22, w: 13, rot: -2, pin: 'pin', title: 'CY2025 Medicines', lines: ['supplier response × region', 'maturity tiers', '→ Looker Studio'] },
  { id: 'ask', type: 'note', x: 52, y: 79, w: 9.5, rot: 5, pin: 'pin', title: 'ask PG:', lines: ['supplier tiers v2?'], color: '#FFB7C9' },
]

export const QUEUE: Omit<Item, 'x' | 'y' | 'rot' | 'pin'>[] = [
  { id: 'q-split', type: 'parch', w: 15, title: 'Rebuilt the MRI split', lines: ['0% train–test leakage', 'duplicate check passed'] },
  { id: 'q-roll', type: 'parch', w: 15, title: 'Re-forecast v2', lines: ['rolling features per stage', 'drift alerts → country office'] },
  { id: 'q-award', type: 'parch', w: 15, title: 'Competitive-award classifier', lines: ['peer-benchmark features', 'capacity work starts 40% earlier'] },
  { id: 'q-badge', type: 'note', w: 10, title: 'badge v3', lines: ['rapier rope joints ✓'], color: '#B9F0D2' },
  { id: 'q-vpo', type: 'parch', w: 14, title: 'VPO brand brief', lines: ['palette v0.3', 'next badge, in progress'] },
  { id: 'q-levy', type: 'index', w: 13, title: 'Sponsor-tier scoring', lines: ['350–400 orgs ranked', 'fit → tier → outreach'] },
  { id: 'q-cens', type: 'note', w: 10, title: 'right-censoring!', lines: ['open tenders ≠ fast'], color: '#FFE88A' },
]

export type Table = { id: string; slot: number; rot: number; q: number }

export const studio = createStore({
  board: BOARD,
  table: [] as Table[],
  qi: 0,
})

const SLOTS = [8, 30, 52, 70]

export function spawn() {
  studio.set(s => {
    const used = new Set(s.table.map(t => t.slot))
    const slot = [0, 1, 2, 3].find(i => !used.has(i))
    if (slot === undefined) return s
    const q = s.qi % QUEUE.length
    return { ...s, qi: s.qi + 1, table: [...s.table, { id: 't' + s.qi + '-' + QUEUE[q].id, slot, rot: (Math.random() - 0.5) * 14, q }] }
  })
}
export const tableX = (slot: number) => SLOTS[slot]
for (let i = 0; i < 3; i++) spawn()

/** The fly lifted a parchment off the desk. */
export function takeFromTable(id: string) {
  const t = studio.get().table.find(x => x.id === id)
  if (!t) return null
  studio.set(s => ({ ...s, table: s.table.filter(x => x.id !== id) }))
  setTimeout(spawn, 2600)
  return QUEUE[t.q]
}

/** Find a loose spot in the "latest" corner of the board, never too tidy. */
export function freeSpot(w: number) {
  const b = studio.get().board
  let best = { x: 78, y: 10, d: -1 }
  for (let i = 0; i < 26; i++) {
    const x = 74 + Math.random() * (96 - 74 - w * 0.5),
      y = 4 + Math.random() * 74
    const d = Math.min(...b.map(o => Math.hypot(o.x + o.w / 2 - (x + w / 2), (o.y - y) * 0.7)))
    if (d > best.d) best = { x, y, d }
  }
  return best
}

export function pinToBoard(q: (typeof QUEUE)[number], at: { x: number; y: number }) {
  studio.set(s => {
    const fresh = s.board.filter(i => i.fresh)
    let board = s.board.map(i => (i.fresh && i.when === 'just now' ? { ...i, when: 'this week' } : i))
    if (fresh.length >= 5) board = board.filter(i => i.id !== fresh[0].id)
    const item: Item = { ...q, id: q.id + '-' + Date.now(), x: at.x, y: at.y, rot: (Math.random() - 0.5) * 16, pin: Math.random() < 0.6 ? 'pin' : 'tape', fresh: true, when: 'just now' }
    return { ...s, board: [...board, item] }
  })
}
