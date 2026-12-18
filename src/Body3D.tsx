import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'

// Stylised anatomical 3D figure. Units: about 1.85 tall, y up, the figure faces +z.
type V = [number, number, number]
type Blob = { pos: V; scale: V; rot?: V }
// Mirror a blob to both sides of the body (rotation y/z flips sign on the left)
const pair = (pos: V, scale: V, rot: V = [0, 0, 0]): Blob[] => [
  { pos, scale, rot },
  { pos: [-pos[0], pos[1], pos[2]], scale, rot: [rot[0], -rot[1], -rot[2]] },
]

// Muscle names match free-exercise-db; serratus and tibialis are never highlighted
const MUSCLES: Record<string, Blob[]> = {
  chest: [...pair([0.1, 1.43, 0.118], [0.105, 0.072, 0.042], [0, 0, 0.18])],
  shoulders: [
    ...pair([0.262, 1.49, 0.045], [0.052, 0.082, 0.05], [0, 0, 0.25]),
    ...pair([0.295, 1.475, 0], [0.05, 0.088, 0.062], [0, 0, 0.2]),
    ...pair([0.262, 1.49, -0.045], [0.052, 0.082, 0.05], [0, 0, 0.25]),
  ],
  abdominals: [
    ...[1.27, 1.19, 1.11].flatMap((y) => pair([0.036, y, 0.098], [0.032, 0.035, 0.022])),
    { pos: [0, 1.03, 0.108], scale: [0.065, 0.04, 0.022] },
    ...pair([0.13, 1.13, 0.068], [0.042, 0.095, 0.038], [0, 0.6, 0]),
  ],
  serratus: [...pair([0.168, 1.3, 0.07], [0.03, 0.06, 0.03], [0, 0.7, 0])],
  biceps: [...pair([0.302, 1.35, 0.034], [0.04, 0.1, 0.038])],
  triceps: [...pair([0.302, 1.36, -0.034], [0.045, 0.11, 0.042])],
  forearms: [
    ...pair([0.323, 1.1, 0.016], [0.038, 0.09, 0.036]),
    ...pair([0.328, 1.08, -0.016], [0.034, 0.08, 0.034]),
  ],
  neck: [...pair([0.03, 1.615, 0.03], [0.018, 0.058, 0.02], [0.3, 0, 0.35])],
  traps: [
    { pos: [0, 1.56, -0.06], scale: [0.13, 0.05, 0.05] },
    { pos: [0, 1.42, -0.112], scale: [0.06, 0.12, 0.03] },
  ],
  'middle back': [...pair([0.075, 1.4, -0.122], [0.04, 0.06, 0.026], [0, 0, 0.3])],
  lats: [...pair([0.145, 1.3, -0.095], [0.075, 0.15, 0.04], [0, -0.4, 0.25])],
  'lower back': [...pair([0.042, 1.12, -0.096], [0.03, 0.1, 0.03])],
  glutes: [...pair([0.08, 0.92, -0.092], [0.09, 0.085, 0.06])],
  abductors: [...pair([0.17, 0.9, 0.02], [0.035, 0.06, 0.04])],
  quadriceps: [
    ...pair([0.1, 0.72, 0.066], [0.045, 0.17, 0.035]),
    ...pair([0.15, 0.7, 0.03], [0.04, 0.16, 0.045]),
    ...pair([0.07, 0.6, 0.052], [0.04, 0.075, 0.035]),
  ],
  adductors: [...pair([0.05, 0.76, 0.02], [0.033, 0.12, 0.045])],
  hamstrings: [
    ...pair([0.078, 0.7, -0.052], [0.04, 0.16, 0.04]),
    ...pair([0.132, 0.7, -0.046], [0.04, 0.15, 0.04]),
  ],
  calves: [
    ...pair([0.09, 0.36, -0.036], [0.035, 0.09, 0.035]),
    ...pair([0.135, 0.37, -0.032], [0.032, 0.085, 0.032]),
    ...pair([0.113, 0.24, -0.03], [0.035, 0.06, 0.03]),
  ],
  tibialis: [...pair([0.122, 0.32, 0.042], [0.024, 0.12, 0.024])],
}

const COLOR = { body: 0x2b2e35, idle: 0x4a4f5b, primary: 0xe9585a, secondary: 0x8a4446 }

function buildFigure(primary: string[], secondary: string[]) {
  const g = new THREE.Group()
  const skin = new THREE.MeshStandardMaterial({ color: COLOR.body, roughness: 0.75 })
  const sphere = new THREE.SphereGeometry(1, 40, 28)
  const place = (geo: THREE.BufferGeometry, mat: THREE.Material, pos: V, scale: V = [1, 1, 1], rot: V = [0, 0, 0]) => {
    const m = new THREE.Mesh(geo, mat)
    m.position.set(...pos)
    m.scale.set(...scale)
    m.rotation.set(...rot)
    g.add(m)
  }
  // Tapered limb segment between two points
  const seg = (a: V, b: V, r1: number, r2: number) => {
    const va = new THREE.Vector3(...a)
    const vb = new THREE.Vector3(...b)
    const geo = new THREE.CylinderGeometry(r2, r1, va.distanceTo(vb), 28)
    const m = new THREE.Mesh(geo, skin)
    m.position.copy(va.clone().add(vb).multiplyScalar(0.5))
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), vb.clone().sub(va).normalize())
    g.add(m)
  }

  // Torso: lathe profile (radius, height), flattened front-to-back
  const profile: [number, number][] = [
    [0.0, 0.86], [0.15, 0.87], [0.19, 0.93], [0.2, 0.99], [0.185, 1.06], [0.165, 1.14], [0.17, 1.22],
    [0.2, 1.32], [0.228, 1.42], [0.235, 1.49], [0.2, 1.545], [0.1, 1.58], [0.0, 1.585],
  ]
  const torso = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 48)
  place(torso, skin, [0, 0, 0], [1, 1, 0.6])

  place(sphere, skin, [0, 1.73, 0.005], [0.098, 0.122, 0.11]) // head
  seg([0, 1.56, 0], [0, 1.66, 0.005], 0.062, 0.05) // neck
  for (const s of [1, -1]) {
    place(sphere, skin, [0.28 * s, 1.48, 0], [0.06, 0.06, 0.06]) // shoulder joint
    seg([0.29 * s, 1.5, 0], [0.31 * s, 1.21, 0], 0.052, 0.042) // upper arm
    place(sphere, skin, [0.312 * s, 1.205, 0], [0.042, 0.042, 0.042]) // elbow
    seg([0.312 * s, 1.205, 0], [0.33 * s, 0.94, 0.01], 0.042, 0.03) // forearm
    place(sphere, skin, [0.333 * s, 0.88, 0.012], [0.03, 0.06, 0.018]) // hand
    place(sphere, skin, [0.1 * s, 0.9, 0], [0.095, 0.08, 0.092]) // hip
    seg([0.1 * s, 0.92, 0], [0.11 * s, 0.5, 0], 0.092, 0.058) // thigh
    place(sphere, skin, [0.11 * s, 0.49, 0.005], [0.057, 0.057, 0.057]) // knee
    seg([0.11 * s, 0.49, 0], [0.115 * s, 0.08, 0], 0.056, 0.036) // shin
    place(sphere, skin, [0.115 * s, 0.04, 0.045], [0.045, 0.035, 0.1]) // foot
  }

  const mats = {
    idle: new THREE.MeshStandardMaterial({ color: COLOR.idle, roughness: 0.55 }),
    primary: new THREE.MeshStandardMaterial({ color: COLOR.primary, roughness: 0.45, emissive: 0x3a0d0e }),
    secondary: new THREE.MeshStandardMaterial({ color: COLOR.secondary, roughness: 0.5 }),
  }
  for (const [name, blobs] of Object.entries(MUSCLES)) {
    const mat = primary.includes(name) ? mats.primary : secondary.includes(name) ? mats.secondary : mats.idle
    for (const b of blobs) place(sphere, mat, b.pos, b.scale, b.rot)
  }
  g.position.y = -0.93
  return g
}

type Shape = { heightCm: number; weightKg: number; build: 'slim' | 'medium' | 'broad' } | null

// Body proportions from height, weight and build (1 = the default figure, about 178 cm and 72 kg)
function proportions(shape: Shape) {
  if (!shape) return { tall: 1, wide: 1 }
  const tall = Math.min(1.2, Math.max(0.8, shape.heightCm / 178))
  const bmi = shape.weightKg / (shape.heightCm / 100) ** 2
  const build = { slim: 0.94, medium: 1, broad: 1.07 }[shape.build]
  const wide = Math.min(1.3, Math.max(0.85, Math.sqrt(bmi / 22.5))) * build
  return { tall, wide }
}

export default function Body3D({ primary, secondary, shape }: { primary: string[]; secondary: string[]; shape: Shape }) {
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
    const { tall, wide } = proportions(shape)
    figure.scale.set(wide, tall, wide)
    figure.position.y *= tall
    camera.position.z = 4 * Math.max(1, tall)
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
  }, [primary, secondary, shape?.heightCm, shape?.weightKg, shape?.build])

  if (failed) return <p className="muted small">3D kan ikke vises på denne enhed.</p>
  return <div ref={box} className="body3d" aria-label="3D-model af kroppen. Træk for at dreje." role="img" />
}
