import { EXERCISES, PLAN, type Active, type GroupId, type Planned, type SetLog } from './store'

export type Build = 'slim' | 'medium' | 'broad'
export type Side = 'left' | 'right' | 'both'
export type Profile = {
  heightCm: number
  weightKg: number
  build: Build
  injuries: string[] // areas that hurt under load
  sides?: Record<string, Side> // for paired joints; missing means both sides
  weightLog: { date: number; kg: number }[]
}

export const BUILD_NAME: Record<Build, string> = { slim: 'Slank', medium: 'Mellem', broad: 'Bred' }
export const INJURY_NAME: Record<string, string> = {
  skulder: 'Skulder', albue: 'Albue', haandled: 'Håndled', nakke: 'Nakke',
  laend: 'Lænd', hofte: 'Hofte', knae: 'Knæ', ankel: 'Ankel/fod',
}

export const SIDE_NAME: Record<Side, string> = { left: 'Venstre', right: 'Højre', both: 'Begge' }
const ARM = ['skulder', 'albue', 'haandled']
const LEG = ['hofte', 'knae', 'ankel']
export const PAIRED = [...ARM, ...LEG]
// Exercises that work one arm or leg at a time
const UNILATERAL: Record<string, 'arm' | 'leg'> = {
  'One-Arm_Dumbbell_Row': 'arm', Single_Leg_Glute_Bridge: 'leg', Triceps_Stretch: 'arm',
  Standing_Hip_Flexors: 'leg', Shoulder_Stretch: 'arm',
}

// Joints each exercise loads noticeably. General guidance, not a medical assessment.
const STRESS: Record<string, string[]> = {
  Pushups: ['skulder', 'albue', 'haandled'],
  'Push-Up_Wide': ['skulder', 'albue', 'haandled'],
  'Decline_Push-Up': ['skulder', 'albue', 'haandled'],
  'Incline_Push-Up': ['skulder', 'albue', 'haandled'],
  Bench_Dips: ['skulder', 'albue', 'haandled'],
  Standing_Dumbbell_Triceps_Extension: ['skulder', 'albue'],
  Plank: ['skulder'],
  'Bent_Over_Two-Dumbbell_Row': ['laend'],
  'One-Arm_Dumbbell_Row': ['albue'],
  Superman: ['laend'],
  Dumbbell_Bicep_Curl: ['albue', 'haandled'],
  Hammer_Curls: ['albue', 'haandled'],
  Bodyweight_Squat: ['knae', 'hofte'],
  Dumbbell_Lunges: ['knae', 'hofte', 'ankel'],
  'Stiff-Legged_Dumbbell_Deadlift': ['laend', 'hofte'],
  Standing_Dumbbell_Press: ['skulder', 'albue'],
  Side_Lateral_Raise: ['skulder'],
  Crunches: ['nakke'],
  Butt_Lift_Bridge: [],
  Single_Leg_Glute_Bridge: ['hofte'],
  Dumbbell_Shrug: ['nakke'],
  Dead_Bug: [],
  Dumbbell_Floor_Press: ['skulder', 'albue'],
  Isometric_Chest_Squeezes: [],
  // Stretches
  Dynamic_Chest_Stretch: ['skulder'],
  Elbows_Back: ['skulder'],
  Triceps_Stretch: ['skulder'],
  Cat_Stretch: ['haandled', 'knae'],
  Upper_Back_Stretch: [],
  Standing_Biceps_Stretch: ['skulder'],
  Arm_Circles: ['skulder'],
  Standing_Hip_Flexors: ['knae', 'hofte'],
  Seated_Floor_Hamstring_Stretch: ['laend'],
}

// Gentler replacements, tried in order, when an exercise loads an injured joint
const CHEST_SUBS = ['Dumbbell_Floor_Press', 'Isometric_Chest_Squeezes']
const SUBS: Record<string, string[]> = {
  Pushups: CHEST_SUBS,
  'Push-Up_Wide': CHEST_SUBS,
  'Decline_Push-Up': CHEST_SUBS,
  'Incline_Push-Up': CHEST_SUBS,
  Bench_Dips: ['Dumbbell_Floor_Press'],
  Bodyweight_Squat: ['Butt_Lift_Bridge'],
  Dumbbell_Lunges: ['Single_Leg_Glute_Bridge', 'Butt_Lift_Bridge'],
  Crunches: ['Dead_Bug'],
  Plank: ['Dead_Bug'],
  Standing_Dumbbell_Press: ['Dumbbell_Shrug'],
  'Bent_Over_Two-Dumbbell_Row': ['One-Arm_Dumbbell_Row'],
}
// Easier variants, since the plan is for beginners
const EASIER: Record<string, string> = { 'Decline_Push-Up': 'Incline_Push-Up' }

// Everyone starts as a beginner: few sets, moderate reps, light weights
const SETS = 2
const HOLD = '20-30 sek'
const DUMBBELL_REPS = '10-15'
export const REST = '60-90 sek'

export type DayPlan = {
  strength: Planned[]
  stretch: Planned[]
  sets: number
  rest: string | null
  changes: string[] // human-readable list of what was swapped or skipped
}

// Holding dumbbells also loads the wrists
const stressOf = (id: string) => {
  const s = STRESS[id] ?? []
  return EXERCISES[id]?.equipment === 'dumbbell' && !s.includes('haandled') ? [...s, 'haandled'] : s
}
const loads = (id: string, injuries: string[]) => stressOf(id).filter((j) => injuries.includes(j))
// Lighter variants used when an area only hurts under heavy load
const LIGHTER: Record<string, string> = {
  Pushups: 'Incline_Push-Up', 'Push-Up_Wide': 'Incline_Push-Up', 'Decline_Push-Up': 'Incline_Push-Up',
}
let sidesOf: Record<string, Side> = {}
const joints = (js: string[]) =>
  js.map((j) => {
    const side = sidesOf[j]
    return (side && side !== 'both' ? SIDE_NAME[side].toLowerCase() + ' ' : '') + INJURY_NAME[j].toLowerCase()
  }).join(', ')

// For one-arm or one-leg exercises: if every sore joint is on the same side, train
// the healthy side normally and only adjust the sore side
function oneSided(id: string, injuries: string[]): string | null {
  const limb = UNILATERAL[id]
  const ache = loads(id, injuries)
  if (!limb || !ache.length) return null
  const sides = new Set(ache.map((j) => ((limb === 'arm' ? ARM : LEG).includes(j) ? sidesOf[j] ?? 'both' : 'both')))
  if (sides.size !== 1 || sides.has('both')) return null
  const sore = [...sides][0] as 'left' | 'right'
  const ok = sore === 'left' ? 'Højre' : 'Venstre'
  const part = limb === 'arm' ? 'arm' : 'ben'
  return `${SIDE_NAME[sore]} ${part}: let belastning (${joints(ache)}). ${ok} ${part}: normal.`
}

function dose(id: string, base: string): string {
  if (/^\d+(-\d+)? sek/.test(base)) return HOLD
  // Dumbbell work: a range that suits light weights
  if (EXERCISES[id].equipment !== 'dumbbell' || !/^\d/.test(base) || / x /.test(base)) return base
  return DUMBBELL_REPS + base.replace(/^[\d-]+/, '')
}

export function resolveDay(group: GroupId, p: Profile | null): DayPlan {
  const base = PLAN[group]
  const changes: string[] = []
  const injuries = p?.injuries ?? []
  sidesOf = p?.sides ?? {}
  const used = new Set<string>()
  const taken = (x: string) => used.has(x) || base.strength.some((b) => b.id === x)
  const strength: Planned[] = []

  for (const item of base.strength) {
    let id = item.id
    if (EASIER[id] && !taken(EASIER[id])) id = EASIER[id]
    let light: string | undefined
    const side = oneSided(id, injuries)
    if (side) {
      light = side
      changes.push(`${EXERCISES[id].nameDa}: ${side}`)
    } else if (loads(id, injuries).length) {
      // Sore area: use a lighter variant or gentler exercise if the movement itself loads it
      const direct = (STRESS[id] ?? []).some((j) => injuries.includes(j))
      const lighter = direct ? [LIGHTER[id], ...(SUBS[id] ?? [])].find((x) => x && !taken(x)) : undefined
      const before = id
      if (lighter) id = lighter
      const ache = loads(id, injuries)
      changes.push(lighter
        ? `${EXERCISES[before].nameDa} → ${EXERCISES[id].nameDa} (${joints(loads(before, injuries))})`
        : `${EXERCISES[id].nameDa}: let belastning (${joints(ache)})`)
      if (ache.length) light = `Let belastning for ${joints(ache)}. Stop hvis det gør ondt.`
    }
    if (used.has(id)) continue // never list the same exercise twice
    used.add(id)
    strength.push({ id, dose: dose(id, id === item.id ? item.dose : EXERCISES[id].dose), ...(light ? { light } : {}) })
  }
  // Stretches are gentle, so they stay; one-sided ones get a note
  const stretch = base.stretch.map((s) => {
    const side = oneSided(s.id, injuries)
    return side ? { ...s, light: side } : s
  })
  return { strength, stretch, sets: SETS, rest: p ? REST : null, changes }
}

export function newActive(group: GroupId, p: Profile | null): Active {
  const day = resolveDay(group, p)
  const log: Record<string, SetLog[]> = {}
  for (const x of day.strength) {
    log[x.id] = Array.from({ length: day.sets }, () => ({ reps: '', weight: '', done: false }))
  }
  return {
    group, startedAt: Date.now(), phase: 'warmup', warmupDone: [],
    strength: day.strength, stretch: day.stretch, rest: day.rest, changes: day.changes, log,
  }
}
