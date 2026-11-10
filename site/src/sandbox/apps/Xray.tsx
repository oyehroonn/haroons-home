import { useRef, useState } from 'react'
import { track } from '../../lib/analytics'

type Row = { word: string; n: number }
type Report = {
  url: string
  hops: { url: string; status: number }[]
  status: number
  isHtml: boolean
  truncated: boolean
  cached?: boolean
  timing: { firstByteMs: number; totalMs: number }
  size: { bytes: number; encoding: string | null }
  server: { software: string | null; poweredBy: string | null; cdn: string | null; cache: string | null }
  page: { title: string; description: string | null; canonical: string | null; lang: string | null; viewport: boolean; ogImage: string | null; robots: string | null; published: string | null; modified: string | null }
  content: { words: number; readingTime: number; readability: { flesch: number | null; grade: number | null; sentences: number; wordsPerSentence: number | null }; keywords: { top: Row[]; pairs: Row[] }; sentiment: { tone: number; hits: number; perThousand: number; positive: Row[]; negative: Row[] }; excerpt: string }
  headings: { items: { level: number; text: string }[]; counts: number[] }
  links: { total: number; internal: number; external: number; mailto: number; nofollow: number; topHosts: { host: string; n: number }[] }
  images: { total: number; withAlt: number; lazy: number; modern: number }
  tech: { detected: string[]; scripts: number; inlineScripts: number; stylesheets: number; thirdPartyHosts: string[] }
  structured: { blocks: number; types: string[] }
  security: { score: number; headers: { label: string; ok: boolean; value: string | null }[] }
  crawl: { robots: boolean; disallows: number; sitemap: boolean; sitemapUrls: number }
}

const kb = (bytes: number) => (bytes >= 1048576 ? (bytes / 1048576).toFixed(1) + ' MB' : Math.round(bytes / 1024) + ' KB')
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0)

function readingLabel(flesch: number | null) {
  if (flesch === null) return 'too short to judge'
  if (flesch >= 70) return 'easy'
  if (flesch >= 50) return 'plain'
  if (flesch >= 30) return 'dense'
  return 'academic'
}

function toneLabel(tone: number) {
  if (tone > 0.3) return 'upbeat'
  if (tone > 0.08) return 'positive'
  if (tone < -0.3) return 'grim'
  if (tone < -0.08) return 'negative'
  return 'neutral'
}

/** A row of horizontal bars; the longest fills the width. */
function Bars({ rows, max, format }: { rows: { label: string; value: number; hint?: string }[]; max?: number; format?: (v: number) => string }) {
  const top = max || Math.max(1, ...rows.map(r => r.value))
  return (
    <ul className="xr-bars">
      {rows.map(r => (
        <li key={r.label} title={r.hint || `${r.label}: ${r.value}`}>
          <span>{r.label}</span>
          <i>
            <b style={{ width: Math.max(2, (r.value / top) * 100) + '%' }} />
          </i>
          <em>{format ? format(r.value) : r.value}</em>
        </li>
      ))}
    </ul>
  )
}

function Tile({ value, label, tone }: { value: string | number; label: string; tone?: 'good' | 'warn' | 'bad' }) {
  return (
    <div className={'xr-tile' + (tone ? ' ' + tone : '')}>
      <b>{value}</b>
      <span>{label}</span>
    </div>
  )
}

export function Xray() {
  const [url, setUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [report, setReport] = useState<Report | null>(null)
  const field = useRef<HTMLInputElement>(null)

  const run = async (e?: React.FormEvent) => {
    e?.preventDefault()
    const target = url.trim()
    if (!target || busy) return
    setBusy(true)
    setError('')
    track('xray_run')
    try {
      const response = await fetch('/api/xray', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: target }) })
      const data = await response.json()
      if (!response.ok) setError(data.error || 'That did not work.')
      else setReport(data)
    } catch {
      setError('The analyser is not reachable from here.')
    }
    setBusy(false)
  }

  const r = report
  const words = r?.content.words || 0
  return (
    <div className="xr">
      <form className="xr-bar" onSubmit={run}>
        <input ref={field} value={url} onChange={e => setUrl(e.target.value)} placeholder="Paste any public web address" aria-label="Web address" spellCheck={false} autoComplete="off" inputMode="url" />
        <button type="submit" className="mbtn on" disabled={busy || !url.trim()}>
          {busy ? 'Reading…' : 'X-ray it'}
        </button>
      </form>
      {!r && !error && !busy && (
        <div className="xr-intro">
          <p>One request, no browser. The page comes back as text and headers, and this reads it like an analyst would: what it says, how it is built, who it links to, how it is served.</p>
          <div className="xr-try">
            {['unops.org', 'bbc.com/news', 'wisc.edu'].map(s => (
              <button key={s} type="button" className="mbtn" onClick={() => setUrl(s)}>
                {s}
              </button>
            ))}
          </div>
        </div>
      )}
      {busy && (
        <div className="xr-wait" aria-live="polite">
          <i />
          <span>fetching · parsing · scoring</span>
        </div>
      )}
      {error && <p className="xr-err">{error}</p>}
      {r && !busy && (
        <div className="xr-report">
          <header className="xr-head">
            <h3>{r.page.title || '(no title)'}</h3>
            <p>
              <a href={r.url} target="_blank" rel="noreferrer">
                {r.url}
              </a>
              {r.hops.length > 0 && ` · ${r.hops.length} redirect${r.hops.length > 1 ? 's' : ''}`}
              {r.cached && ' · from cache'}
            </p>
            {r.page.description && <p className="xr-desc">{r.page.description}</p>}
          </header>
          <div className="xr-tiles">
            <Tile value={r.status} label="status" tone={r.status < 300 ? 'good' : r.status < 500 ? 'warn' : 'bad'} />
            <Tile value={r.timing.firstByteMs + ' ms'} label="first byte" tone={r.timing.firstByteMs < 400 ? 'good' : r.timing.firstByteMs < 1200 ? 'warn' : 'bad'} />
            <Tile value={kb(r.size.bytes)} label={'html' + (r.size.encoding ? ' · ' + r.size.encoding : '')} />
            <Tile value={words.toLocaleString()} label={`words · ${r.content.readingTime} min read`} />
            <Tile value={r.content.readability.flesch ?? '–'} label={'readability · ' + readingLabel(r.content.readability.flesch)} />
            <Tile value={toneLabel(r.content.sentiment.tone)} label="tone" tone={r.content.sentiment.tone < -0.3 ? 'warn' : undefined} />
            <Tile value={r.security.score + '%'} label="security headers" tone={r.security.score >= 66 ? 'good' : r.security.score >= 34 ? 'warn' : 'bad'} />
            <Tile value={r.crawl.robots && r.crawl.sitemap ? 'yes' : r.crawl.robots || r.crawl.sitemap ? 'partly' : 'no'} label="crawler-ready" tone={r.crawl.robots && r.crawl.sitemap ? 'good' : 'warn'} />
          </div>
          {!r.isHtml && <p className="xr-err">This is not an HTML page, so most of the report is empty.</p>}
          {r.isHtml && words < 80 && <p className="lab-note">Very little text came back without JavaScript. The page probably renders in the browser, so the content numbers are thin.</p>}
          <div className="xr-grid">
            <section className="xr-card">
              <h4>What it talks about</h4>
              <Bars rows={r.content.keywords.top.slice(0, 8).map(k => ({ label: k.word, value: k.n }))} />
              {r.content.keywords.pairs.length > 0 && <p className="lab-note">Phrases: {r.content.keywords.pairs.map(p => p.word).join(' · ')}</p>}
            </section>
            <section className="xr-card">
              <h4>Tone of the text</h4>
              <div className="xr-tone">
                <i style={{ left: `${50 + r.content.sentiment.tone * 50}%` }} />
              </div>
              <p className="lab-note">
                {r.content.sentiment.hits} loaded words in {words.toLocaleString()} ({r.content.sentiment.perThousand} per thousand).
                {r.content.sentiment.positive.length > 0 && ` Up: ${r.content.sentiment.positive.map(w => w.word).join(', ')}.`}
                {r.content.sentiment.negative.length > 0 && ` Down: ${r.content.sentiment.negative.map(w => w.word).join(', ')}.`}
              </p>
              <p className="lab-note">
                {r.content.readability.sentences} sentences, {r.content.readability.wordsPerSentence ?? '–'} words each. Grade {r.content.readability.grade ?? '–'} reading level.
              </p>
            </section>
            <section className="xr-card">
              <h4>Structure</h4>
              <Bars rows={r.headings.counts.map((n, i) => ({ label: 'h' + (i + 1), value: n })).filter(x => x.value > 0)} />
              {r.headings.items.length > 0 && (
                <ol className="xr-outline">
                  {r.headings.items.slice(0, 7).map((h, i) => (
                    <li key={i} style={{ paddingLeft: (h.level - 1) * 10 }}>
                      {h.text}
                    </li>
                  ))}
                </ol>
              )}
            </section>
            <section className="xr-card">
              <h4>Links & images</h4>
              <Bars rows={[{ label: 'internal', value: r.links.internal }, { label: 'external', value: r.links.external }, { label: 'mail / tel', value: r.links.mailto }]} max={Math.max(1, r.links.total)} />
              <p className="lab-note">
                {r.images.total} images, {pct(r.images.withAlt, r.images.total)}% with alt text, {pct(r.images.modern, r.images.total)}% in modern formats.
                {r.links.topHosts.length > 0 && ` Links out to ${r.links.topHosts.slice(0, 4).map(h => h.host).join(', ')}.`}
              </p>
            </section>
            <section className="xr-card">
              <h4>How it is built</h4>
              <div className="xr-chips">
                {r.tech.detected.length ? r.tech.detected.map(t => <span key={t}>{t}</span>) : <span className="dim">nothing recognisable</span>}
              </div>
              <p className="lab-note">
                {r.tech.scripts} scripts ({r.tech.inlineScripts} inline), {r.tech.stylesheets} stylesheets, {r.tech.thirdPartyHosts.length} third-party script hosts.
                {r.server.software && ` Served by ${r.server.software}`}
                {r.server.cdn && ` via ${r.server.cdn}`}
                {(r.server.software || r.server.cdn) && '.'}
                {r.structured.types.length > 0 && ` Structured data: ${r.structured.types.join(', ')}.`}
              </p>
            </section>
            <section className="xr-card">
              <h4>Security headers</h4>
              <ul className="xr-checks">
                {r.security.headers.map(h => (
                  <li key={h.label} className={h.ok ? 'ok' : ''} title={h.value || 'missing'}>
                    <i>{h.ok ? '✓' : '–'}</i>
                    {h.label}
                  </li>
                ))}
              </ul>
              <p className="lab-note">
                {r.crawl.robots ? `robots.txt with ${r.crawl.disallows} disallow rules` : 'no robots.txt'}; {r.crawl.sitemap ? 'sitemap present' : 'no sitemap'}. {r.page.lang ? `Language ${r.page.lang}. ` : ''}
                {r.page.canonical ? 'Canonical set.' : 'No canonical URL.'}
              </p>
            </section>
          </div>
          {r.content.excerpt && (
            <p className="xr-excerpt">
              “{r.content.excerpt}
              {r.content.excerpt.length >= 280 ? '…' : ''}”
            </p>
          )}
        </div>
      )}
    </div>
  )
}
