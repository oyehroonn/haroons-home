import { createStore } from '../lib/util'
import { local, track } from '../lib/analytics'

export type AppId = 'finder' | 'preview' | 'text' | 'image' | 'depth' | 'sleep' | 'split' | 'terminal' | 'camera' | 'launchpad' | 'xray' | 'forecast'
export type Node = { id: string; name: string; kind: 'folder' | 'pdf' | 'txt' | 'img'; children?: string[]; content?: string; src?: string }
export type Win = { wid: string; app: AppId; title: string; x: number; y: number; w: number; h: number; z: number; min: boolean; max: boolean; arg?: string }
export type Icon = { id: string; x: number; y: number }

export const APPS: Record<AppId, { title: string; w: number; h: number }> = {
  finder: { title: 'Files', w: 620, h: 400 },
  preview: { title: 'Preview', w: 560, h: 520 },
  text: { title: 'TextEdit', w: 480, h: 380 },
  image: { title: 'Photos', w: 460, h: 480 },
  depth: { title: 'Depth', w: 520, h: 440 },
  sleep: { title: 'Can I Sleep Yet?', w: 620, h: 430 },
  split: { title: 'Fair Split', w: 600, h: 470 },
  terminal: { title: 'Terminal', w: 560, h: 360 },
  camera: { title: 'Camera', w: 560, h: 470 },
  launchpad: { title: 'More apps', w: 640, h: 440 },
  xray: { title: 'Site X-ray', w: 860, h: 560 },
  forecast: { title: 'Forecast Lab', w: 880, h: 560 },
}

const FS: Record<string, Node> = {
  desktop: { id: 'desktop', name: 'Desktop', kind: 'folder', children: ['projects', 'photos', 'resume', 'readme'] },
  projects: { id: 'projects', name: 'Projects', kind: 'folder', children: ['p-ews', 'p-brain', 'p-tr', 'p-kg', 'p-med'] },
  photos: { id: 'photos', name: 'Photos', kind: 'folder', children: ['img-head', 'img-off'] },
  resume: { id: 'resume', name: 'Haroon Ajmal – Resume.pdf', kind: 'pdf', src: '/docs/Haroon-Ajmal-Resume.pdf' },
  readme: {
    id: 'readme',
    name: 'Read me.txt',
    kind: 'txt',
    content:
      'Two tools live here.\n\nForecast Lab: paste any series of numbers, get a fitted model, a forecast with bands, anomalies and a drift check. Runs in your browser.\n\nSite X-ray: paste a web address, get what the page says, how it is built and how it is served.\n\nThe rest is a desktop: drag, rename, right-click. The fly is your cursor in here. Everything resets on reload.',
  },
  'p-ews': {
    id: 'p-ews',
    name: 'Tender early-warning.txt',
    kind: 'txt',
    content:
      'UNOPS · Procurement early-warning system\n\n- 180+ country offices, 50K+ rows of SQL tender data\n- 7 gradient-boosted tree regressors forecast stage-wise duration and schedule drift\n- Rolling re-forecast as new features land\n- Flags 70% of at-risk tenders two stages early (20-day average lead time)\n- Splits built around observed duration distributions (p75/p85/p95)\n- Fixed right-censoring in open tenders\n- Log target + Duan’s smearing estimator: held-out accuracy +20%',
  },
  'p-brain': {
    id: 'p-brain',
    name: 'Brain tumor detection.txt',
    kind: 'txt',
    content:
      'Multimodal LLMs vs. deep-learning CNNs (Jun 2026 – now)\n\n- Audited a 7K+ MRI dataset: leakage and evaluation bias touched 69.6% of test images\n- Rebuilt the split: 0% train–test leakage\n- DenseNet121 + Xception with transfer learning: 95.86% test accuracy, 0.96 macro-F1\n- Grad-CAM and duplicate detection to check the models learned real features\n- Zero-shot LLaMA Vision (Groq API) trails the CNN baseline by 30%+',
  },
  'p-tr': {
    id: 'p-tr',
    name: 'TechRealm products.txt',
    kind: 'txt',
    content:
      'TechRealm · co-founder since Sep 2021\n\n- LogicPacks: AI-native modular code generation + marketplace\n- RealmAI: voice-agent automation for healthcare operations\n- RevOps lead engine: Python, Playwright/BS4, PostgreSQL. 80%+ conversion, CAC −30%\n- 8+ AI products, 10-person team\n- techrealm.online',
  },
  'p-kg': {
    id: 'p-kg',
    name: 'Country risk graph.txt',
    kind: 'txt',
    content: 'Country risk knowledge graph (in progress)\n\nscrape → BigQuery → graph → model\n\n(Country)-[:EXPOSED_TO]->(Risk)\n\nNightly scrapers for conflict, inflation and sanctions signals, one BigQuery table per signal, then a graph that links countries to what they are exposed to.',
  },
  'p-med': {
    id: 'p-med',
    name: 'Medicines report CY2025.txt',
    kind: 'txt',
    content: 'CY2025 Enhancing Procurement of Medicines (co-author)\n\nDemand vs. supplier response, multi-offer coverage by region, manufacturer maturity tiers, bidder participation per medicine. Built in Looker Studio. Fed the revised supplier-performance policy and targeted capacity-building.',
  },
  'img-head': { id: 'img-head', name: 'Headshot.jpg', kind: 'img', src: '/img/headshot.jpg' },
  'img-off': { id: 'img-off', name: 'Off duty.jpg', kind: 'img', src: '/img/offduty.jpg' },
}

export type OSState = {
  fs: Record<string, Node>
  icons: Icon[]
  wins: Win[]
  z: number
  focus: string | null
  sel: string | null
  renaming: string | null
  cc: boolean
  brightness: number
  volume: number
  night: boolean
  dark: boolean
  wifi: boolean
  bt: boolean
  dnd: boolean
  playing: boolean
  toasts: { id: number; text: string; from: string }[]
  shots: number
}

export const os = createStore<OSState>({
  fs: FS,
  icons: [
    { id: 'projects', x: -96, y: 18 },
    { id: 'photos', x: -96, y: 118 },
    { id: 'resume', x: -96, y: 218 },
    { id: 'readme', x: -96, y: 318 },
  ],
  wins: [],
  z: 10,
  focus: null,
  sel: null,
  renaming: null,
  cc: false,
  brightness: 1,
  volume: 0.6,
  night: false,
  dark: true,
  wifi: true,
  bt: true,
  dnd: false,
  playing: false,
  toasts: [],
  shots: 0,
})

let wid = 0
let tid = 0
export const desk = { w: 1000, h: 600 }

export function openApp(app: AppId, arg?: string, title?: string) {
  local.apps.add(app)
  track('app_open', { app, arg: arg || null })
  os.set(s => {
    const existing = s.wins.find(w => w.app === app && w.arg === arg)
    if (existing) return { ...s, z: s.z + 1, focus: existing.wid, wins: s.wins.map(w => (w.wid === existing.wid ? { ...w, min: false, z: s.z + 1 } : w)) }
    const a = APPS[app]
    const narrow = desk.w < 640
    const w = narrow ? desk.w - 12 : Math.min(a.w, desk.w - 40)
    const h = narrow ? desk.h - 80 : Math.min(a.h, desk.h - 90)
    const n = s.wins.length
    const x = narrow ? 6 : Math.max(8, Math.min(desk.w - w - 120, 60 + ((n * 34) % 200)))
    const y = narrow ? 6 : Math.max(8, Math.min(desk.h - h - 74, 18 + ((n * 28) % 140)))
    const win: Win = { wid: 'w' + ++wid, app, title: title || a.title, x, y, w, h, z: s.z + 1, min: false, max: narrow, arg }
    return { ...s, z: s.z + 1, focus: win.wid, wins: [...s.wins, win] }
  })
}

export function openNode(id: string) {
  const n = os.get().fs[id]
  if (!n) return
  if (n.kind === 'folder') openApp('finder', id, n.name)
  else if (n.kind === 'pdf') openApp('preview', id, n.name)
  else if (n.kind === 'txt') openApp('text', id, n.name)
  else openApp('image', id, n.name)
}

export const focusWin = (wid: string) => os.set(s => ({ ...s, z: s.z + 1, focus: wid, wins: s.wins.map(w => (w.wid === wid ? { ...w, z: s.z + 1, min: false } : w)) }))
export const closeWin = (wid: string) => os.set(s => ({ ...s, wins: s.wins.filter(w => w.wid !== wid), focus: s.focus === wid ? null : s.focus }))
export const patchWin = (wid: string, p: Partial<Win>) => os.set(s => ({ ...s, wins: s.wins.map(w => (w.wid === wid ? { ...w, ...p } : w)) }))
export const setOS = (p: Partial<OSState>) => os.set(s => ({ ...s, ...p }))

export function notify(text: string, from = 'HaroonOS') {
  const id = ++tid
  os.set(s => (s.dnd ? s : { ...s, toasts: [...s.toasts.slice(-2), { id, text, from }] }))
  setTimeout(() => os.set(s => ({ ...s, toasts: s.toasts.filter(t => t.id !== id) })), 4200)
}

export function rename(id: string, name: string) {
  const clean = name.trim().slice(0, 48)
  os.set(s => ({ ...s, renaming: null, fs: clean ? { ...s.fs, [id]: { ...s.fs[id], name: clean } } : s.fs, wins: s.wins.map(w => (w.arg === id && clean ? { ...w, title: clean } : w)) }))
}

export function newFolder(x: number, y: number) {
  const id = 'f' + Date.now()
  os.set(s => {
    let name = 'untitled folder',
      k = 2
    const names = new Set(Object.values(s.fs).map(n => n.name))
    while (names.has(name)) name = 'untitled folder ' + k++
    return { ...s, fs: { ...s.fs, [id]: { id, name, kind: 'folder', children: [] }, desktop: { ...s.fs.desktop, children: [...s.fs.desktop.children!, id] } }, icons: [...s.icons, { id, x, y }], sel: id, renaming: id }
  })
}

/** Move a node into a folder (from the desktop or from another folder). */
export function moveInto(id: string, folder: string) {
  if (id === folder) return
  os.set(s => {
    const fs = { ...s.fs }
    for (const k of Object.keys(fs)) if (fs[k].children?.includes(id)) fs[k] = { ...fs[k], children: fs[k].children!.filter(c => c !== id) }
    fs[folder] = { ...fs[folder], children: [...(fs[folder].children || []), id] }
    return { ...s, fs, icons: s.icons.filter(i => i.id !== id) }
  })
  notify(`Moved “${os.get().fs[id].name}” to ${os.get().fs[folder].name}`, 'Files')
}

export function moveToDesktop(id: string, x: number, y: number) {
  os.set(s => {
    if (s.icons.some(i => i.id === id)) return s
    const fs = { ...s.fs }
    for (const k of Object.keys(fs)) if (k !== 'desktop' && fs[k].children?.includes(id)) fs[k] = { ...fs[k], children: fs[k].children!.filter(c => c !== id) }
    fs.desktop = { ...fs.desktop, children: [...fs.desktop.children!, id] }
    return { ...s, fs, icons: [...s.icons, { id, x, y }] }
  })
}

export function trash(id: string) {
  const name = os.get().fs[id]?.name
  os.set(s => {
    const fs = { ...s.fs }
    for (const k of Object.keys(fs)) if (fs[k].children?.includes(id)) fs[k] = { ...fs[k], children: fs[k].children!.filter(c => c !== id) }
    return { ...s, fs, icons: s.icons.filter(i => i.id !== id), sel: null }
  })
  notify(`Moved “${name}” to the Trash`, 'Files')
}

export function addPhoto(src: string) {
  const n = os.get().shots + 1
  const id = 'shot' + n + '-' + Date.now()
  os.set(s => ({ ...s, shots: n, fs: { ...s.fs, [id]: { id, name: `Photo ${n}.jpg`, kind: 'img', src }, photos: { ...s.fs.photos, children: [...s.fs.photos.children!, id] } } }))
  notify(`Saved Photo ${n}.jpg to Photos`, 'Camera')
}
