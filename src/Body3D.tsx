import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'

// Stylised 3D mannequin. Units: about 1.85 tall, y up, the figure faces +z.
type V = [number, number, number]
type Region = { pos: V; scale: V }
const pair = (x: number, y: number, z: number, scale: V): Region[] => [
  { pos: [x, y, z], scale },
  { pos: [-x, y, z], scale },
]

const MUSCLES: Record<string, Region[]> = {
  chest: pair(0.1, 1.42, 0.115, [0.11, 0.08, 0.06]),
  abdominals: [{ pos: [0, 1.15, 0.1], scale: [0.09, 0.15, 0.04] }],
  shoulders: pair(0.3, 1.5, 0, [0.085, 0.085, 0.085]),
  biceps: pair(0.36, 1.32, 0.035, [0.05, 0.11, 0.045]),
  triceps: pair(0.36, 1.32, -0.035, [0.05, 0.11, 0.045]),
  forearms: pair(0.38, 1.02, 0, [0.05, 0.13, 0.05]),
  traps: [{ pos: [0, 1.55, -0.06], scale: [0.16, 0.06, 0.06] }],
  lats: pair(0.14, 1.3, -0.08, [0.09, 0.15, 0.06]),
  'middle back': [{ pos: [0, 1.38, -0.12], scale: [0.07, 0.08, 0.04] }],
  'lower back': [{ pos: [0, 1.1, -0.1], scale: [0.08, 0.08, 0.04] }],
  glutes: pair(0.09, 0.92, -0.09, [0.1, 0.09, 0.07]),
  quadriceps: pair(0.12, 0.7, 0.045, [0.075, 0.17, 0.05]),
  hamstrings: pair(0.12, 0.7, -0.045, [0.07, 0.17, 0.05]),
  adductors: pair(0.055, 0.74, 0, [0.035, 0.12, 0.05]),
  abductors: pair(0.2, 0.9, 0, [0.04, 0.07, 0.06]),
  calves: pair(0.12, 0.28, -0.035, [0.055, 0.12, 0.05]),
}

const COLOR = { body: 0x30333b, idle: 0x464a55, primary: 0xe9585a, secondary: 0x8a4446 }

function buildFigure(primary: string[], secondary: string[]) {
  const g = new THREE.Group()
  const skin = new THREE.MeshStandardMaterial({ color: COLOR.body, roughness: 0.7 })
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, pos: V, scale: V = [1, 1, 1]) => {
    const m = new THREE.Mesh(geo, mat)
    m.position.set(...pos)
    m.scale.set(...scale)
    g.add(m)
  }
  const sphere = new THREE.SphereGeometry(1, 32, 20)
  const limb = (r: number, len: number) => new THREE.CapsuleGeometry(r, len, 8, 16)

  // Base body
  add(sphere, skin, [0, 1.72, 0], [0.11, 0.13, 0.115]) // head
  add(limb(0.05, 0.08), skin, [0, 1.59, 0]) // neck
  add(sphere, skin, [0, 1.4, 0], [0.27, 0.2, 0.135]) // chest
  add(sphere, skin, [0, 1.16, 0], [0.19, 0.2, 0.12]) // waist
  add(sphere, skin, [0, 0.96, 0], [0.22, 0.14, 0.13]) // pelvis
  for (const s of [1, -1]) {
    add(limb(0.05, 0.24), skin, [0.36 * s, 1.32, 0]) // upper arm
    add(limb(0.042, 0.24), skin, [0.38 * s, 1.02, 0]) // forearm
    add(sphere, skin, [0.385 * s, 0.84, 0], [0.04, 0.055, 0.025]) // hand
    add(limb(0.08, 0.34), skin, [0.12 * s, 0.7, 0]) // thigh
    add(limb(0.055, 0.34), skin, [0.12 * s, 0.28, 0]) // shin
    add(sphere, skin, [0.12 * s, 0.03, 0.04], [0.05, 0.03, 0.1]) // foot
  }

  // Muscle segments
  const mats = {
    idle: new THREE.MeshStandardMaterial({ color: COLOR.idle, roughness: 0.55 }),
    primary: new THREE.MeshStandardMaterial({ color: COLOR.primary, roughness: 0.45, emissive: 0x3a0d0e }),
    secondary: new THREE.MeshStandardMaterial({ color: COLOR.secondary, roughness: 0.5 }),
  }
  for (const [name, regions] of Object.entries(MUSCLES)) {
    const mat = primary.includes(name) ? mats.primary : secondary.includes(name) ? mats.secondary : mats.idle
    for (const r of regions) add(sphere, mat, r.pos, r.scale)
  }
  g.position.y = -0.93
  return g
}

export default function Body3D({ primary, secondary }: { primary: string[]; secondary: string[] }) {
  const box = useRef<HTMLDivElement>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const el = box.current
    if (!el) return
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    } catch {
      setFailed(true)
      return
    }
    const w = el.clientWidth
    const h = Math.round(w * 1.1)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(w, h)
    el.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(30, w / h, 0.1, 20)
    camera.position.set(0, 0.05, 4)
    scene.add(new THREE.HemisphereLight(0xffffff, 0x222233, 1.6))
    const key = new THREE.DirectionalLight(0xffffff, 2.2)
    key.position.set(1.5, 2, 3)
    scene.add(key)
    const rim = new THREE.DirectionalLight(0x99aaff, 1.2)
    rim.position.set(-2, 1, -3)
    scene.add(rim)

    const figure = buildFigure(primary, secondary)
    scene.add(figure)

    // Drag to rotate; slow auto-rotate when idle
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let angle = 0
    let dragging = false
    let lastX = 0
    let idleSince = performance.now()
    const canvas = renderer.domElement
    canvas.style.touchAction = 'pan-y'
    const down = (e: PointerEvent) => { dragging = true; lastX = e.clientX; canvas.setPointerCapture(e.pointerId) }
    const move = (e: PointerEvent) => {
      if (!dragging) return
      angle += (e.clientX - lastX) * 0.012
      lastX = e.clientX
    }
    const up = () => { dragging = false; idleSince = performance.now() }
    canvas.addEventListener('pointerdown', down)
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerup', up)
    canvas.addEventListener('pointercancel', up)

    let raf = 0
    let last = performance.now()
    const loop = (now: number) => {
      const dt = (now - last) / 1000
      last = now
      if (!dragging && !still && now - idleSince > 1500) angle += dt * 0.6
      figure.rotation.y = angle
      renderer.render(scene, camera)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(raf)
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', up)
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose()
          ;(o.material as THREE.Material).dispose()
        }
      })
      renderer.dispose()
      canvas.remove()
    }
  }, [primary, secondary])

  if (failed) return <p className="muted small">3D kan ikke vises på denne enhed.</p>
  return <div ref={box} className="body3d" aria-label="3D-model af kroppen. Træk for at dreje." role="img" />
}
