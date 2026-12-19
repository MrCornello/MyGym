import * as THREE from 'three'
import { easedT, posePoints, type Anim, type P } from './Figure'

// One shared WebGL renderer draws every 3D technique figure and copies the result into
// each figure's own <canvas>. That keeps iPhone Safari well under its WebGL context limit.

const K = 1 / 40 // pose units (0-100 box) to metres-ish
const SKIN = 0xc9cdd6

type Fig = { canvas: HTMLCanvasElement; anim: Anim; at?: number; visible: boolean; drawn: boolean }
const figures = new Set<Fig>()

let renderer: THREE.WebGLRenderer | null = null
let scene: THREE.Scene
let camera: THREE.PerspectiveCamera
let parts: ReturnType<typeof buildBody>
let observer: IntersectionObserver
let raf = 0
const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches

function buildBody() {
  const skin = new THREE.MeshStandardMaterial({ color: SKIN, roughness: 0.55, metalness: 0.05 })
  const iron = new THREE.MeshStandardMaterial({ color: 0x7cf29a, roughness: 0.4 })
  const unitCyl = new THREE.CylinderGeometry(1, 1, 1, 20)
  const unitSphere = new THREE.SphereGeometry(1, 24, 16)

  const limb = (r: number) => {
    const m = new THREE.Mesh(unitCyl, skin)
    scene.add(m)
    return { m, r }
  }
  const ball = (r: number, mat = skin) => {
    const m = new THREE.Mesh(unitSphere, mat)
    m.scale.setScalar(r)
    scene.add(m)
    return m
  }
  const dumbbell = () => {
    const g = new THREE.Group()
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.2, 10), iron)
    handle.rotation.z = Math.PI / 2
    g.add(handle)
    for (const x of [-0.09, 0.09]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 16), iron)
      w.rotation.z = Math.PI / 2
      w.position.x = x
      g.add(w)
    }
    scene.add(g)
    return g
  }
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color: 0x3a3f49, roughness: 0.8 }),
  )
  scene.add(box)

  return {
    torso: limb(0.13), neck: limb(0.05), shoulders: limb(0.07), hips: limb(0.1),
    upper1: limb(0.055), lower1: limb(0.045), upper2: limb(0.055), lower2: limb(0.045),
    thigh1: limb(0.085), shin1: limb(0.06), thigh2: limb(0.085), shin2: limb(0.06),
    head: ball(0.14), chest: ball(0.13), pelvis: ball(0.12),
    joints: Array.from({ length: 12 }, () => ball(0.06)),
    hands: [ball(0.045), ball(0.045)], feet: [ball(0.06), ball(0.06)],
    bells: [dumbbell(), dumbbell()], box,
  }
}

const UP = new THREE.Vector3(0, 1, 0)
function place(seg: { m: THREE.Mesh; r: number }, a: THREE.Vector3, b: THREE.Vector3) {
  const d = b.clone().sub(a)
  const len = d.length()
  seg.m.position.copy(a).addScaledVector(d, 0.5)
  seg.m.scale.set(seg.r, Math.max(len, 0.001), seg.r)
  if (len > 1e-6) seg.m.quaternion.setFromUnitVectors(UP, d.divideScalar(len))
}

function setup() {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
  renderer.setPixelRatio(1)
  scene = new THREE.Scene()
  scene.add(new THREE.HemisphereLight(0xffffff, 0x30343c, 1.5))
  const key = new THREE.DirectionalLight(0xffffff, 2)
  key.position.set(2, 3, 2.5)
  scene.add(key)
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(1.25, 48),
    new THREE.MeshStandardMaterial({ color: 0x1b1e23, roughness: 1 }),
  )
  floor.rotation.x = -Math.PI / 2
  scene.add(floor)
  camera = new THREE.PerspectiveCamera(32, 1, 0.1, 30)
  parts = buildBody()
  observer = new IntersectionObserver((entries) => {
    for (const e of entries) for (const f of figures) if (f.canvas === e.target) f.visible = e.isIntersecting
  })
}

// Aim the camera at the middle of the movement, so lying and standing figures both fill the frame
const centers = new Map<Anim, { c: THREE.Vector3; dist: number }>()
function centerOf(anim: Anim) {
  let v = centers.get(anim)
  if (!v) {
    const pts = [...Object.values(anim.a), ...Object.values(anim.b)] as P[]
    const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1])
    const mx = (Math.min(...xs) + Math.max(...xs)) / 2
    const my = (Math.min(...ys) + Math.max(...ys)) / 2
    const y = Math.max(0.45, (88 - my) * K)
    const c = anim.view === 'side' ? new THREE.Vector3(0, y, -(mx - 50) * K) : new THREE.Vector3((mx - 50) * K, y, 0)
    // Back the camera off for movements that reach far (arms overhead, lying flat)
    const extent = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) * K
    c.y -= 0.05
    v = { c, dist: Math.max(3.4, extent * 2.45) }
    centers.set(anim, v)
  }
  return v
}

// Pose point in the 0-100 box -> 3D. Side view: the figure moves in the z/y plane and
// faces +z; left and right limbs sit at +-x. Front view: the x/y plane.
function draw(f: Fig, t: number) {
  const r = renderer!
  const { anim } = f
  const p = posePoints(anim, t)
  const side = anim.view === 'side'
  const at = (q: P, off = 0, dx = 0, dy = 0) =>
    side
      ? new THREE.Vector3(off, (88 - q[1] - dy) * K, -(q[0] - 50) * K)
      : new THREE.Vector3((q[0] + dx - 50) * K, (88 - q[1] - dy) * K, 0)
  const SH = side ? 0.17 : 0
  const HP = side ? 0.09 : 0
  const neck = at(p.neck), hip = at(p.hip), head = at(p.head)
  const sh1 = side ? at(p.neck, SH) : at(p.neck, 0, -9, -2)
  const sh2 = side ? at(p.neck, -SH) : at(p.neck, 0, 9, -2)
  const hp1 = side ? at(p.hip, HP) : at(p.hip, 0, -5)
  const hp2 = side ? at(p.hip, -HP) : at(p.hip, 0, 5)
  const e1 = at(p.e1, SH), h1 = at(p.h1, SH), e2 = at(p.e2, -SH), h2 = at(p.h2, -SH)
  const k1 = at(p.k1, HP), f1 = at(p.f1, HP), k2 = at(p.k2, -HP), f2 = at(p.f2, -HP)

  place(parts.torso, neck.clone().lerp(hip, 0.15), hip)
  place(parts.neck, neck, head)
  place(parts.shoulders, sh1, sh2)
  place(parts.hips, hp1, hp2)
  place(parts.upper1, sh1, e1); place(parts.lower1, e1, h1)
  place(parts.upper2, sh2, e2); place(parts.lower2, e2, h2)
  place(parts.thigh1, hp1, k1); place(parts.shin1, k1, f1)
  place(parts.thigh2, hp2, k2); place(parts.shin2, k2, f2)
  parts.head.position.copy(head)
  parts.chest.position.copy(neck.clone().lerp(hip, 0.2))
  parts.chest.scale.set(side ? 0.2 : 0.2, 0.16, side ? 0.2 : 0.13)
  parts.pelvis.position.copy(hip)
  ;[sh1, sh2, e1, e2, hp1, hp2, k1, k2].forEach((v, i) => parts.joints[i].position.copy(v))
  for (let i = 8; i < 12; i++) parts.joints[i].visible = false
  parts.hands[0].position.copy(h1); parts.hands[1].position.copy(h2)
  parts.feet[0].position.copy(f1); parts.feet[1].position.copy(f2)
  parts.bells.forEach((b, i) => {
    b.visible = !!anim.dumbbells
    b.position.copy(i ? h2 : h1)
    b.rotation.set(0, side ? 0 : Math.PI / 2, 0)
  })
  parts.box.visible = !!anim.box
  if (anim.box) {
    const [bx, by, bw, bh] = anim.box
    parts.box.scale.set(0.7, bh * K, bw * K)
    parts.box.position.set(0, (88 - by - bh / 2) * K, -(bx + bw / 2 - 50) * K)
  }

  // Camera nearly straight on, so figures stand upright; a slight side angle keeps both limbs visible
  const a = side ? 0.12 : 0
  const dir = side ? new THREE.Vector3(Math.cos(a), 0.1, Math.sin(a)) : new THREE.Vector3(Math.sin(a), 0.1, Math.cos(a))
  const { c, dist } = centerOf(anim)
  camera.position.copy(c).addScaledVector(dir.normalize(), dist)
  camera.aspect = f.canvas.width / f.canvas.height
  camera.updateProjectionMatrix()
  camera.lookAt(c)

  const size = r.getSize(new THREE.Vector2())
  if (size.x !== f.canvas.width || size.y !== f.canvas.height) r.setSize(f.canvas.width, f.canvas.height, false)
  r.render(scene, camera)
  const ctx = f.canvas.getContext('2d')!
  ctx.clearRect(0, 0, f.canvas.width, f.canvas.height)
  ctx.drawImage(r.domElement, 0, 0)
  f.drawn = true
}

function loop(now: number) {
  for (const f of figures) {
    if (!f.visible) continue
    if ((still || f.at !== undefined) && f.drawn) continue
    draw(f, f.at ?? (still ? 0.5 : easedT(now, f.anim)))
  }
  raf = figures.size ? requestAnimationFrame(loop) : 0
}

export function register(canvas: HTMLCanvasElement, anim: Anim, at?: number): () => void {
  if (!renderer) setup()
  const f: Fig = { canvas, anim, at, visible: true, drawn: false }
  figures.add(f)
  observer.observe(canvas)
  if (!raf) raf = requestAnimationFrame(loop)
  return () => {
    figures.delete(f)
    observer.unobserve(canvas)
  }
}
