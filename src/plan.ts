import { EXERCISES, PLAN, type Active, type GroupId, type Planned, type SetLog } from './store'

export type Level = 'beginner' | 'intermediate' | 'experienced'
export type Goal = 'muscle' | 'strength' | 'endurance'
export type Build = 'slim' | 'medium' | 'broad'
export type Side = 'left' | 'right' | 'both'
export type Profile = {
  level: Level
  goal: Goal
  heightCm: number
  weightKg: number
  build: Build
  injuries: string[]
  mild?: string[] // injuries that only hurt under heavy load
  sides?: Record<string, Side> // for paired joints; missing means both sides
  weightLog: { date: number; kg: number }[]
}

export const LEVEL_NAME: Record<Level, string> = { beginner: 'Begynder', intermediate: 'Øvet', experienced: 'Erfaren' }
export const GOAL_NAME: Record<Goal, string> = { muscle: 'Muskelmasse', strength: 'Styrke', endurance: 'Udholdenhed' }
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
// Easier variants for beginners
const EASIER: Record<string, string> = { 'Decline_Push-Up': 'Incline_Push-Up' }

const SETS: Record<Level, number> = { beginner: 2, intermediate: 3, experienced: 4 }
const REPS: Record<Goal, string> = { muscle: '8-12', strength: '5-8', endurance: '15-20' }
const HOLD: Record<Level, string> = { beginner: '20-30 sek', intermediate: '30-45 sek', experienced: '45-60 sek' }
export const REST: Record<Goal, string> = { muscle: '60-90 sek', strength: '2-3 min', endurance: '30-45 sek' }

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
function oneSided(id: string, p: Profile, severe: string[]): Planned['light'] | null {
  const limb = UNILATERAL[id]
  const ache = loads(id, p.injuries)
  if (!limb || !ache.length) return null
  const sides = new Set(ache.map((j) => ((limb === 'arm' ? ARM : LEG).includes(j) ? p.sides?.[j] ?? 'both' : 'both')))
  if (sides.size !== 1 || sides.has('both')) return null
  const sore = [...sides][0] as 'left' | 'right'
  const ok = sore === 'left' ? 'højre' : 'venstre'
  const part = limb === 'arm' ? 'arm' : 'ben'
  return ache.some((j) => severe.includes(j))
    ? `Kun ${ok} ${part}: spring ${SIDE_NAME[sore].toLowerCase()} side over (${joints(ache)}).`
    : `${SIDE_NAME[sore]} ${part}: let belastning (${joints(ache)}). ${ok[0].toUpperCase() + ok.slice(1)} ${part}: normal.`
}

function dose(id: string, base: string, p: Profile): string {
  if (/^\d+(-\d+)? sek/.test(base)) return HOLD[p.level]
  // Rep ranges by goal only make sense where load can be adjusted (dumbbells)
  if (EXERCISES[id].equipment !== 'dumbbell' || !/^\d/.test(base) || / x /.test(base)) return base
  const suffix = base.replace(/^[\d-]+/, '') // e.g. " pr. arm"
  return REPS[p.goal] + suffix
}

export function resolveDay(group: GroupId, p: Profile | null): DayPlan {
  const base = PLAN[group]
  if (!p) return { strength: base.strength, stretch: base.stretch, sets: 3, rest: null, changes: [] }

  const changes: string[] = []
  sidesOf = p.sides ?? {}
  const mild = p.mild ?? []
  const severe = p.injuries.filter((j) => !mild.includes(j))
  const used = new Set<string>()
  const strength: Planned[] = []
  for (const item of base.strength) {
    let id = item.id
    const taken = (x: string) => used.has(x) || base.strength.some((b) => b.id === x)
    if (p.level === 'beginner' && EASIER[id] && !taken(EASIER[id])) id = EASIER[id]
    const side = oneSided(id, p, severe)
    if (side) {
      changes.push(`${EXERCISES[id].nameDa}: ${side}`)
      used.add(id)
      strength.push({ id, dose: dose(id, item.dose, p), light: side })
      continue
    }
    const hurt = loads(id, severe)
    if (hurt.length) {
      const sub = (SUBS[id] ?? []).find((s) => !loads(s, severe).length && !used.has(s) && !base.strength.some((b) => b.id === s))
      if (sub) {
        changes.push(`${EXERCISES[id].nameDa} → ${EXERCISES[sub].nameDa} (${joints(hurt)})`)
        id = sub
      } else {
        changes.push(`${EXERCISES[id].nameDa} sprunget over (${joints(hurt)})`)
        continue
      }
    }
    let ache = loads(id, p.injuries)
    let light: string | undefined
    if (ache.length) {
      // Only hurts under heavy load: keep the exercise, but lighter
      // Prefer a lighter variant, else a gentler substitute, else keep it with light load
      // (only when the movement itself loads the area, not just the grip on a dumbbell)
      const direct = (STRESS[id] ?? []).some((j) => p.injuries.includes(j))
      const lighter = direct ? [LIGHTER[id], ...(SUBS[id] ?? [])].find((x) => x && !taken(x) && !loads(x, severe).length) : undefined
      if (lighter) {
        changes.push(`${EXERCISES[id].nameDa} → ${EXERCISES[lighter].nameDa}, lettere (${joints(ache)})`)
        id = lighter
        ache = loads(id, p.injuries)
      } else {
        changes.push(`${EXERCISES[id].nameDa}: let belastning (${joints(ache)})`)
      }
      if (ache.length) light = `Let belastning for ${joints(ache)}. Stop hvis det gør ondt.`
    }
    if (used.has(id)) continue // never list the same exercise twice
    used.add(id)
    let d = dose(id, id === item.id ? item.dose : EXERCISES[id].dose, p)
    if (light && EXERCISES[id].equipment === 'dumbbell' && /^\d/.test(d)) d = d.replace(/^[\d-]+/, '15-20')
    strength.push({ id, dose: d, ...(light ? { light } : {}) })
  }
  // Stretching is light, so only areas that always hurt remove a stretch
  const stretch: Planned[] = []
  for (const s of base.stretch) {
    const side = oneSided(s.id, p, severe)
    if (side) {
      stretch.push({ ...s, light: side })
      continue
    }
    const hurt = loads(s.id, severe)
    if (hurt.length) changes.push(`${EXERCISES[s.id].nameDa} sprunget over (${joints(hurt)})`)
    else stretch.push(s)
  }
  return { strength, stretch, sets: SETS[p.level], rest: REST[p.goal], changes }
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
