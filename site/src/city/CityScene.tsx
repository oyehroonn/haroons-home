import * as THREE from 'three'
import { memo, useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react'
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { CameraControls, Edges, Environment, Grid, Html, Lightformer, PerformanceMonitor } from '@react-three/drei'
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing'
import { CITY, SNAPSHOT, cityStore, replayDate, type Building } from './layout'
import { getContrib, type Day } from '../lib/contrib'
import { bus } from '../lib/util'

const BG = '#04060B'
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const BLVD_Z = CITY.bounds.d / 2 + 9

/* ---------- window texture: one canvas, cloned per floor with its own repeat/offset ---------- */

function useWindowTexture(seed: number) {
  return useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 64
    c.height = 128
    const g = c.getContext('2d')!
    g.fillStyle = '#000'
    g.fillRect(0, 0, 64, 128)
    let s = seed
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647)
    // sparse lit windows in loose clusters, most of the facade dark glass
    for (let y = 0; y < 16; y++) {
      const rowOn = r() > 0.35
      for (let x = 0; x < 8; x++) {
        const v = r()
        const lit = rowOn && v > 0.5 ? 0.45 + v * 0.55 : v > 0.82 ? 0.25 : 0.04
        g.fillStyle = `rgba(255,255,255,${lit})`
        g.fillRect(x * 8 + 2, y * 8 + 3, 4, 3)
      }
    }
    const t = new THREE.CanvasTexture(c)
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.anisotropy = 4
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [seed])
}

/* ---------- a building ---------- */

function Floor({ b, f, k, tex, blueprint }: { b: Building; f: Building['floors'][number]; k: number; tex: THREE.Texture; blueprint: boolean }) {
  const mat = useRef<THREE.MeshStandardMaterial>(null)
  const map = useMemo(() => {
    const t = tex.clone()
    t.repeat.set(Math.max(1, Math.round((b.w * f.s) / 2.6)), Math.max(1, f.h / 5.5))
    t.offset.set((k * 0.37) % 1, (k * 0.61) % 1)
    t.needsUpdate = true
    return t
  }, [tex, b.w, f.s, f.h, k])
  useFrame(() => {
    const st = cityStore.get()
    const m = mat.current
    if (!m) return
    const focus = st.sel === b.id || st.hover === b.id
    const dim = st.sel && st.sel !== b.id ? 0.25 : 1
    let glow = b.glow
    if (st.replay != null) {
      // light the windows by the commits of the week being replayed
      const wk = Math.round((new Date(SNAPSHOT).getTime() - new Date(replayDate(st.replay)).getTime()) / (7 * 864e5))
      const v = b.repo.weekly[b.repo.weekly.length - 1 - wk] || 0
      glow = Math.min(1, 0.08 + Math.log2(1 + v) / 4)
    }
    const floorHot = st.sel === b.id && st.floor === k
    const target = blueprint ? 0 : (floorHot ? 3 : 0.35 + glow * 1.15 + (focus ? 0.6 : 0)) * dim
    m.emissiveIntensity += (target - m.emissiveIntensity) * 0.12
  })
  const w = b.w * f.s,
    d = b.d * f.s
  return (
    <group position={[0, f.y + f.h / 2, 0]}>
      <mesh castShadow={false}>
        <boxGeometry args={[w, f.h - 0.06, d]} />
        <meshStandardMaterial
          ref={mat}
          color={blueprint ? '#0A1A33' : '#0B111C'}
          metalness={0.75}
          roughness={0.28}
          emissive={b.color}
          emissiveMap={map}
          emissiveIntensity={0.6}
          transparent={blueprint}
          opacity={blueprint ? 0.12 : 1}
        />
        <Edges threshold={15} color={blueprint ? '#7FD4FF' : b.color} lineWidth={blueprint ? 1.2 : 1} />
      </mesh>
      {/* storey slab: reads as a floor line from a distance */}
      <mesh position={[0, f.h / 2 - 0.03, 0]}>
        <boxGeometry args={[w + 0.12, 0.06, d + 0.12]} />
        <meshBasicMaterial color={blueprint ? '#7FD4FF' : b.color} toneMapped={false} transparent opacity={blueprint ? 0.9 : 0.75} />
      </mesh>
    </group>
  )
}

function Crane({ h }: { h: number }) {
  const jib = useRef<THREE.Group>(null)
  const light = useRef<THREE.MeshBasicMaterial>(null)
  useFrame(({ clock }) => {
    if (jib.current) jib.current.rotation.y = clock.elapsedTime * 0.25
    if (light.current) light.current.opacity = Math.sin(clock.elapsedTime * 3) > 0 ? 1 : 0.15
  })
  return (
    <group position={[0.4, h, -0.3]}>
      <mesh position={[0, 1.6, 0]}>
        <boxGeometry args={[0.16, 3.2, 0.16]} />
        <meshStandardMaterial color="#F2C46B" metalness={0.4} roughness={0.5} />
      </mesh>
      <group ref={jib} position={[0, 3.2, 0]}>
        <mesh position={[1.2, 0, 0]}>
          <boxGeometry args={[4.2, 0.12, 0.12]} />
          <meshStandardMaterial color="#F2C46B" metalness={0.4} roughness={0.5} />
        </mesh>
        <mesh position={[3.1, -0.9, 0]}>
          <boxGeometry args={[0.03, 1.8, 0.03]} />
          <meshBasicMaterial color="#C8D1DE" />
        </mesh>
      </group>
      <mesh position={[0, 3.45, 0]}>
        <sphereGeometry args={[0.11, 12, 12]} />
        <meshBasicMaterial ref={light} color="#FF3B3B" toneMapped={false} transparent />
      </mesh>
    </group>
  )
}

const TALL = new Set([...CITY.buildings].sort((a, b) => b.h - a.h).slice(0, 4).map(b => b.id))

function BuildingMesh({ b, prog, blueprint, showTags }: { b: Building; prog: MutableRefObject<number>; blueprint: boolean; showTags: boolean }) {
  const tagOn = cityStore.use(s => (s.sel ? s.sel === b.id : s.hover === b.id || (TALL.has(b.id) && s.replay == null)))
  const g = useRef<THREE.Group>(null)
  const tex = useWindowTexture(b.order * 97 + 13)
  const n = CITY.buildings.length
  useFrame(() => {
    const st = cityStore.get()
    let target: number
    if (st.replay != null) target = b.repo.created <= replayDate(st.replay) ? 1 : 0.001
    else {
      // staggered rise by creation order while the section scrolls
      const a = 0.32 + (b.order / n) * 0.36
      target = Math.max(0.001, smooth(a, a + 0.26, prog.current))
    }
    const s = g.current!.scale
    s.y += (target - s.y) * 0.14
    g.current!.visible = s.y > 0.01
  })
  const over = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    cityStore.set(s => ({ ...s, hover: b.id }))
    document.body.style.cursor = 'pointer'
  }
  const out = () => {
    cityStore.set(s => (s.hover === b.id ? { ...s, hover: null } : s))
    document.body.style.cursor = ''
  }
  const click = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    if (e.delta > 5) return
    bus.emit('city:select', b.id)
  }
  return (
    <group position={[b.x, 0.25, b.z]}>
      <group ref={g} scale={[1, 0.001, 1]} onPointerOver={over} onPointerOut={out} onClick={click}>
        {b.floors.map((f, k) => (
          <Floor key={k} b={b} f={f} k={k} tex={tex} blueprint={blueprint} />
        ))}
        {b.h > 11 && !b.crane && (
          <mesh position={[0, b.h + 1.1, 0]}>
            <cylinderGeometry args={[0.04, 0.06, 2.2, 6]} />
            <meshBasicMaterial color={b.color} toneMapped={false} />
          </mesh>
        )}
        {b.crane && <Crane h={b.h} />}
      </group>
      {showTags && tagOn && (
        <Html position={[0, b.h + (b.crane ? 4.4 : 2.8), 0]} center distanceFactor={46} zIndexRange={[2, 0]} style={{ pointerEvents: 'none' }}>
          <span className="rc-tag" style={{ ['--c' as any]: b.color }}>
            {b.repo.name}
          </span>
        </Html>
      )}
    </group>
  )
}

/* ---------- district plates, roads with data packets, the contribution boulevard ---------- */

function Plates({ blueprint, showTags: tags }: { blueprint: boolean; showTags: boolean }) {
  const showTags = cityStore.use(s => tags && !s.sel)
  return (
    <>
      {CITY.plates.map(p => (
        <group key={p.district.id} position={[p.x + p.w / 2, 0.12, p.z + p.d / 2]}>
          <mesh>
            <boxGeometry args={[p.w - 0.8, 0.24, p.d - 0.8]} />
            <meshStandardMaterial color={blueprint ? '#081830' : '#090D15'} metalness={0.5} roughness={0.6} />
            <Edges color={p.district.color} lineWidth={1.4} />
          </mesh>
          {showTags && (
            <Html position={[-(p.w - 0.8) / 2, 0.2, (p.d - 0.8) / 2]} zIndexRange={[1, 0]} style={{ pointerEvents: 'none' }}>
              <span className="rc-district" style={{ ['--c' as any]: p.district.color }}>
                {p.district.name}
              </span>
            </Html>
          )}
        </group>
      ))}
    </>
  )
}

function Packets() {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const lanes = useMemo(() => {
    const xs = new Set<number>(),
      zs = new Set<number>()
    CITY.plates.forEach(p => {
      xs.add(+(p.x - 2.5).toFixed(2))
      xs.add(+(p.x + p.w + 2.5).toFixed(2))
      zs.add(+(p.z - 2.5).toFixed(2))
      zs.add(+(p.z + p.d + 2.5).toFixed(2))
    })
    const W = CITY.bounds.w / 2 + 3,
      D = CITY.bounds.d / 2 + 3
    return [...[...xs].map(x => ({ ax: 'z' as const, c: x, a: -D, b: D })), ...[...zs].map(z => ({ ax: 'x' as const, c: z, a: -W, b: W }))]
  }, [])
  const N = 90
  const items = useMemo(
    () =>
      Array.from({ length: N }, (_, i) => ({
        lane: lanes[i % lanes.length],
        t: Math.random(),
        v: (0.03 + Math.random() * 0.05) * (Math.random() > 0.5 ? 1 : -1),
      })),
    [lanes],
  )
  const tmp = useMemo(() => new THREE.Object3D(), [])
  useEffect(() => {
    const cols = ['#5C9DFF', '#3DDC97', '#7FD4FF', '#A78BFA']
    items.forEach((_, i) => mesh.current!.setColorAt(i, new THREE.Color(cols[i % cols.length])))
    mesh.current!.instanceColor!.needsUpdate = true
  }, [items])
  useFrame((_, dt) => {
    items.forEach((p, i) => {
      p.t = (p.t + p.v * dt + 1) % 1
      const s = p.lane.a + (p.lane.b - p.lane.a) * p.t
      tmp.position.set(p.lane.ax === 'x' ? s : p.lane.c, 0.18, p.lane.ax === 'x' ? p.lane.c : s)
      tmp.scale.setScalar(1)
      tmp.updateMatrix()
      mesh.current!.setMatrixAt(i, tmp.matrix)
    })
    mesh.current!.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, N]}>
      <sphereGeometry args={[0.13, 8, 8]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  )
}

const LEVEL = ['#111925', '#1C5A3B', '#23854F', '#2DB565', '#4CF08E']

function Boulevard() {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const tmp = useMemo(() => new THREE.Object3D(), [])
  useEffect(() => {
    let dead = false
    getContrib().then(({ days }) => {
      if (dead || !mesh.current) return
      const lead = new Date(days[0].date + 'T00:00:00').getDay()
      const weeks = Math.ceil((lead + days.length) / 7)
      days.forEach((d: Day, i) => {
        const col = Math.floor((lead + i) / 7),
          row = (lead + i) % 7
        const h = 0.08 + d.level * 0.22
        tmp.position.set((col - weeks / 2) * 1.0 + 0.5, h / 2, BLVD_Z + (row - 3) * 1.0)
        tmp.scale.set(0.8, h, 0.8)
        tmp.updateMatrix()
        mesh.current!.setMatrixAt(i, tmp.matrix)
        mesh.current!.setColorAt(i, new THREE.Color(LEVEL[d.level]))
      })
      mesh.current.count = days.length
      mesh.current.instanceMatrix.needsUpdate = true
      mesh.current.instanceColor!.needsUpdate = true
    })
    return () => {
      dead = true
    }
  }, [tmp])
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, 380]} frustumCulled={false}>
      <boxGeometry args={[1, 1, 1]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  )
}

/* ---------- camera: scroll-driven intro, then free orbit and fly-to ---------- */

const K = [
  { p: [0, 50, BLVD_Z + 0.01], t: [0, 0, BLVD_Z] },
  { p: [0, 38, BLVD_Z + 34], t: [0, 2, 6] },
  { p: [-60, 40, 72], t: [0, 9, 0] },
]
const lerp3 = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t) as [number, number, number]

function Rig({ prog, open }: { prog: MutableRefObject<number>; open: boolean }) {
  const cc = useRef<CameraControls>(null)
  const idle = useRef(0)
  const { size } = useThree()
  // frame the whole city whatever the window shape: narrower screens pull back
  const far = Math.max(1, Math.min(1.9, 1.75 / (size.width / size.height)))
  useEffect(() => {
    const c = cc.current!
    c.mouseButtons.wheel = 0 // the page keeps the wheel
    c.touches.one = matchMedia('(pointer:coarse)').matches ? 0 : 64 // ACTION.TOUCH_ROTATE; phones keep one-finger scrolling
    c.minPolarAngle = 0.15
    c.maxPolarAngle = 1.38
    c.minDistance = 8
    c.maxDistance = 150
    c.smoothTime = 0.45
  }, [])
  useEffect(() => {
    const c = cc.current!
    c.enabled = open
    const offs = [
      bus.on('city:fly', (b: Building | null) => {
        idle.current = 0
        if (!b) {
          const [p, t] = [K[2].p.map(v => v * far), K[2].t]
          c.setLookAt(p[0], p[1], p[2], t[0], t[1], t[2], true)
          return
        }
        const tgt = new THREE.Vector3(b.x, b.h * 0.55, b.z)
        const dir = new THREE.Vector3().subVectors(c.camera.position, tgt).setY(0).normalize()
        const dist = (b.h * 0.9 + 16) * far
        const pos = new THREE.Vector3(tgt.x + dir.x * dist, b.h * 0.75 + 8, tgt.z + dir.z * dist)
        if (innerWidth > 820) {
          // slide the view so the building sits left of the README panel
          const right = new THREE.Vector3(dir.z, 0, -dir.x).multiplyScalar(dist * 0.24)
          tgt.add(right)
          pos.add(right)
        }
        c.setLookAt(pos.x, pos.y, pos.z, tgt.x, tgt.y, tgt.z, true)
      }),
      bus.on('city:district', (id: string) => {
        const p = CITY.plates.find(x => x.district.id === id)
        if (!p) return
        idle.current = 0
        const cx = p.x + p.w / 2,
          cz = p.z + p.d / 2
        c.setLookAt(cx - 18 * far, 22 * far, cz + 26 * far, cx, 3, cz, true)
      }),
      bus.on('city:zoom', (k: number) => c.dolly(k * 10, true)),
      bus.on('city:orbit', (a: number) => c.rotate(a, 0, true)),
    ]
    return () => offs.forEach(f => f())
  }, [open, far])
  useFrame((_, dt) => {
    const c = cc.current!
    if (!open) {
      const x = prog.current
      const t = x < 0.5 ? smooth(0, 0.5, x) : smooth(0.5, 1, x)
      const [A, B] = x < 0.5 ? [K[0], K[1]] : [K[1], K[2]]
      const k = x >= 0.5 ? 1 + (far - 1) * t : 1 // phones end a little further out
      const p = lerp3(A.p, B.p, t).map(v => v * k)
      const tg = lerp3(A.t, B.t, t)
      c.setLookAt(p[0], p[1], p[2], tg[0], tg[1], tg[2], false)
      return
    }
    // a slow drift while nobody is touching it
    const st = cityStore.get()
    idle.current += dt
    if (idle.current > 5 && !st.sel && st.replay == null) c.azimuthAngle += dt * 0.035
  })
  return <CameraControls ref={cc} makeDefault onStart={() => (idle.current = 0)} />
}

/* ---------- scene ---------- */

/** Compile every shader and draw one frame as soon as the scene mounts, so arriving at the section never hitches. */
function Warm() {
  const { gl, scene, camera, advance } = useThree()
  useEffect(() => {
    gl.compile(scene, camera)
    advance(performance.now())
  }, [gl, scene, camera, advance])
  return null
}

function CityScene({ prog, open, blueprint, active }: { prog: MutableRefObject<number>; open: boolean; blueprint: boolean; active: boolean }) {
  const [dpr, setDpr] = useState(Math.min(1.6, devicePixelRatio || 1))
  return (
    <Canvas
      frameloop={active ? 'always' : 'never'}
      dpr={dpr}
      camera={{ position: K[0].p as [number, number, number], fov: 38, near: 0.5, far: 600 }}
      gl={{ antialias: false, powerPreference: 'high-performance' }}
      style={{ touchAction: 'pan-y' }}
      onPointerMissed={() => bus.emit('city:select', null)}
    >
      <PerformanceMonitor onDecline={() => setDpr(1)} />
      <Warm />
      <color attach="background" args={[blueprint ? '#061226' : BG]} />
      <fog attach="fog" args={[blueprint ? '#061226' : BG, 70, 190]} />
      <ambientLight intensity={0.25} />
      <directionalLight position={[-30, 50, 20]} intensity={0.6} color="#9DB8F5" />
      <Grid
        position={[0, 0.001, 0]}
        args={[300, 300]}
        cellSize={1}
        cellThickness={0.5}
        cellColor={blueprint ? '#123A6A' : '#0E1522'}
        sectionSize={7.5}
        sectionThickness={1}
        sectionColor={blueprint ? '#2F7BD0' : '#1A2C4A'}
        fadeDistance={170}
        fadeStrength={1.6}
        infiniteGrid
      />
      <Plates blueprint={blueprint} showTags={open} />
      {CITY.buildings.map(b => (
        <BuildingMesh key={b.id} b={b} prog={prog} blueprint={blueprint} showTags={open} />
      ))}
      <Packets />
      <Boulevard />
      <Rig prog={prog} open={open} />
      <Environment resolution={256} frames={1}>
        <Lightformer intensity={2.5} color="#5C9DFF" position={[0, 20, -40]} scale={[120, 12, 1]} />
        <Lightformer intensity={1.5} color="#3DDC97" position={[-50, 10, 0]} rotation={[0, Math.PI / 2, 0]} scale={[80, 8, 1]} />
        <Lightformer intensity={1} color="#ffffff" position={[40, 30, 30]} scale={[40, 40, 1]} />
      </Environment>
      <EffectComposer multisampling={4}>
        <Bloom mipmapBlur intensity={blueprint ? 0.6 : 1.05} luminanceThreshold={0.42} luminanceSmoothing={0.25} radius={0.72} />
        <Vignette offset={0.28} darkness={0.75} />
      </EffectComposer>
    </Canvas>
  )
}

export default memo(CityScene)
