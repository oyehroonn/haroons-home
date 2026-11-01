/**
 * Analytics store. One SQLite file, no external services. IP addresses are never written:
 * a visitor is the random id from their browser, plus a name only if they typed one.
 */
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

const BOT = /bot|crawl|spider|slurp|headless|lighthouse|pingdom|uptime|preview|facebookexternalhit|embedly|curl|wget|python-requests|axios|go-http|playwright|puppeteer|selenium/i
const DAY = 86400000
export const GRID = { w: 24, h: 14 }

const str = (v, n = 120) => (v === null || v === undefined ? null : String(v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n) || null)
const num = (v, a = 0, b = 1e9) => (Number.isFinite(+v) ? Math.min(b, Math.max(a, +v)) : 0)

function parseUa(ua) {
  const device = /ipad|tablet/i.test(ua) ? 'Tablet' : /mobi|iphone|android/i.test(ua) ? 'Mobile' : 'Desktop'
  const browser = /edg\//i.test(ua) ? 'Edge' : /opr\//i.test(ua) ? 'Opera' : /firefox\//i.test(ua) ? 'Firefox' : /chrome\//i.test(ua) ? 'Chrome' : /safari\//i.test(ua) ? 'Safari' : 'Other'
  const os = /iphone|ipad/i.test(ua) ? 'iOS' : /android/i.test(ua) ? 'Android' : /mac os/i.test(ua) ? 'macOS' : /windows/i.test(ua) ? 'Windows' : /linux/i.test(ua) ? 'Linux' : 'Other'
  return { device, browser, os }
}

const refHost = ref => {
  if (!ref) return 'Direct'
  try {
    return new URL(ref).hostname.replace(/^www\./, '') || 'Direct'
  } catch {
    return 'Unknown'
  }
}

export function openDb(file) {
  mkdirSync(dirname(file), { recursive: true })
  const db = new DatabaseSync(file)
  db.exec(`
    PRAGMA journal_mode=WAL;
    PRAGMA synchronous=NORMAL;
    CREATE TABLE IF NOT EXISTS sessions(
      id TEXT PRIMARY KEY, visitor TEXT NOT NULL, started_at INTEGER NOT NULL, last_at INTEGER NOT NULL,
      human INTEGER NOT NULL DEFAULT 0, bot TEXT, view TEXT, views INTEGER NOT NULL DEFAULT 0,
      name TEXT, org TEXT, pass_no TEXT, ua TEXT, device TEXT, browser TEXT, os TEXT, lang TEXT, tz TEXT,
      country TEXT, ref TEXT, ref_host TEXT, entry TEXT, path TEXT, screen TEXT, viewport TEXT, repeat_visit INTEGER DEFAULT 0,
      section TEXT, depth INTEGER NOT NULL DEFAULT 0, active_ms INTEGER NOT NULL DEFAULT 0, clicks INTEGER NOT NULL DEFAULT 0, load_ms INTEGER
    );
    CREATE INDEX IF NOT EXISTS sessions_started ON sessions(started_at);
    CREATE INDEX IF NOT EXISTS sessions_last ON sessions(last_at);
    CREATE TABLE IF NOT EXISTS events(
      id INTEGER PRIMARY KEY, session TEXT NOT NULL, at INTEGER NOT NULL, type TEXT NOT NULL,
      label TEXT, section TEXT, flag TEXT, data TEXT
    );
    CREATE INDEX IF NOT EXISTS events_session ON events(session, at);
    CREATE INDEX IF NOT EXISTS events_type ON events(type, at);
    CREATE TABLE IF NOT EXISTS dwell(
      session TEXT NOT NULL, kind TEXT NOT NULL, key TEXT NOT NULL, ms INTEGER NOT NULL,
      PRIMARY KEY(session, kind, key)
    ) WITHOUT ROWID;
    CREATE TABLE IF NOT EXISTS heat(
      session TEXT NOT NULL, section TEXT NOT NULL, gx INTEGER NOT NULL, gy INTEGER NOT NULL,
      ms INTEGER NOT NULL DEFAULT 0, clicks INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY(session, section, gx, gy)
    ) WITHOUT ROWID;
    CREATE TABLE IF NOT EXISTS logins(token TEXT PRIMARY KEY, expires INTEGER NOT NULL) WITHOUT ROWID;
  `)

  const q = {
    newSession: db.prepare(`INSERT OR IGNORE INTO sessions(id,visitor,started_at,last_at,ua,device,browser,os,bot,country) VALUES(?,?,?,?,?,?,?,?,?,?)`),
    touch: db.prepare(`UPDATE sessions SET last_at=?, section=COALESCE(?,section) WHERE id=?`),
    who: db.prepare(`UPDATE sessions SET name=?, org=?, pass_no=? WHERE id=?`),
    view: db.prepare(`UPDATE sessions SET views=views+1, path=?, view=COALESCE(?,view), entry=COALESCE(entry,?), ref=COALESCE(ref,?), ref_host=COALESCE(ref_host,?),
      lang=?, tz=?, screen=?, viewport=?, repeat_visit=MAX(repeat_visit,?), bot=COALESCE(bot,?) WHERE id=?`),
    human: db.prepare(`UPDATE sessions SET human=1 WHERE id=?`),
    choice: db.prepare(`UPDATE sessions SET view=? WHERE id=?`),
    depth: db.prepare(`UPDATE sessions SET depth=MAX(depth,?) WHERE id=?`),
    click: db.prepare(`UPDATE sessions SET clicks=clicks+1 WHERE id=?`),
    active: db.prepare(`UPDATE sessions SET active_ms=active_ms+? WHERE id=?`),
    load: db.prepare(`UPDATE sessions SET load_ms=? WHERE id=?`),
    event: db.prepare(`INSERT INTO events(session,at,type,label,section,flag,data) VALUES(?,?,?,?,?,?,?)`),
    dwell: db.prepare(`INSERT INTO dwell VALUES(?,?,?,?) ON CONFLICT DO UPDATE SET ms=ms+excluded.ms`),
    heatMs: db.prepare(`INSERT INTO heat VALUES(?,?,?,?,?,0) ON CONFLICT DO UPDATE SET ms=ms+excluded.ms`),
    heatClick: db.prepare(`INSERT INTO heat VALUES(?,?,?,?,0,1) ON CONFLICT DO UPDATE SET clicks=clicks+1`),
    tokenAdd: db.prepare(`INSERT INTO logins VALUES(?,?)`),
    tokenGet: db.prepare(`SELECT 1 FROM logins WHERE token=? AND expires>?`),
    tokenDel: db.prepare(`DELETE FROM logins WHERE token=?`),
  }

  const applyAttn = (id, e) => {
    q.active.run(num(e.active, 0, 60000), id)
    for (const [k, ms] of Object.entries(e.sections || {}).slice(0, 20)) q.dwell.run(id, 'section', str(k, 40), num(ms, 0, 60000))
    for (const [k, ms] of Object.entries(e.elements || {}).slice(0, 40)) q.dwell.run(id, 'cursor', str(k, 60), num(ms, 0, 60000))
    for (const [k, ms] of Object.entries(e.heat || {}).slice(0, 120)) {
      const [section, gx, gy] = k.split(':')
      if (section) q.heatMs.run(id, str(section, 40), num(gx, 0, GRID.w - 1) | 0, num(gy, 0, GRID.h - 1) | 0, num(ms, 0, 60000))
    }
  }

  /** Returns the stored events so the live feed can show them, or null for a malformed batch. */
  function ingest(b, meta) {
    const id = str(b?.sessionId, 64),
      visitor = str(b?.visitorId, 64)
    if (!id || !visitor || !Array.isArray(b.events) || b.events.length > 200) return null
    const now = Date.now(),
      sent = num(b.sent, 0, 9e15) || now,
      fresh = []
    db.exec('BEGIN')
    try {
      const { device, browser, os } = parseUa(meta.ua)
      q.newSession.run(id, visitor, now, now, meta.ua.slice(0, 300), device, browser, os, !meta.ua ? 'no user agent' : BOT.test(meta.ua) ? 'user agent' : null, meta.country)
      q.touch.run(now, str(b.section, 40), id)
      if (b.visitor) {
        const name = str(b.visitor.name, 40)
        q.who.run(name === 'Guest' ? null : name, str(b.visitor.org, 60), str(b.visitor.no, 8), id)
      }
      for (const e of b.events) {
        const type = str(e?.type, 32)
        if (!type) continue
        if (type === 'attn') {
          applyAttn(id, e)
          continue
        }
        if (type === 'human') {
          q.human.run(id)
          continue
        }
        const at = Math.min(now, Math.max(now - DAY, now - (sent - num(e.ts, 0, 9e15))))
        const section = str(e.section, 40)
        let label = str(e.on ?? e.label ?? e.app ?? e.view ?? e.name ?? e.pct, 80),
          flag = null
        if (type === 'page_view') {
          const path = str(e.path, 200) || '/',
            ref = str(e.ref, 300)
          label = path
          q.view.run(path, path.startsWith('/static') ? 'static' : null, path, ref, refHost(ref), str(e.lang, 20), str(e.tz, 50), str(e.screen, 16), str(e.viewport, 16), e.returning ? 1 : 0, e.webdriver ? 'webdriver' : null, id)
        } else if (type === 'view_choice') q.choice.run(str(e.view, 12), id)
        else if (type === 'scroll_depth') q.depth.run(num(e.pct, 0, 100), id)
        else if (type === 'perf') q.load.run(num(e.ms, 0, 120000), id)
        else if (type === 'click') {
          q.click.run(id)
          flag = e.rage ? 'rage' : e.dead ? 'dead' : null
          if (section && Number.isInteger(e.gx) && Number.isInteger(e.gy)) q.heatClick.run(id, section, num(e.gx, 0, GRID.w - 1), num(e.gy, 0, GRID.h - 1))
        }
        const data = type === 'session_end' || type === 'tap_out' ? JSON.stringify({ secs: num(e.secs), depth: num(e.depth, 0, 100) }) : null
        q.event.run(id, at, type, label, section, flag, data)
        if (type !== 'scroll_depth' && type !== 'perf') fresh.push({ session: id, at, type, label, section, flag })
      }
      db.exec('COMMIT')
    } catch (err) {
      db.exec('ROLLBACK')
      throw err
    }
    return fresh
  }

  // Everything below reads only sessions that behaved like a person.
  const HUMAN = `s.human=1 AND s.bot IS NULL`

  function summary(rangeMs) {
    const now = Date.now(),
      from = rangeMs ? now - rangeMs : 0,
      hourly = rangeMs && rangeMs <= 2 * DAY
    const all = (sql, ...a) => db.prepare(sql).all(...a)
    const one = (sql, ...a) => db.prepare(sql).get(...a)
    const W = `${HUMAN} AND s.started_at>=${from}`
    const rank = col => all(`SELECT COALESCE(${col},'Unknown') k, COUNT(*) n FROM sessions s WHERE ${W} GROUP BY 1 ORDER BY n DESC LIMIT 8`)
    const bucket = hourly ? `strftime('%Y-%m-%dT%H:00',started_at/1000,'unixepoch')` : `strftime('%Y-%m-%d',started_at/1000,'unixepoch')`
    const kpis = one(`SELECT COUNT(*) visits, COALESCE(SUM(views),0) views, COUNT(DISTINCT visitor) visitors, COALESCE(AVG(active_ms),0) avg_active,
      COALESCE(SUM(active_ms<10000),0) bounced, COALESCE(SUM(repeat_visit),0) repeats, COALESCE(SUM(name IS NOT NULL),0) named,
      COALESCE(SUM(view='tour'),0) tour, COALESCE(SUM(view='static'),0) static, COALESCE(AVG(depth),0) avg_depth, COALESCE(SUM(clicks),0) clicks, AVG(load_ms) avg_load
      FROM sessions s WHERE ${W}`)
    const filtered = one(`SELECT COUNT(*) n FROM sessions s WHERE s.started_at>=${from} AND NOT (${HUMAN})`).n
    const reached = id => one(`SELECT COUNT(DISTINCT s.id) n FROM sessions s JOIN dwell d ON d.session=s.id WHERE ${W} AND d.kind='section' AND d.key=? AND d.ms>=2000`, id).n
    const funnel = [
      ['Landed', kpis.visits],
      ['Chose a view', kpis.tour + kpis.static],
      ['Took the tour', kpis.tour],
      ['Reached Studio', reached('studio')],
      ['Reached Contact', reached('contact')],
      ['Clicked a contact link', one(`SELECT COUNT(DISTINCT s.id) n FROM sessions s JOIN events e ON e.session=s.id WHERE ${W} AND e.type='click' AND e.label LIKE 'Contact ·%'`).n],
    ]
    const groupDwell = kind => all(`SELECT d.key k, SUM(d.ms) ms, COUNT(DISTINCT s.id) n FROM dwell d JOIN sessions s ON s.id=d.session WHERE ${W} AND d.kind=? GROUP BY 1 ORDER BY ms DESC LIMIT 16`, kind)
    return {
      now,
      grid: GRID,
      hourly: !!hourly,
      kpis: { ...kpis, filtered },
      series: all(`SELECT ${bucket} k, COUNT(*) n FROM sessions s WHERE ${W} GROUP BY 1 ORDER BY 1`),
      funnel,
      referrers: rank('ref_host'),
      countries: rank('COALESCE(country,tz)'),
      devices: rank('device'),
      browsers: rank('browser'),
      systems: rank('os'),
      languages: rank('lang'),
      sections: groupDwell('section'),
      cursor: groupDwell('cursor'),
      clicks: all(`SELECT e.label k, COUNT(*) n, COUNT(DISTINCT s.id) people FROM events e JOIN sessions s ON s.id=e.session WHERE ${W} AND e.type='click' AND e.flag IS NOT 'dead' GROUP BY 1 ORDER BY n DESC LIMIT 16`),
      rage: all(`SELECT COALESCE(e.label,e.section) k, COUNT(*) n FROM events e JOIN sessions s ON s.id=e.session WHERE ${W} AND e.flag='rage' GROUP BY 1 ORDER BY n DESC LIMIT 8`),
      dead: all(`SELECT COALESCE(e.section,'page') || ' · ' || COALESCE(e.label,'?') k, COUNT(*) n FROM events e JOIN sessions s ON s.id=e.session WHERE ${W} AND e.flag='dead' GROUP BY 1 ORDER BY n DESC LIMIT 8`),
      apps: all(`SELECT e.label k, COUNT(DISTINCT s.id) n FROM events e JOIN sessions s ON s.id=e.session WHERE ${W} AND e.type='app_open' GROUP BY 1 ORDER BY n DESC LIMIT 12`),
      depth: [25, 50, 75, 100].map(p => ({ k: p + '%', n: one(`SELECT COUNT(*) n FROM sessions s WHERE ${W} AND depth>=?`, p).n })),
      heat: all(`SELECT h.section, h.gx, h.gy, SUM(h.ms) ms, SUM(h.clicks) clicks FROM heat h JOIN sessions s ON s.id=h.session WHERE ${W} GROUP BY 1,2,3`),
    }
  }

  const SESSION_COLS = `id,visitor,started_at,last_at,human,bot,view,views,name,org,pass_no,device,browser,os,lang,tz,country,ref_host,entry,path,screen,section,depth,active_ms,clicks,load_ms,repeat_visit`

  return {
    ingest,
    summary,
    sessions: (rangeMs, limit = 200) => db.prepare(`SELECT ${SESSION_COLS} FROM sessions WHERE started_at>=? ORDER BY started_at DESC LIMIT ?`).all(rangeMs ? Date.now() - rangeMs : 0, limit),
    session: id => {
      const session = db.prepare(`SELECT ${SESSION_COLS} FROM sessions WHERE id=?`).get(id)
      if (!session) return null
      return {
        session,
        events: db.prepare(`SELECT at,type,label,section,flag FROM events WHERE session=? ORDER BY at LIMIT 2000`).all(id),
        dwell: db.prepare(`SELECT kind,key,ms FROM dwell WHERE session=? ORDER BY ms DESC`).all(id),
      }
    },
    active: (windowMs = 20000) => db.prepare(`SELECT ${SESSION_COLS} FROM sessions WHERE last_at>=? AND bot IS NULL ORDER BY started_at DESC LIMIT 100`).all(Date.now() - windowMs),
    exportAll: rangeMs => {
      const from = rangeMs ? Date.now() - rangeMs : 0
      return {
        exported: new Date().toISOString(),
        sessions: db.prepare(`SELECT * FROM sessions WHERE started_at>=? ORDER BY started_at`).all(from),
        events: db.prepare(`SELECT e.* FROM events e JOIN sessions s ON s.id=e.session WHERE s.started_at>=? ORDER BY e.at`).all(from),
      }
    },
    addToken: (t, ttl) => q.tokenAdd.run(t, Date.now() + ttl),
    hasToken: t => !!q.tokenGet.get(t, Date.now()),
    dropToken: t => q.tokenDel.run(t),
    prune(days) {
      const cut = Date.now() - days * DAY
      db.prepare(`DELETE FROM events WHERE session IN (SELECT id FROM sessions WHERE started_at<?)`).run(cut)
      db.prepare(`DELETE FROM dwell WHERE session IN (SELECT id FROM sessions WHERE started_at<?)`).run(cut)
      db.prepare(`DELETE FROM heat WHERE session IN (SELECT id FROM sessions WHERE started_at<?)`).run(cut)
      db.prepare(`DELETE FROM sessions WHERE started_at<?`).run(cut)
      db.prepare(`DELETE FROM logins WHERE expires<?`).run(Date.now())
    },
  }
}
