import { EXERCISES, PLAN, type Active, type GroupId, type Planned, type SetLog } from './store'

export type Level = 'beginner' | 'intermediate' | 'experienced'
export type Goal = 'muscle' | 'strength' | 'endurance'
export type Build = 'slim' | 'medium' | 'broad'
export type Profile = {
  level: Level
  goal: Goal
  heightCm: number
  weightKg: number
  build: Build
  injuries: string[]
  weightLog: { date: number; kg: number }[]
}

export const LEVEL_NAME: Record<Level, string> = { beginner: 'Begynder', intermediate: 'Øvet', experienced: 'Erfaren' }
export const GOAL_NAME: Record<Goal, string> = { muscle: 'Muskelmasse', strength: 'Styrke', endurance: 'Udholdenhed' }
export const BUILD_NAME: Record<Build, string> = { slim: 'Slank', medium: 'Mellem', broad: 'Bred' }
export const INJURY_NAME: Record<string, string> = {
  skulder: 'Skulder', albue: 'Albue', haandled: 'Håndled', nakke: 'Nakke',
  laend: 'Lænd', hofte: 'Hofte', knae: 'Knæ', ankel: 'Ankel/fod',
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

const loads = (id: string, injuries: string[]) => (STRESS[id] ?? []).filter((j) => injuries.includes(j))
const joints = (js: string[]) => js.map((j) => INJURY_NAME[j].toLowerCase()).join(', ')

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
  const used = new Set<string>()
  const strength: Planned[] = []
  for (const item of base.strength) {
    let id = item.id
    if (p.level === 'beginner' && EASIER[id]) id = EASIER[id]
    const hurt = loads(id, p.injuries)
    if (hurt.length) {
      const sub = (SUBS[id] ?? []).find((s) => !loads(s, p.injuries).length && !used.has(s) && !base.strength.some((b) => b.id === s))
      if (sub) {
        changes.push(`${EXERCISES[id].nameDa} → ${EXERCISES[sub].nameDa} (${joints(hurt)})`)
        id = sub
      } else {
        changes.push(`${EXERCISES[id].nameDa} sprunget over (${joints(hurt)})`)
        continue
      }
    }
    used.add(id)
    strength.push({ id, dose: dose(id, id === item.id ? item.dose : EXERCISES[id].dose, p) })
  }
  const stretch = base.stretch.filter((s) => {
    const hurt = loads(s.id, p.injuries)
    if (hurt.length) changes.push(`${EXERCISES[s.id].nameDa} sprunget over (${joints(hurt)})`)
    return !hurt.length
  })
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
