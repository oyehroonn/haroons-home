// The only script on this page. Logs the visit to the same place as the main site.
(function () {
  var ls = localStorage, ss = sessionStorage, off = document.getElementById('off')
  function optedOut() { return ls.getItem('hh_optout') === '1' || navigator.globalPrivacyControl }
  function label() { off.textContent = optedOut() ? 'Logging is off. Turn it on' : 'Turn off' }
  off.onclick = function () {
    optedOut() ? ls.removeItem('hh_optout') : ls.setItem('hh_optout', '1')
    label()
    return false
  }
  label()
  if (optedOut()) return

  var id = function () { return crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now() }
  var vid = ls.getItem('hh_vid') || id(), sid = ss.getItem('hh_sid') || id()
  ls.setItem('hh_vid', vid)
  ss.setItem('hh_sid', sid)

  var buf = [], human = false, last = 0, depth = 0, t0 = Date.now()
  function track(type, data) { buf.push(Object.assign({ type: type, ts: Date.now(), section: 'static' }, data)) }
  function flush(final) {
    if (!buf.length) return
    var body = JSON.stringify({ visitorId: vid, sessionId: sid, sent: Date.now(), section: 'static', events: buf })
    buf = []
    if (final) navigator.sendBeacon('/api/collect', new Blob([body], { type: 'application/json' }))
    else fetch('/api/collect', { method: 'POST', body: body, headers: { 'Content-Type': 'application/json' }, keepalive: true }).catch(function () {})
  }
  function input() {
    last = Date.now()
    if (!human) { human = true; track('human') }
  }

  track('page_view', {
    ref: document.referrer || null, path: location.pathname + location.search, lang: navigator.language,
    tz: Intl.DateTimeFormat().resolvedOptions().timeZone, screen: screen.width + 'x' + screen.height,
    viewport: innerWidth + 'x' + innerHeight, returning: !!ls.getItem('hh_seen'), webdriver: !!navigator.webdriver
  })
  ls.setItem('hh_seen', '1')

  ;['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll'].forEach(function (t) {
    addEventListener(t, input, { passive: true })
  })
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a')
    track('click', { on: a ? a.textContent.trim().slice(0, 60) : 'text', dead: !a })
  }, true)
  addEventListener('scroll', function () {
    var d = (scrollY + innerHeight) / document.documentElement.scrollHeight * 100
    ;[25, 50, 75, 100].forEach(function (m) {
      if (d >= m - 1 && depth < m) { depth = m; track('scroll_depth', { pct: m }) }
    })
  }, { passive: true })

  setInterval(function () {
    if (document.hidden || Date.now() - last > 30000) return
    track('attn', { active: 5000, sections: { static: 5000 } })
    flush()
  }, 5000)
  addEventListener('pagehide', function () {
    track('session_end', { secs: Math.round((Date.now() - t0) / 1000), depth: depth })
    flush(true)
  })
  flush()
})()
