import { seeded } from './util'

export type Day = { date: string; count: number; level: number }

function fallbackYear(): Day[] {
  const r = seeded(11)
  const out: Day[] = []
  const d = new Date()
  d.setDate(d.getDate() - 364)
  for (let i = 0; i < 365; i++, d.setDate(d.getDate() + 1)) {
    const v = r()
    out.push({ date: d.toISOString().slice(0, 10), count: 0, level: v > 0.85 ? 4 : v > 0.68 ? 3 : v > 0.5 ? 2 : v > 0.32 ? 1 : 0 })
  }
  return out
}

let pending: Promise<{ days: Day[]; live: boolean }> | null = null

/** Last 12 months of GitHub contributions, fetched once and shared (the graph and the city's ground plan). */
export function getContrib() {
  return (pending ||= fetch('https://github-contributions-api.jogruber.de/v4/oyehroonn?y=last')
    .then(r => (r.ok ? r.json() : Promise.reject()))
    .then(d => ({ days: d.contributions as Day[], live: true }))
    .catch(() => ({ days: fallbackYear(), live: false })))
}
