import * as THREE from 'three'
import qrcode from 'qrcode-generator'
import { loadImg } from '../lib/util'

export type BadgeSpec = {
  id: string
  kind: 'staff' | 'visitor'
  surname: string
  given: string
  role: string
  org?: string
  no?: string
  issued?: string
  photo?: string
  band: { bg: string; fg: string; text: string }
}

export const W = 1024
export const H = 1440
const R = 80

const fontsReady = () =>
  Promise.all([
    document.fonts.load('800 60px Manrope'),
    document.fonts.load('500 60px Manrope'),
    document.fonts.load('700 40px "JetBrains Mono"'),
  ]).catch(() => null)

function rr(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath()
  g.roundRect(x, y, w, h, r)
}

function cover(g: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const s = Math.max(w / img.width, h / img.height)
  const iw = img.width * s,
    ih = img.height * s
  g.drawImage(img, x + (w - iw) / 2, y + (h - ih) * 0.35, iw, ih)
}

function wrap(g: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number) {
  const words = text.split(' ')
  let line = ''
  for (const w of words) {
    const t = line ? line + ' ' + w : w
    if (g.measureText(t).width > maxW && line) {
      g.fillText(line, x, y)
      y += lh
      line = w
    } else line = t
  }
  if (line) g.fillText(line, x, y)
  return y + lh
}

function bars(g: CanvasRenderingContext2D, x: number, y: number, h: number, color: string) {
  g.save()
  g.fillStyle = color
  g.transform(1, 0, -0.32, 1, 0, 0)
  for (let i = 0; i < 3; i++) {
    g.globalAlpha = 1 - i * 0.25
    rr(g, x + i * 28 + y * 0.32, y, 20, h, 5)
    g.fill()
  }
  g.restore()
}

async function drawStaffFront(g: CanvasRenderingContext2D, s: BadgeSpec) {
  rr(g, 0, 0, W, H, R)
  g.save()
  g.clip()
  const bg = g.createLinearGradient(0, 0, W * 0.6, H)
  bg.addColorStop(0, '#A6D4F8')
  bg.addColorStop(0.35, '#62A9E8')
  bg.addColorStop(0.72, '#3485D2')
  bg.addColorStop(1, '#215FA8')
  g.fillStyle = bg
  g.fillRect(0, 0, W, H)
  // guilloche
  g.strokeStyle = 'rgba(255,255,255,.07)'
  g.lineWidth = 2
  for (let k = 0; k < 18; k++) {
    g.beginPath()
    for (let x = 0; x <= W; x += 8) {
      const y = 360 + k * 62 + Math.sin(x / 70 + k) * 22
      x ? g.lineTo(x, y) : g.moveTo(x, y)
    }
    g.stroke()
  }
  const sh = g.createRadialGradient(170, 0, 0, 170, 0, 900)
  sh.addColorStop(0, 'rgba(255,255,255,.42)')
  sh.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = sh
  g.fillRect(0, 0, W, H)
  // slot
  g.fillStyle = 'rgba(8,28,58,.55)'
  rr(g, W / 2 - 92, 52, 184, 34, 17)
  g.fill()
  g.fillStyle = '#fff'
  g.textAlign = 'center'
  g.font = '700 30px Manrope'
  ;(g as any).letterSpacing = '7px'
  g.fillText('UNITED NATIONS OFFICE', W / 2, 152)
  g.fillText('FOR PROJECT SERVICES', W / 2, 194)
  ;(g as any).letterSpacing = '0px'
  // photo
  const px = W / 2 - 236,
    py = 240,
    pw = 472,
    ph = 590
  g.shadowColor = 'rgba(0,25,60,.45)'
  g.shadowBlur = 40
  g.shadowOffsetY = 18
  g.fillStyle = '#fff'
  rr(g, px, py, pw, ph, 28)
  g.fill()
  g.shadowColor = 'transparent'
  if (s.photo) {
    try {
      const img = await loadImg(s.photo)
      g.save()
      rr(g, px + 16, py + 16, pw - 32, ph - 32, 16)
      g.clip()
      cover(g, img, px + 16, py + 16, pw - 32, ph - 32)
      g.restore()
    } catch {
      /* keep the frame */
    }
  }
  g.fillStyle = '#fff'
  g.font = '800 96px Manrope'
  ;(g as any).letterSpacing = '4px'
  g.fillText(s.surname, W / 2, 948)
  ;(g as any).letterSpacing = '0px'
  g.font = '500 72px Manrope'
  g.fillText(s.given, W / 2, 1030)
  g.font = '700 36px "JetBrains Mono"'
  ;(g as any).letterSpacing = '14px'
  g.fillText(s.role, W / 2 + 7, 1112)
  ;(g as any).letterSpacing = '0px'
  g.fillStyle = 'rgba(255,255,255,.35)'
  g.fillRect(80, 1176, W - 160, 2)
  bars(g, 86, 1240, 82, '#fff')
  g.fillStyle = '#fff'
  g.textAlign = 'left'
  g.font = '800 78px Manrope'
  ;(g as any).letterSpacing = '6px'
  g.fillText('UNOPS', 212, 1318)
  ;(g as any).letterSpacing = '2px'
  g.textAlign = 'right'
  g.font = '700 28px "JetBrains Mono"'
  g.fillText('UN CITY', W - 84, 1276)
  g.fillText('COPENHAGEN · DK', W - 84, 1318)
  g.restore()
}

/* The QR on the back of the badge. One matrix shared by the flat texture and the raised cubes in 3D. */
export const QR_BOX = { x: 212, y: 560, size: 600 }
export const QR_LINK = () => (typeof location !== 'undefined' ? location.origin : 'https://haroonajmal.com') + '/hi'
let qrCache: { count: number; dark: boolean[][] } | null = null
export function badgeQr() {
  if (qrCache) return qrCache
  const code = qrcode(0, 'H')
  code.addData(QR_LINK())
  code.make()
  const count = code.getModuleCount()
  const dark: boolean[][] = []
  for (let row = 0; row < count; row++) {
    dark.push([])
    for (let col = 0; col < count; col++) dark[row].push(code.isDark(row, col))
  }
  qrCache = { count, dark }
  return qrCache
}

/** A module's colour: a holographic ramp across the diagonal, always dark enough to scan. */
export function qrModuleColour(row: number, col: number, count: number) {
  const t = (row + col) / (2 * count)
  const stops = [
    [15, 28, 70],
    [44, 32, 120],
    [11, 79, 110],
    [20, 40, 90],
  ]
  const k = t * (stops.length - 1)
  const a = stops[Math.floor(k)]
  const b = stops[Math.min(stops.length - 1, Math.floor(k) + 1)]
  const f = k - Math.floor(k)
  return `rgb(${Math.round(a[0] + (b[0] - a[0]) * f)},${Math.round(a[1] + (b[1] - a[1]) * f)},${Math.round(a[2] + (b[2] - a[2]) * f)})`
}

function drawQr(g: CanvasRenderingContext2D) {
  const { count, dark } = badgeQr()
  const quiet = 4
  const cell = QR_BOX.size / (count + quiet * 2)
  const left = QR_BOX.x + quiet * cell
  const top = QR_BOX.y + quiet * cell
  g.save()
  g.shadowColor = 'rgba(20,30,60,.25)'
  g.shadowBlur = 40
  g.shadowOffsetY = 14
  g.fillStyle = '#FFFFFF'
  rr(g, QR_BOX.x, QR_BOX.y, QR_BOX.size, QR_BOX.size, 36)
  g.fill()
  g.restore()
  // faint tiles where modules are light, so the whole square reads as one surface
  g.fillStyle = 'rgba(20,30,60,.045)'
  for (let row = 0; row < count; row++)
    for (let col = 0; col < count; col++)
      if (!dark[row][col]) {
        rr(g, left + col * cell + cell * 0.3, top + row * cell + cell * 0.3, cell * 0.4, cell * 0.4, cell * 0.12)
        g.fill()
      }
  for (let row = 0; row < count; row++)
    for (let col = 0; col < count; col++) {
      if (!dark[row][col]) continue
      const x = left + col * cell
      const y = top + row * cell
      g.fillStyle = qrModuleColour(row, col, count)
      rr(g, x + cell * 0.04, y + cell * 0.04, cell * 0.92, cell * 0.92, cell * 0.22)
      g.fill()
      // a light edge on top-left, like the lit face of a small block
      g.fillStyle = 'rgba(255,255,255,.16)'
      rr(g, x + cell * 0.12, y + cell * 0.12, cell * 0.76, cell * 0.2, cell * 0.1)
      g.fill()
    }
}

function drawStaffBack(g: CanvasRenderingContext2D) {
  rr(g, 0, 0, W, H, R)
  g.save()
  g.clip()
  const bg = g.createLinearGradient(0, 0, 0, H)
  bg.addColorStop(0, '#F8FAFD')
  bg.addColorStop(1, '#E0E8F2')
  g.fillStyle = bg
  g.fillRect(0, 0, W, H)
  g.fillStyle = 'rgba(8,28,58,.5)'
  rr(g, W / 2 - 92, 52, 184, 34, 17)
  g.fill()
  g.fillStyle = '#18202C'
  g.textAlign = 'left'
  g.font = '800 76px Manrope'
  wrap(g, 'Follow the data, not the loudest person.', 84, 250, W - 168, 86)
  drawQr(g)
  g.textAlign = 'center'
  g.font = '700 30px "JetBrains Mono"'
  g.fillStyle = '#5F6673'
  ;(g as any).letterSpacing = '10px'
  g.fillText('SCAN ME', W / 2 + 5, QR_BOX.y + QR_BOX.size + 70)
  ;(g as any).letterSpacing = '0px'
  g.font = '500 22px "JetBrains Mono"'
  g.fillStyle = '#8A919D'
  g.fillText('PORTFOLIO PROP · NOT A UN CREDENTIAL', W / 2, H - 92)
  g.restore()
}

function drawVisitorFront(g: CanvasRenderingContext2D, s: BadgeSpec) {
  rr(g, 0, 0, W, H, R)
  g.save()
  g.clip()
  const bg = g.createLinearGradient(0, 0, W, H)
  bg.addColorStop(0, '#2A2F38')
  bg.addColorStop(1, '#101318')
  g.fillStyle = bg
  g.fillRect(0, 0, W, H)
  g.fillStyle = '#2F5FD0'
  g.fillRect(0, 150, W, 190)
  g.fillStyle = 'rgba(8,10,14,.6)'
  rr(g, W / 2 - 92, 52, 184, 34, 17)
  g.fill()
  g.fillStyle = '#F4F6FA'
  g.textAlign = 'center'
  g.font = '800 132px Manrope'
  ;(g as any).letterSpacing = '18px'
  g.fillText('VISITOR', W / 2 + 9, 292)
  ;(g as any).letterSpacing = '0px'
  // initials disc
  const initials = s.given
    .split(/\s+/)
    .map(w => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
  g.fillStyle = '#3A404C'
  g.beginPath()
  g.arc(W / 2, 600, 170, 0, Math.PI * 2)
  g.fill()
  g.fillStyle = '#F4F6FA'
  g.font = '800 150px Manrope'
  g.fillText(initials || '?', W / 2, 652)
  g.font = '800 92px Manrope'
  const name = s.given.length > 14 ? s.given.slice(0, 14) + '…' : s.given
  g.fillText(name, W / 2, 900)
  g.font = '500 40px Manrope'
  g.fillStyle = '#AAB2C0'
  g.fillText(s.org ? s.org.slice(0, 30) : 'Guest of Haroon Ajmal', W / 2, 966)
  g.font = '700 34px "JetBrains Mono"'
  ;(g as any).letterSpacing = '10px'
  g.fillStyle = '#86A8F7'
  g.fillText('CLEARANCE: CURIOUS', W / 2 + 5, 1070)
  ;(g as any).letterSpacing = '0px'
  g.fillStyle = 'rgba(255,255,255,.15)'
  g.fillRect(80, 1176, W - 160, 2)
  g.textAlign = 'left'
  g.fillStyle = '#F4F6FA'
  g.font = '700 30px "JetBrains Mono"'
  g.fillText('PASS NO. ' + (s.no || '----'), 84, 1260)
  g.fillText(s.issued || '', 84, 1306)
  g.textAlign = 'right'
  g.fillStyle = '#AAB2C0'
  g.fillText('SELF-GUIDED TOUR', W - 84, 1260)
  g.fillText('HAROON’S HOME', W - 84, 1306)
  g.restore()
}

function drawVisitorBack(g: CanvasRenderingContext2D) {
  rr(g, 0, 0, W, H, R)
  g.save()
  g.clip()
  g.fillStyle = '#F4F6FA'
  g.fillRect(0, 0, W, H)
  g.fillStyle = '#14161B'
  g.textAlign = 'left'
  g.font = '800 60px Manrope'
  g.fillText('VISITOR RULES', 84, 210)
  g.font = '500 40px Manrope'
  let y = 320
  for (const t of ['1. Touch everything. It all moves.', '2. Try the sandbox laptop.', '3. Worked with Haroon? Leave a note.', '4. Tap out at the end so Haroon knows you came by.']) y = wrap(g, t, 84, y, W - 168, 54) + 26
  g.font = '500 26px "JetBrains Mono"'
  g.fillStyle = '#6B717D'
  wrap(g, 'THIS PASS LIVES IN YOUR BROWSER. YOUR NAME IS SAVED WITH YOUR VISIT LOG.', 84, H - 150, W - 168, 36)
  g.restore()
}

export function makeBadgeTextures(spec: BadgeSpec) {
  const mk = () => {
    const c = document.createElement('canvas')
    c.width = W
    c.height = H
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    return { c, t, g: c.getContext('2d')! }
  }
  const f = mk(),
    b = mk()
  ;(async () => {
    await fontsReady()
    if (spec.kind === 'staff') {
      await drawStaffFront(f.g, spec)
      drawStaffBack(b.g)
    } else {
      drawVisitorFront(f.g, spec)
      drawVisitorBack(b.g)
    }
    f.t.needsUpdate = true
    b.t.needsUpdate = true
  })()
  return { front: f.t, back: b.t }
}

export function makeBandTexture(band: BadgeSpec['band']) {
  const c = document.createElement('canvas')
  c.width = 2048
  c.height = 128
  const g = c.getContext('2d')!
  g.fillStyle = band.bg
  g.fillRect(0, 0, c.width, c.height)
  // weave
  g.fillStyle = 'rgba(255,255,255,.04)'
  for (let x = 0; x < c.width; x += 6) g.fillRect(x, 0, 2, c.height)
  g.setLineDash([10, 8])
  g.strokeStyle = 'rgba(255,255,255,.35)'
  g.lineWidth = 3
  ;[14, c.height - 14].forEach(y => {
    g.beginPath()
    g.moveTo(0, y)
    g.lineTo(c.width, y)
    g.stroke()
  })
  g.fillStyle = band.fg
  g.font = '800 54px Manrope'
  g.textBaseline = 'middle'
  ;(g as any).letterSpacing = '8px'
  const unit = band.text
  const w = g.measureText(unit).width
  for (let x = 20; x < c.width; x += w) g.fillText(unit, x, c.height / 2 + 2)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.anisotropy = 8
  document.fonts.load('800 54px Manrope').then(() => {
    g.fillStyle = band.bg
    g.fillRect(0, 20, c.width, c.height - 40)
    g.fillStyle = band.fg
    for (let x = 20; x < c.width; x += w) g.fillText(unit, x, c.height / 2 + 2)
    t.needsUpdate = true
  })
  return t
}
