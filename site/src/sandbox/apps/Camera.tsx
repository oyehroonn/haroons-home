import { useEffect, useRef, useState } from 'react'
import { addPhoto, os } from '../os-store'
import { track } from '../../lib/analytics'

const FILTERS = ['Normal', 'Mono', 'Thermal', 'Data points'] as const
type F = (typeof FILTERS)[number]

function thermal(v: number) {
  // 0..1 → black, purple, red, orange, yellow, white
  const stops = [
    [0, 0, 0],
    [70, 0, 120],
    [200, 20, 60],
    [255, 120, 0],
    [255, 230, 60],
    [255, 255, 255],
  ]
  const x = Math.min(0.999, Math.max(0, v)) * (stops.length - 1),
    i = Math.floor(x),
    t = x - i
  const a = stops[i],
    b = stops[i + 1]
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
}

export default function Camera() {
  const video = useRef<HTMLVideoElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const stream = useRef<MediaStream | null>(null)
  const [state, setState] = useState<'idle' | 'on' | 'error'>('idle')
  const [filter, setFilter] = useState<F>('Normal')
  const [flash, setFlash] = useState(false)
  const filterRef = useRef<F>('Normal')
  filterRef.current = filter

  const start = async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' }, audio: false })
      stream.current = s
      video.current!.srcObject = s
      await video.current!.play()
      setState('on')
      track('camera_on')
    } catch {
      setState('error')
      track('camera_denied')
    }
  }

  useEffect(() => {
    let raf = 0
    const small = document.createElement('canvas')
    small.width = 160
    small.height = 120
    const sg = small.getContext('2d', { willReadFrequently: true })!
    const draw = () => {
      raf = requestAnimationFrame(draw)
      const v = video.current,
        c = canvas.current
      if (!v || !c || state !== 'on' || v.readyState < 2) return
      const g = c.getContext('2d')!
      const W = (c.width = c.clientWidth * Math.min(2, devicePixelRatio)),
        H = (c.height = c.clientHeight * Math.min(2, devicePixelRatio))
      const f = filterRef.current
      g.save()
      g.translate(W, 0)
      g.scale(-1, 1)
      const s = Math.max(W / v.videoWidth, H / v.videoHeight),
        vw = v.videoWidth * s,
        vh = v.videoHeight * s
      if (f === 'Normal' || f === 'Mono') {
        g.filter = f === 'Mono' ? 'grayscale(1) contrast(1.15) brightness(1.05)' : 'none'
        g.drawImage(v, (W - vw) / 2, (H - vh) / 2, vw, vh)
        g.restore()
        return
      }
      sg.save()
      sg.translate(160, 0)
      sg.scale(-1, 1)
      sg.drawImage(v, 0, 0, 160, 120)
      sg.restore()
      g.restore()
      const d = sg.getImageData(0, 0, 160, 120)
      if (f === 'Thermal') {
        for (let i = 0; i < d.data.length; i += 4) {
          const l = (0.3 * d.data[i] + 0.59 * d.data[i + 1] + 0.11 * d.data[i + 2]) / 255
          const [r, gg, b] = thermal(l)
          d.data[i] = r
          d.data[i + 1] = gg
          d.data[i + 2] = b
        }
        sg.putImageData(d, 0, 0)
        g.imageSmoothingEnabled = true
        g.drawImage(small, 0, 0, W, H)
      } else {
        g.fillStyle = '#05070B'
        g.fillRect(0, 0, W, H)
        const cw = W / 80,
          ch = H / 60
        g.fillStyle = '#7FB2FF'
        for (let y = 0; y < 60; y++)
          for (let x = 0; x < 80; x++) {
            const i = (y * 2 * 160 + x * 2) * 4
            const l = (0.3 * d.data[i] + 0.59 * d.data[i + 1] + 0.11 * d.data[i + 2]) / 255
            const r = l * Math.min(cw, ch) * 0.55
            if (r < 0.4) continue
            g.beginPath()
            g.arc(x * cw + cw / 2, y * ch + ch / 2, r, 0, 6.283)
            g.fill()
          }
      }
    }
    draw()
    return () => cancelAnimationFrame(raf)
  }, [state])

  useEffect(
    () => () => {
      stream.current?.getTracks().forEach(t => t.stop())
    },
    [],
  )

  const shoot = () => {
    const c = canvas.current!
    const out = document.createElement('canvas')
    out.width = 480
    out.height = Math.round((480 * c.height) / c.width)
    out.getContext('2d')!.drawImage(c, 0, 0, out.width, out.height)
    addPhoto(out.toDataURL('image/jpeg', 0.85))
    setFlash(true)
    setTimeout(() => setFlash(false), 180)
    try {
      const A = new AudioContext(),
        o = A.createOscillator(),
        gn = A.createGain(),
        vol = os.get().volume * 0.25
      o.type = 'triangle'
      o.frequency.setValueAtTime(2400, A.currentTime)
      o.frequency.exponentialRampToValueAtTime(300, A.currentTime + 0.08)
      gn.gain.setValueAtTime(vol, A.currentTime)
      gn.gain.exponentialRampToValueAtTime(0.0001, A.currentTime + 0.1)
      o.connect(gn).connect(A.destination)
      o.start()
      o.stop(A.currentTime + 0.12)
    } catch {
      /* no audio */
    }
    track('camera_photo', { filter })
  }

  return (
    <div className="camera">
      <div className="cam-view">
        <video ref={video} playsInline muted hidden />
        <canvas ref={canvas} aria-label="Camera preview" hidden={state !== 'on'} />
        {state !== 'on' && (
          <div className="cam-off">
            {state === 'idle' ? (
              <>
                <p>The camera feed shows up inside this window, on this little machine. Nothing is uploaded.</p>
                <button type="button" className="mbtn on" onClick={start}>
                  Turn on camera
                </button>
              </>
            ) : (
              <p>Camera access was blocked. Allow it in your browser’s site settings, then try again.</p>
            )}
          </div>
        )}
        {flash && <div className="cam-flash" />}
      </div>
      <div className="app-bar">
        <div className="seg">
          {FILTERS.map(f => (
            <button key={f} type="button" className={filter === f ? 'on' : ''} onClick={() => setFilter(f)}>
              {f}
            </button>
          ))}
        </div>
        <button type="button" className="shutter" onClick={shoot} disabled={state !== 'on'} aria-label="Take photo" />
      </div>
    </div>
  )
}
