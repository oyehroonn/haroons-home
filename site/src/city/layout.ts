import data from './repos.json'
import { createStore } from '../lib/util'

export type Repo = (typeof data.repos)[number]

/**
 * How a repo becomes a building:
 *   height    = commits (log scale, so a 3-commit repo still stands)
 *   footprint = files (log scale)
 *   floors    = top-level folders, biggest at the bottom, stepping back as they rise
 *   colour    = main language; window glow = activity in the last 8 weeks
 *   crane     = pushed in the 14 days before the snapshot
 */

export const LANG: Record<string, string> = {
  TypeScript: '#4D8DFF',
  JavaScript: '#F5D547',
  Python: '#3DDC97',
  Swift: '#FF7A45',
  HTML: '#FF5F8F',
  CSS: '#B48CFF',
  Other: '#9AA4B2',
}
export const langColor = (l: string) => LANG[l] || LANG.Other

export const DISTRICTS = [
  { id: 'spatial', name: 'Spatial & 3D', color: '#5C9DFF', repos: ['vpo-3d-shopping-mall', 'AI-NL-TO-Refined-Gaussian-Splats', 'preserve_my_world_3D_AI'] },
  { id: 'agents', name: 'Agents & RAG', color: '#A78BFA', repos: ['Agentic_Go_HIGH_Level_System', 'cyber-knowledge-rag', 'Sage-Offline_AI-Voice-Tutor'] },
  { id: 'markets', name: 'Markets', color: '#F2C46B', repos: ['finance-hack-autonomous-trading-bot', 'Hack-Fin_quantum-trading-bot', 'sell-scope-open-src', 'hack-finance-bot'] },
  { id: 'products', name: 'Products', color: '#3DDC97', repos: ['digital-software-hub', 'Free-E-Book-Editor'] },
  { id: 'security', name: 'Security & signals', color: '#FF6B8B', repos: ['cyber-hunt-ai', 'AI-Software-Defined-Radio'] },
  { id: 'health', name: 'Health & vision', color: '#5EEAD4', repos: ['Brain-Tumour-Detection-Using-ML'] },
  { id: 'archive', name: 'Old town · 2024', color: '#8A919D', repos: ['oyehroonn.github.io'] },
]

const NAMES: Record<string, string> = {
  'vpo-3d-shopping-mall': 'VPO · 3D Mall',
  'AI-NL-TO-Refined-Gaussian-Splats': 'NL → Gaussian Splats',
  'preserve_my_world_3D_AI': 'Preserve My World',
  Agentic_Go_HIGH_Level_System: 'Agentic GoHighLevel',
  'cyber-knowledge-rag': 'Cyber Knowledge RAG',
  'Sage-Offline_AI-Voice-Tutor': 'Sage Voice Tutor',
  'finance-hack-autonomous-trading-bot': 'Autonomous Trading Bot',
  'Hack-Fin_quantum-trading-bot': 'Quantum Trading Bot',
  'sell-scope-open-src': 'SellScope',
  'hack-finance-bot': 'Hack Finance Bot',
  'digital-software-hub': 'Digital Software Hub',
  'Free-E-Book-Editor': 'Folio E-Book Editor',
  'cyber-hunt-ai': 'Cyber Hunt AI',
  'AI-Software-Defined-Radio': 'AeroSentry SDR',
  'Brain-Tumour-Detection-Using-ML': 'OncoSense · Brain MRI',
  'oyehroonn.github.io': 'First site',
}
export const pretty = (n: string) => NAMES[n] || n.replace(/[-_]+/g, ' ')

/** README text where the repo has none yet. Résumé-backed where possible, otherwise read off the structure. */
const OVERRIDES: Record<string, { summary: string; source: string }> = {
  'Brain-Tumour-Detection-Using-ML': {
    summary: 'Audited a 7K+ image MRI dataset and found train–test leakage affecting 69.6% of test images; rebuilt the split to 0% leakage. DenseNet121 and Xception reach 95.86% test accuracy (0.96 macro-F1), checked with Grad-CAM, then benchmarked against zero-shot multimodal LLMs: a 30%+ gap.',
    source: 'from résumé · README pending',
  },
}

export function readmeFor(r: Repo) {
  if (r.readme.summary) return { summary: r.readme.summary, source: 'from README' }
  if (OVERRIDES[r.name]) return OVERRIDES[r.name]
  const floors = r.floors.filter(f => f.name !== '/').map(f => f.name)
  return {
    summary: `${r.language} project: ${r.files} files${floors.length ? ` across ${floors.slice(0, 5).join(', ')}` : ''}. ${r.commits} commit${r.commits === 1 ? '' : 's'}; latest: “${r.recent[0]?.msg || '—'}”.`,
    source: 'auto-summary from structure · README pending',
  }
}

export type Building = {
  repo: Repo
  id: string
  district: (typeof DISTRICTS)[number]
  x: number
  z: number
  w: number
  d: number
  h: number
  color: string
  glow: number // 0..1 recent activity
  crane: boolean
  floors: { name: string; files: number; y: number; h: number; s: number }[]
  order: number // creation order, for the rise and the replay
}

const CELL = 7.5
const ROAD = 5

const daysBetween = (a: string, b: string) => (new Date(b).getTime() - new Date(a).getTime()) / 864e5

function buildLayout() {
  const repos = data.repos
  const byName = new Map(repos.map(r => [r.name, r]))
  const zoned = new Set(DISTRICTS.flatMap(d => d.repos))
  const extra = repos.filter(r => !zoned.has(r.name)).map(r => r.name)
  const districts = extra.length ? [...DISTRICTS, { id: 'new', name: 'New builds', color: '#E9ECF2', repos: extra }] : DISTRICTS
  const maxFiles = Math.log10(Math.max(...repos.map(r => r.files)) + 1)
  const created = [...repos].sort((a, b) => a.created.localeCompare(b.created)).map(r => r.name)

  // pack district plates in rows of three
  const plates: { district: (typeof DISTRICTS)[number]; x: number; z: number; w: number; d: number; cols: number }[] = []
  let cx = 0,
    cz = 0,
    rowD = 0
  districts.forEach((d, i) => {
    const n = d.repos.filter(n => byName.has(n)).length || 1
    const cols = Math.ceil(Math.sqrt(n))
    const rows = Math.ceil(n / cols)
    const w = cols * CELL,
      dep = rows * CELL
    if (i % 3 === 0 && i) {
      cx = 0
      cz += rowD + ROAD
      rowD = 0
    }
    plates.push({ district: d, x: cx, z: cz, w, d: dep, cols })
    cx += w + ROAD
    rowD = Math.max(rowD, dep)
  })
  // centre the whole city on the origin
  const minX = Math.min(...plates.map(p => p.x)),
    maxX = Math.max(...plates.map(p => p.x + p.w))
  const minZ = Math.min(...plates.map(p => p.z)),
    maxZ = Math.max(...plates.map(p => p.z + p.d))
  const ox = (minX + maxX) / 2,
    oz = (minZ + maxZ) / 2
  plates.forEach(p => {
    p.x -= ox
    p.z -= oz
  })

  const buildings: Building[] = []
  for (const p of plates) {
    p.district.repos
      .map(n => byName.get(n))
      .filter((r): r is Repo => !!r)
      .forEach((r, i) => {
        const col = i % p.cols,
          row = Math.floor(i / p.cols)
        const fp = 2.2 + 3.1 * (Math.log10(r.files + 1) / maxFiles)
        const h = 2.4 + 3.3 * Math.log2(1 + r.commits)
        const recent = r.weekly.slice(-8).reduce((s, v) => s + v, 0)
        const glow = Math.min(1, 0.12 + Math.log2(1 + recent) / 6)
        // floors: share of height ~ sqrt(files), min share so a tiny folder is still a visible storey
        const fl = r.floors.slice(0, 6)
        const wts = fl.map(f => Math.max(0.09, Math.sqrt(f.files)))
        const tot = wts.reduce((s, v) => s + v, 0) || 1
        let y = 0
        const floors = fl.map((f, k) => {
          const fh = (wts[k] / tot) * h
          const out = { name: f.name === '/' ? 'root files' : f.name, files: f.files, y, h: fh, s: 1 - k * 0.07 }
          y += fh
          return out
        })
        if (!floors.length) floors.push({ name: 'root files', files: r.files, y: 0, h, s: 1 })
        buildings.push({
          repo: r,
          id: r.name,
          district: p.district,
          x: p.x + col * CELL + CELL / 2,
          z: p.z + row * CELL + CELL / 2,
          w: fp,
          d: fp * (0.82 + ((r.name.length * 7) % 5) / 20),
          h,
          color: langColor(r.language),
          glow,
          crane: daysBetween(r.pushed, data.fetched) <= 14,
          floors,
          order: created.indexOf(r.name),
        })
      })
  }
  return { plates, buildings, bounds: { w: maxX - minX, d: maxZ - minZ } }
}

export const CITY = buildLayout()
export const SNAPSHOT = data.fetched
export const TOTAL_COMMITS = data.repos.reduce((s, r) => s + r.commits, 0)
export const FIRST_CREATED = [...data.repos].sort((a, b) => a.created.localeCompare(b.created))[0].created

export type CityState = {
  sel: string | null
  hover: string | null
  floor: number | null
  blueprint: boolean
  replay: number | null // 0..1 while replaying the year
  open: boolean
}
export const cityStore = createStore<CityState>({ sel: null, hover: null, floor: null, blueprint: false, replay: null, open: false })

/** The date the replay scrubber shows for a 0..1 progress. */
export function replayDate(t: number) {
  const a = new Date(FIRST_CREATED).getTime(),
    b = new Date(SNAPSHOT).getTime()
  return new Date(a + (b - a) * t).toISOString().slice(0, 10)
}
