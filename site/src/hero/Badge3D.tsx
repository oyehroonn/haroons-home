import * as THREE from 'three'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, extend, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { BallCollider, CuboidCollider, Physics, RigidBody, useRopeJoint, useSphericalJoint, type RapierRigidBody } from '@react-three/rapier'
import { Environment, Html, Lightformer } from '@react-three/drei'
import { MeshLineGeometry, MeshLineMaterial } from 'meshline'
import { H as TEX_H, QR_BOX, W as TEX_W, badgeQr, makeBadgeTextures, makeBandTexture, qrModuleColour, type BadgeSpec } from './textures'
import { track } from '../lib/analytics'

extend({ MeshLineGeometry, MeshLineMaterial })
declare module '@react-three/fiber' {
  interface ThreeElements {
    meshLineGeometry: any
    meshLineMaterial: any
  }
}

const CW = 1.6,
  CH = 2.25

// how fast the page is scrolling, shared with every card so a scroll gives the lanyard a nudge
const scrollPush = { v: 0 }
if (typeof window !== 'undefined') {
  let lastY = window.scrollY
  addEventListener(
    'scroll',
    () => {
      scrollPush.v += (window.scrollY - lastY) * 0.002
      lastY = window.scrollY
    },
    { passive: true },
  )
}

/** The QR on the back, raised off the card as a field of small iridescent blocks. They rise when the card turns. */
function QrBlocks({ shown }: { shown: boolean }) {
  const mesh = useRef<THREE.InstancedMesh>(null!)
  const rise = useRef(0)
  const { count, dark } = badgeQr()
  const cells = useMemo(() => {
    const quiet = 4
    const cellPx = QR_BOX.size / (count + quiet * 2)
    const list: { x: number; y: number; colour: THREE.Color }[] = []
    for (let row = 0; row < count; row++)
      for (let col = 0; col < count; col++) {
        if (!dark[row][col]) continue
        const px = QR_BOX.x + (quiet + col + 0.5) * cellPx
        const py = QR_BOX.y + (quiet + row + 0.5) * cellPx
        list.push({ x: (px / TEX_W - 0.5) * CW, y: (0.5 - py / TEX_H) * CH, colour: new THREE.Color(qrModuleColour(row, col, count)) })
      }
    return { list, size: (cellPx / TEX_W) * CW * 0.86 }
  }, [count, dark])
  const dummy = useMemo(() => new THREE.Object3D(), [])
  useEffect(() => {
    cells.list.forEach((cell, i) => mesh.current.setColorAt(i, cell.colour))
    mesh.current.instanceColor!.needsUpdate = true
  }, [cells])
  useFrame((_, delta) => {
    const target = shown ? 1 : 0
    if (Math.abs(rise.current - target) < 0.002) return
    rise.current += (target - rise.current) * Math.min(1, delta * 6)
    const height = 0.03 * rise.current + 0.001
    cells.list.forEach((cell, i) => {
      dummy.position.set(cell.x, cell.y, height / 2)
      dummy.scale.set(1, 1, height / 0.03)
      dummy.updateMatrix()
      mesh.current.setMatrixAt(i, dummy.matrix)
    })
    mesh.current.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, cells.list.length]} frustumCulled={false}>
      <boxGeometry args={[cells.size, cells.size, 0.03]} />
      <meshPhysicalMaterial metalness={0.55} roughness={0.28} clearcoat={1} clearcoatRoughness={0.15} iridescence={0.7} iridescenceIOR={1.4} iridescenceThicknessRange={[150, 500]} />
    </instancedMesh>
  )
}

function useCardGeometry() {
  return useMemo(() => {
    const r = 0.13,
      w = CW,
      h = CH
    const s = new THREE.Shape()
    s.moveTo(-w / 2 + r, -h / 2)
    s.lineTo(w / 2 - r, -h / 2)
    s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r)
    s.lineTo(w / 2, h / 2 - r)
    s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2)
    s.lineTo(-w / 2 + r, h / 2)
    s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r)
    s.lineTo(-w / 2, -h / 2 + r)
    s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2)
    const body = new THREE.ExtrudeGeometry(s, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 3, curveSegments: 16 })
    body.translate(0, 0, -0.011)
    const face = new THREE.ShapeGeometry(s, 16)
    // ShapeGeometry UVs are in shape units; remap to 0..1 so the canvas texture fills the face
    const uv = face.attributes.uv as THREE.BufferAttribute
    const pos = face.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + w / 2) / w, (pos.getY(i) + h / 2) / h)
    return { body, face }
  }, [])
}

function Band({ spec, anchor, start }: { spec: BadgeSpec; anchor: [number, number, number]; start: number }) {
  const band = useRef<any>(null)
  const fixed = useRef<RapierRigidBody>(null!)
  const j1 = useRef<RapierRigidBody>(null!)
  const j2 = useRef<RapierRigidBody>(null!)
  const j3 = useRef<RapierRigidBody>(null!)
  const card = useRef<RapierRigidBody>(null!)
  const vec = useMemo(() => new THREE.Vector3(), [])
  const ang = useMemo(() => new THREE.Vector3(), [])
  const dir = useMemo(() => new THREE.Vector3(), [])
  const lerped = useRef<THREE.Vector3[]>([])
  const seg = { type: 'dynamic' as const, canSleep: true, colliders: false as const, angularDamping: 3, linearDamping: 3 }
  const { width, height } = useThree(s => s.size)
  const [curve] = useState(() => new THREE.CatmullRomCurve3([new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]))
  const [dragged, drag] = useState<false | THREE.Vector3>(false)
  const [hovered, hover] = useState(false)
  const flip = useRef({ target: 0, down: null as null | { x: number; y: number; t: number } })
  const [showingBack, setShowingBack] = useState(false)
  const [flippedOnce, setFlippedOnce] = useState(false)
  const tex = useMemo(() => makeBadgeTextures(spec), [spec])
  const bandTex = useMemo(() => makeBandTexture(spec.band), [spec.band])
  const { body, face } = useCardGeometry()

  useRopeJoint(fixed, j1, [[0, 0, 0], [0, 0, 0], 0.9])
  useRopeJoint(j1, j2, [[0, 0, 0], [0, 0, 0], 0.9])
  useRopeJoint(j2, j3, [[0, 0, 0], [0, 0, 0], 0.9])
  useSphericalJoint(j3, card, [[0, 0, 0], [0, CH / 2 + 0.34, 0]])

  useEffect(() => {
    if (!hovered) return
    document.body.style.cursor = dragged ? 'grabbing' : 'grab'
    return () => {
      document.body.style.cursor = 'auto'
    }
  }, [hovered, dragged])

  useFrame((state, delta) => {
    if (!card.current || !fixed.current) return
    if (dragged) {
      vec.set(state.pointer.x, state.pointer.y, 0.5).unproject(state.camera)
      dir.copy(vec).sub(state.camera.position).normalize()
      vec.add(dir.multiplyScalar(state.camera.position.length()))
      ;[card, j1, j2, j3, fixed].forEach(r => r.current?.wakeUp())
      card.current.setNextKinematicTranslation({ x: vec.x - dragged.x, y: vec.y - dragged.y, z: vec.z - dragged.z })
    }
    // smooth the two middle joints so an over-pulled rope doesn't jitter
    ;[j1, j2].forEach((ref, i) => {
      const t = ref.current.translation()
      if (!lerped.current[i]) lerped.current[i] = new THREE.Vector3(t.x, t.y, t.z)
      const d = Math.max(0.1, Math.min(1, lerped.current[i].distanceTo(t as any)))
      lerped.current[i].lerp(t as any, Math.min(1, delta * (10 + d * 40)))
    })
    curve.points[0].copy(j3.current.translation() as any)
    curve.points[1].copy(lerped.current[1])
    curve.points[2].copy(lerped.current[0])
    curve.points[3].copy(fixed.current.translation() as any)
    band.current.geometry.setPoints(curve.getPoints(40))
    // steer the card's yaw toward its target face (front = 0, back = π)
    ang.copy(card.current.angvel() as any)
    const q = card.current.rotation()
    const yaw = Math.atan2(2 * (q.w * q.y + q.x * q.z), 1 - 2 * (q.y * q.y + q.x * q.x))
    const err = Math.atan2(Math.sin(yaw - flip.current.target), Math.cos(yaw - flip.current.target))
    card.current.setAngvel({ x: ang.x, y: ang.y - Math.sin(err / 2) * 0.3, z: ang.z }, true)
    // scrolling the page swings the card sideways, as if the whole thing were on your chest
    if (Math.abs(scrollPush.v) > 0.001 && !dragged) {
      card.current.applyImpulse({ x: Math.max(-0.5, Math.min(0.5, scrollPush.v)) * (start > 0 ? -1 : 1), y: 0, z: 0 }, true)
      scrollPush.v *= 0.5
    }
  })

  curve.curveType = 'chordal'

  const down = (e: ThreeEvent<PointerEvent>) => {
    ;(e.target as any).setPointerCapture(e.pointerId)
    drag(new THREE.Vector3().copy(e.point).sub(vec.copy(card.current.translation() as any)))
    flip.current.down = { x: e.nativeEvent.clientX, y: e.nativeEvent.clientY, t: performance.now() }
  }
  const up = (e: ThreeEvent<PointerEvent>) => {
    ;(e.target as any).releasePointerCapture(e.pointerId)
    drag(false)
    const d = flip.current.down
    flip.current.down = null
    if (d && Math.hypot(e.nativeEvent.clientX - d.x, e.nativeEvent.clientY - d.y) < 6 && performance.now() - d.t < 450) {
      flip.current.target = flip.current.target === 0 ? Math.PI : 0
      setShowingBack(flip.current.target !== 0)
      setFlippedOnce(true)
      const a = card.current.angvel()
      card.current.setAngvel({ x: a.x, y: a.y + 7, z: a.z }, true)
      track('badge_flip', { card: spec.id })
    }
  }

  return (
    <>
      <group position={anchor}>
        <RigidBody ref={fixed} {...seg} type="fixed" />
        <RigidBody position={[start * 0.45, 0, 0]} ref={j1} {...seg}>
          <BallCollider args={[0.1]} />
        </RigidBody>
        <RigidBody position={[start * 0.9, 0, 0]} ref={j2} {...seg}>
          <BallCollider args={[0.1]} />
        </RigidBody>
        <RigidBody position={[start * 1.35, 0, 0]} ref={j3} {...seg}>
          <BallCollider args={[0.1]} />
        </RigidBody>
        <RigidBody position={[start * 1.8, 0, 0]} ref={card} {...seg} type={dragged ? 'kinematicPosition' : 'dynamic'}>
          <CuboidCollider args={[CW / 2, CH / 2, 0.012]} />
          <group onPointerOver={() => hover(true)} onPointerOut={() => hover(false)} onPointerDown={down} onPointerUp={up}>
            <mesh geometry={body}>
              <meshPhysicalMaterial color={spec.kind === 'staff' ? '#cfe1f5' : '#3a404c'} metalness={0.35} roughness={0.3} clearcoat={1} clearcoatRoughness={0.1} />
            </mesh>
            <mesh geometry={face} position={[0, 0, 0.0156]}>
              <meshPhysicalMaterial map={tex.front} clearcoat={1} clearcoatRoughness={0.12} roughness={0.38} metalness={0.05} iridescence={0.55} iridescenceIOR={1.35} iridescenceThicknessRange={[200, 600]} />
            </mesh>
            <mesh geometry={face} position={[0, 0, -0.0156]} rotation={[0, Math.PI, 0]}>
              <meshPhysicalMaterial map={tex.back} clearcoat={1} clearcoatRoughness={0.2} roughness={0.45} />
            </mesh>
            {spec.kind === 'staff' && (
              <group position={[0, 0, -0.0156]} rotation={[0, Math.PI, 0]}>
                <QrBlocks shown={showingBack} />
              </group>
            )}
            <Html position={[0, -CH / 2 - 0.3, 0]} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
              <span className={'badge-tag' + (flippedOnce || dragged ? ' gone' : '')}>
                <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                  <path d="M18 2v5h-5M6 22v-5h5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {spec.kind === 'staff' ? 'flip me' : 'visitor rules'}
              </span>
            </Html>
            {/* swivel clip */}
            <mesh position={[0, CH / 2 + 0.06, 0]}>
              <boxGeometry args={[0.34, 0.2, 0.045]} />
              <meshStandardMaterial color="#d6dbe3" metalness={1} roughness={0.22} />
            </mesh>
            <mesh position={[0, CH / 2 + 0.22, 0]}>
              <cylinderGeometry args={[0.03, 0.03, 0.16, 16]} />
              <meshStandardMaterial color="#c7ccd5" metalness={1} roughness={0.25} />
            </mesh>
            <mesh position={[0, CH / 2 + 0.34, 0]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.075, 0.02, 14, 32]} />
              <meshStandardMaterial color="#e3e7ee" metalness={1} roughness={0.18} />
            </mesh>
          </group>
        </RigidBody>
      </group>
      <mesh ref={band}>
        <meshLineGeometry />
        <meshLineMaterial color="white" depthTest={false} resolution={[width, height]} useMap map={bandTex} repeat={[-3.2, 1]} lineWidth={0.55} />
      </mesh>
    </>
  )
}

export default function Badge3D({ cards, active = true }: { cards: BadgeSpec[]; active?: boolean }) {
  return (
    <Canvas frameloop={active ? 'always' : 'never'} camera={{ position: [0, 0, 13], fov: 21 }} dpr={[1, 2]} gl={{ alpha: true, antialias: true }} style={{ touchAction: 'pan-y' }}>
      <ambientLight intensity={Math.PI * 0.55} />
      <Physics interpolate gravity={[0, -40, 0]} timeStep={1 / 60}>
        {cards.map((c, i) => (
          <Band key={c.id + (c.given || '')} spec={c} anchor={cards.length === 1 ? [-0.1, 4.2, 0] : i === 0 ? [-0.95, 4.2, 0] : [0.95, 4.2, -0.3]} start={i === 0 ? 1 : -1} />
        ))}
      </Physics>
      <Environment blur={0.75} resolution={256}>
        <Lightformer intensity={2} color="white" position={[0, -1, 5]} rotation={[0, 0, Math.PI / 3]} scale={[100, 0.1, 1]} />
        <Lightformer intensity={3} color="white" position={[-1, -1, 1]} rotation={[0, 0, Math.PI / 3]} scale={[100, 0.1, 1]} />
        <Lightformer intensity={3} color="white" position={[1, 1, 1]} rotation={[0, 0, Math.PI / 3]} scale={[100, 0.1, 1]} />
        <Lightformer intensity={10} color="white" position={[-10, 0, 14]} rotation={[0, Math.PI / 2, Math.PI / 3]} scale={[100, 10, 1]} />
      </Environment>
    </Canvas>
  )
}
