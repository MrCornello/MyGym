import { useEffect, useRef, useState } from 'react'

// Stick-figure technique animations. Each pose lists joint points in a 100x100 box
// (y grows downward, floor at y=88). 'front' poses get shoulder/hip width added.
export type P = [number, number]
export type Pose = {
  head: P; neck: P; hip: P
  e1: P; h1: P; e2: P; h2: P
  k1: P; f1: P; k2: P; f2: P
}
// box: a bench or step drawn under the figure, as [x, y, width, height]
export type Anim = { view: 'side' | 'front'; a: Pose; b: Pose; dumbbells?: boolean; period?: number; box?: [number, number, number, number] }

const shift = (p: Pose, dx: number, dy: number, keepFeet = false): Pose => {
  const out = {} as Pose
  for (const k of Object.keys(p) as (keyof Pose)[]) {
    const feet = keepFeet && (k === 'f1' || k === 'f2')
    out[k] = feet ? p[k] : [p[k][0] + dx, p[k][1] + dy]
  }
  return out
}

// Standing, side view (facing left) and front view
const S: Pose = {
  head: [50, 18], neck: [50, 26], hip: [50, 52],
  e1: [50, 39], h1: [50, 51], e2: [50, 39], h2: [50, 51],
  k1: [50, 70], f1: [50, 88], k2: [50, 70], f2: [50, 88],
}
const F: Pose = {
  head: [50, 16], neck: [50, 26], hip: [50, 52],
  e1: [38, 40], h1: [37, 52], e2: [62, 40], h2: [63, 52],
  k1: [45, 70], f1: [44, 88], k2: [55, 70], f2: [56, 88],
}
const both = (p: Pose, e: P, h: P): Pose => ({ ...p, e1: e, h1: h, e2: e, h2: h })
const arms = (p: Pose, e1: P, h1: P, e2: P, h2: P): Pose => ({ ...p, e1, h1, e2, h2 })

const pushUp: Pose = {
  head: [23, 60], neck: [30, 63], hip: [54, 73],
  e1: [30, 75], h1: [30, 88], e2: [30, 75], h2: [30, 88],
  k1: [71, 81], f1: [88, 88], k2: [71, 81], f2: [88, 88],
}
const pushDown: Pose = {
  head: [22, 79], neck: [30, 80], hip: [54, 83],
  e1: [41, 81], h1: [30, 88], e2: [41, 81], h2: [30, 88],
  k1: [71, 86], f1: [88, 88], k2: [71, 86], f2: [88, 88],
}
const bent: Pose = {
  head: [28, 31], neck: [35, 36], hip: [56, 52],
  e1: [35, 49], h1: [35, 61], e2: [35, 49], h2: [35, 61],
  k1: [58, 70], f1: [53, 88], k2: [58, 70], f2: [53, 88],
}
const lying: Pose = {
  head: [18, 84], neck: [26, 86], hip: [52, 86],
  e1: [20, 79], h1: [17, 83], e2: [20, 79], h2: [17, 83],
  k1: [64, 70], f1: [75, 88], k2: [64, 70], f2: [75, 88],
}
const prone: Pose = {
  head: [22, 84], neck: [30, 86], hip: [56, 86],
  e1: [18, 86], h1: [6, 86], e2: [18, 86], h2: [6, 86],
  k1: [72, 86], f1: [88, 86], k2: [72, 86], f2: [88, 86],
}
const allFours: Pose = {
  head: [23, 62], neck: [30, 64], hip: [62, 66],
  e1: [29, 76], h1: [28, 88], e2: [29, 76], h2: [28, 88],
  k1: [62, 86], f1: [82, 88], k2: [62, 86], f2: [82, 88],
}
const seated: Pose = {
  head: [60, 52], neck: [60, 60], hip: [60, 86],
  e1: [56, 72], h1: [52, 83], e2: [56, 72], h2: [52, 83],
  k1: [42, 86], f1: [24, 86], k2: [42, 86], f2: [24, 86],
}
const lungeDown: Pose = {
  head: [50, 36], neck: [50, 44], hip: [50, 70],
  e1: [50, 57], h1: [50, 69], e2: [50, 57], h2: [50, 69],
  k1: [34, 70], f1: [34, 88], k2: [56, 86], f2: [72, 86],
}

export const ANIMS: Record<string, Anim> = {
  pushup: { view: 'side', a: pushUp, b: pushDown },
  inclinePushup: {
    view: 'side', box: [12, 62, 24, 27],
    a: { head: [26, 36], neck: [32, 40], hip: [55, 60], e1: [30, 51], h1: [28, 62], e2: [30, 51], h2: [28, 62], k1: [72, 74], f1: [88, 88], k2: [72, 74], f2: [88, 88] },
    b: { head: [23, 52], neck: [30, 55], hip: [54, 69], e1: [40, 54], h1: [28, 62], e2: [40, 54], h2: [28, 62], k1: [71, 78], f1: [88, 88], k2: [71, 78], f2: [88, 88] },
  },
  row: { view: 'side', dumbbells: true, a: bent, b: both(bent, [47, 32], [46, 44]) },
  shrug: { view: 'front', dumbbells: true, a: F, b: { ...F, neck: [50, 23], head: [50, 14], e1: [38, 36], h1: [37, 48], e2: [62, 36], h2: [63, 48] } },
  superman: {
    view: 'side', a: prone,
    b: { ...prone, head: [22, 79], neck: [30, 82], e1: [18, 78], h1: [7, 74], e2: [18, 78], h2: [7, 74], k1: [72, 84], f1: [87, 79], k2: [72, 84], f2: [87, 79] },
  },
  squat: {
    view: 'side',
    a: both(S, [40, 34], [30, 36]),
    b: { head: [45, 37], neck: [48, 44], hip: [62, 66], e1: [36, 48], h1: [26, 50], e2: [36, 48], h2: [26, 50], k1: [44, 70], f1: [50, 88], k2: [44, 70], f2: [50, 88] },
  },
  lunge: { view: 'side', dumbbells: true, a: S, b: lungeDown },
  hinge: {
    view: 'side', dumbbells: true, a: S,
    b: { head: [29, 42], neck: [36, 44], hip: [60, 54], e1: [36, 57], h1: [36, 69], e2: [36, 57], h2: [36, 69], k1: [56, 71], f1: [52, 88], k2: [56, 71], f2: [52, 88] },
  },
  calf: { view: 'side', dumbbells: true, a: S, b: { ...shift(S, 0, -4, true), f1: [48, 87], f2: [48, 87] } },
  press: {
    view: 'front', dumbbells: true,
    a: arms(F, [34, 36], [36, 24], [66, 36], [64, 24]),
    b: arms(F, [37, 15], [39, 3], [63, 15], [61, 3]),
  },
  lateral: { view: 'front', dumbbells: true, a: F, b: arms(F, [29, 29], [17, 30], [71, 29], [83, 30]) },
  frontRaise: { view: 'side', dumbbells: true, a: S, b: both(S, [38, 28], [26, 28]) },
  uprightRow: { view: 'front', dumbbells: true, a: arms(F, [42, 40], [47, 52], [58, 40], [53, 52]), b: arms(F, [32, 26], [46, 32], [68, 26], [54, 32]) },
  curl: { view: 'side', dumbbells: true, a: S, b: both(S, [50, 39], [42, 31]) },
  dip: {
    view: 'side',
    a: { head: [52, 27], neck: [56, 34], hip: [56, 60], e1: [62, 47], h1: [64, 60], e2: [62, 47], h2: [64, 60], k1: [38, 66], f1: [22, 88], k2: [38, 66], f2: [22, 88] },
    b: { head: [52, 39], neck: [56, 46], hip: [56, 72], e1: [68, 52], h1: [64, 60], e2: [68, 52], h2: [64, 60], k1: [38, 76], f1: [22, 88], k2: [38, 76], f2: [22, 88] },
  },
  tricepsExt: { view: 'side', dumbbells: true, a: both(S, [52, 12], [50, 1]), b: both(S, [52, 12], [60, 21]) },
  plank: {
    view: 'side', period: 4000,
    a: { head: [23, 72], neck: [30, 74], hip: [55, 80], e1: [30, 88], h1: [18, 88], e2: [30, 88], h2: [18, 88], k1: [71, 84], f1: [88, 88], k2: [71, 84], f2: [88, 88] },
    b: { head: [23, 72], neck: [30, 74], hip: [55, 79], e1: [30, 88], h1: [18, 88], e2: [30, 88], h2: [18, 88], k1: [71, 84], f1: [88, 88], k2: [71, 84], f2: [88, 88] },
  },
  crunch: { view: 'side', a: lying, b: { ...lying, neck: [32, 79], head: [26, 74], e1: [27, 72], h1: [24, 76], e2: [27, 72], h2: [24, 76] } },
  deadbug: {
    view: 'side',
    a: { ...lying, e1: [28, 74], h1: [30, 62], e2: [28, 74], h2: [30, 62], k1: [52, 68], f1: [66, 68], k2: [52, 68], f2: [66, 68] },
    b: { ...lying, e1: [16, 82], h1: [4, 84], e2: [28, 74], h2: [30, 62], k1: [68, 83], f1: [86, 84], k2: [52, 68], f2: [66, 68] },
  },
  twist: {
    view: 'front',
    a: { head: [50, 46], neck: [50, 54], hip: [50, 80], e1: [42, 64], h1: [36, 72], e2: [50, 66], h2: [38, 72], k1: [42, 68], f1: [38, 86], k2: [58, 68], f2: [62, 86] },
    b: { head: [50, 46], neck: [50, 54], hip: [50, 80], e1: [50, 66], h1: [62, 72], e2: [58, 64], h2: [64, 72], k1: [42, 68], f1: [38, 86], k2: [58, 68], f2: [62, 86] },
  },
  // Stretches
  chestOpen: { view: 'front', a: arms(F, [44, 30], [50, 32], [56, 30], [50, 32]), b: arms(F, [29, 29], [17, 30], [71, 29], [83, 30]) },
  bridge: {
    view: 'side',
    a: { ...lying, e1: [34, 87], h1: [44, 88], e2: [34, 87], h2: [44, 88] },
    b: { ...lying, hip: [50, 75], e1: [34, 87], h1: [44, 88], e2: [34, 87], h2: [44, 88], k1: [66, 68], f1: [75, 88], k2: [66, 68], f2: [75, 88] },
  },
  floorPress: {
    view: 'side', dumbbells: true,
    a: { ...lying, e1: [36, 86], h1: [36, 76], e2: [36, 86], h2: [36, 76] },
    b: { ...lying, e1: [30, 74], h1: [30, 62], e2: [30, 74], h2: [30, 62] },
  },
  squeeze: { view: 'front', period: 3000, a: arms(F, [36, 38], [48, 32], [64, 38], [52, 32]), b: arms(F, [38, 38], [49, 32], [62, 38], [51, 32]) },
  bicepsStretch: { view: 'side', period: 4000, a: both(S, [55, 38], [59, 50]), b: both(S, [57, 37], [66, 46]) },
  elbowsBack: { view: 'side', period: 4000, a: both(S, [56, 40], [52, 50]), b: both(S, [61, 38], [53, 50]) },
  crossArm: { view: 'front', period: 4000, a: arms(F, [50, 34], [62, 32], [62, 42], [54, 35]), b: arms(F, [52, 33], [65, 31], [63, 41], [57, 34]) },
  cat: { view: 'side', a: { ...allFours, head: [25, 70], neck: [30, 62] }, b: { ...allFours, head: [22, 58], neck: [30, 66] } },
  child: {
    view: 'side', period: 4500, a: allFours,
    b: { head: [38, 86], neck: [45, 84], hip: [70, 82], e1: [33, 87], h1: [21, 88], e2: [33, 87], h2: [21, 88], k1: [54, 88], f1: [72, 88], k2: [54, 88], f2: [72, 88] },
  },
  reachForward: { view: 'side', period: 4000, a: S, b: { ...both(S, [38, 29], [26, 31]), head: [47, 22] } },
  hamstring: { view: 'side', period: 4500, a: seated, b: { ...seated, neck: [40, 72], head: [33, 72], e1: [30, 78], h1: [22, 84], e2: [30, 78], h2: [22, 84] } },
  calfWall: {
    view: 'side', period: 4500,
    a: { head: [31, 29], neck: [36, 34], hip: [48, 56], e1: [28, 38], h1: [22, 32], e2: [28, 38], h2: [22, 32], k1: [40, 72], f1: [38, 88], k2: [58, 72], f2: [66, 88] },
    b: { head: [28, 31], neck: [33, 36], hip: [46, 58], e1: [27, 40], h1: [22, 33], e2: [27, 40], h2: [22, 33], k1: [38, 73], f1: [38, 88], k2: [57, 73], f2: [66, 88] },
  },
  armCircles: { view: 'front', period: 1500, a: arms(F, [29, 27], [17, 25], [71, 27], [83, 25]), b: arms(F, [29, 30], [17, 34], [71, 30], [83, 34]) },
  overhead: { view: 'front', period: 4000, a: F, b: arms(F, [42, 14], [49, 3], [58, 14], [51, 3]) },
  tricepsStretch: { view: 'front', period: 4000, a: arms(F, [44, 12], [52, 22], [58, 20], [46, 13]), b: arms(F, [45, 11], [55, 23], [59, 19], [47, 12]) },
  forearm: { view: 'side', period: 4000, a: allFours, b: { ...shift(allFours, 5, 2), h1: [28, 88], h2: [28, 88], k1: [62, 86], f1: [82, 88], k2: [62, 86], f2: [82, 88] } },
  wrist: { view: 'side', period: 1200, a: both(S, [50, 39], [40, 38]), b: both(S, [50, 39], [40, 34]) },
  sideBend: { view: 'front', period: 4000, a: arms(F, [44, 16], [50, 10], [62, 40], [56, 52]), b: { ...arms(F, [37, 19], [43, 11], [60, 40], [56, 52]), neck: [46, 27], head: [43, 18] } },
  kneesChest: { view: 'side', period: 4000, a: lying, b: { ...lying, k1: [42, 70], f1: [54, 74], k2: [42, 70], f2: [54, 74], e1: [34, 80], h1: [44, 76], e2: [34, 80], h2: [44, 76] } },
}

export const lerp = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]

export const ANIMATION_NAMES = Object.keys(ANIMS)

export function posePoints(anim: Anim, t: number): Pose {
  const p = {} as Pose
  for (const k of Object.keys(anim.a) as (keyof Pose)[]) p[k] = lerp(anim.a[k], anim.b[k], t)
  return p
}
export const easedT = (now: number, anim: Anim) => (1 - Math.cos((now / (anim.period ?? 2400)) * 2 * Math.PI)) / 2

// 3D figure, drawn by one shared WebGL engine (loaded on demand). Falls back to the flat figure.
export function Figure({ animation, size = 160, at }: { animation: string; size?: number; at?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [flat, setFlat] = useState(false)
  useEffect(() => {
    let unregister: (() => void) | undefined
    let dead = false
    import('./figure3d')
      .then((m) => {
        if (dead || !ref.current) return
        unregister = m.register(ref.current, ANIMS[animation] ?? ANIMS.overhead, at)
      })
      .catch(() => setFlat(true))
    return () => {
      dead = true
      unregister?.()
    }
  }, [animation, at])
  if (flat) return <StickFigure animation={animation} size={size} at={at} />
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  return (
    <canvas ref={ref} width={Math.round(size * dpr)} height={Math.round(size * 0.96 * dpr)}
      style={{ width: size, height: size * 0.96 }} className="figure" role="img" aria-label="Teknikanimation" />
  )
}

export function StickFigure({ animation, size = 160, at }: { animation: string; size?: number; at?: number }) {
  const anim = ANIMS[animation] ?? ANIMS.overhead
  const [t, setT] = useState(at ?? 0)
  useEffect(() => {
    if (at !== undefined || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let raf = 0
    const period = anim.period ?? 2400
    const tick = (now: number) => {
      setT((1 - Math.cos((now / period) * 2 * Math.PI)) / 2)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [anim, at])

  const p = {} as Pose
  for (const k of Object.keys(anim.a) as (keyof Pose)[]) p[k] = lerp(anim.a[k], anim.b[k], t)
  const front = anim.view === 'front'
  const sh1: P = front ? [p.neck[0] - 9, p.neck[1] + 2] : p.neck
  const sh2: P = front ? [p.neck[0] + 9, p.neck[1] + 2] : p.neck
  const hp1: P = front ? [p.hip[0] - 5, p.hip[1]] : p.hip
  const hp2: P = front ? [p.hip[0] + 5, p.hip[1]] : p.hip
  const line = (a: P, b: P, cls: string) => <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} className={cls} />
  const back = front ? 'limb' : 'limb back'

  return (
    <svg viewBox="0 0 100 96" width={size} height={size * 0.96} className="figure" role="img" aria-label="Teknikanimation">
      <line x1="0" y1="89.5" x2="100" y2="89.5" className="floor" />
      {anim.box && <rect x={anim.box[0]} y={anim.box[1]} width={anim.box[2]} height={anim.box[3]} rx="1.5" className="box" />}
      {line(sh2, p.e2, back)}{line(p.e2, p.h2, back)}
      {line(hp2, p.k2, back)}{line(p.k2, p.f2, back)}
      {front && line(sh1, sh2, 'limb')}
      {front && line(hp1, hp2, 'limb')}
      {line(p.neck, p.hip, 'limb torso')}
      {line(hp1, p.k1, 'limb')}{line(p.k1, p.f1, 'limb')}
      {line(sh1, p.e1, 'limb')}{line(p.e1, p.h1, 'limb')}
      <circle cx={p.head[0]} cy={p.head[1]} r="6" className="head" />
      {anim.dumbbells && [p.h1, p.h2].map((h, i) => (
        <rect key={i} x={h[0] - 4} y={h[1] - 1.5} width="8" height="3" rx="1" className="db" />
      ))}
    </svg>
  )
}
