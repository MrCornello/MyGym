import { useEffect, useState } from 'react'
import data from './data/exercises.json'

export type GroupId = 'bryst-triceps' | 'ryg-biceps' | 'skuldre-ben'
export const GROUPS: GroupId[] = ['bryst-triceps', 'ryg-biceps', 'skuldre-ben']
const NAMES: Record<string, string> = {
  'bryst-triceps': 'Bryst & triceps', 'ryg-biceps': 'Ryg & biceps', 'skuldre-ben': 'Skuldre & ben',
  // Day names from the first version, kept so old history still reads well
  bryst: 'Bryst', ryg: 'Ryg', ben: 'Ben', skuldre: 'Skuldre', arme: 'Arme', core: 'Core',
}
export const GROUP_NAME = new Proxy(NAMES, { get: (t, k: string) => t[k] ?? k }) as Record<string, string>

export type Exercise = {
  id: string; name: string; nameDa: string; animation: string; equipment: string; level: string
  primary: string[]; secondary: string[]; instructions: string[]; note?: string
}
export type Planned = { id: string; dose: string }
export const EXERCISES = data.exercises as Record<string, Exercise>
export const PLAN = data.groups as Record<GroupId, { strength: Planned[]; stretch: Planned[] }>

export const SETS_PER_EXERCISE = 3
export type SetLog = { reps: string; weight: string; done: boolean }
export type Active = {
  group: GroupId
  startedAt: number
  phase: 'warmup' | 'workout'
  warmupDone: string[]
  log: Record<string, SetLog[]>
}
export type Completed = { group: string; startedAt: number; finishedAt: number; log: Record<string, SetLog[]> }
export type State = { nextGroup: number; active: Active | null; history: Completed[] }

const KEY = 'mygym-v1'
const empty: State = { nextGroup: 0, active: null, history: [] }

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return empty
    const s: State = { ...empty, ...JSON.parse(raw) }
    // Drop data from an older day plan that no longer exists
    if (!(s.nextGroup >= 0 && s.nextGroup < GROUPS.length)) s.nextGroup = 0
    if (s.active && !GROUPS.includes(s.active.group)) s.active = null
    return s
  } catch {
    return empty
  }
}

export function useStore() {
  const [state, setState] = useState<State>(load)
  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(state))
  }, [state])
  useEffect(() => {
    // Ask the browser not to evict our data (best effort)
    navigator.storage?.persist?.().catch(() => {})
  }, [])
  return [state, setState] as const
}

export function newActive(group: GroupId): Active {
  const log: Record<string, SetLog[]> = {}
  for (const p of PLAN[group].strength) {
    log[p.id] = Array.from({ length: SETS_PER_EXERCISE }, () => ({ reps: '', weight: '', done: false }))
  }
  return { group, startedAt: Date.now(), phase: 'warmup', warmupDone: [], log }
}

const dayKey = (ms: number) => {
  const d = new Date(ms)
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
}

// Consecutive days with a completed workout, counting back from today (or yesterday)
export function streak(history: Completed[]): number {
  const days = new Set(history.map((h) => dayKey(h.finishedAt)))
  const d = new Date()
  if (!days.has(dayKey(d.getTime()))) d.setDate(d.getDate() - 1)
  let n = 0
  while (days.has(dayKey(d.getTime()))) {
    n++
    d.setDate(d.getDate() - 1)
  }
  return n
}

export const trainedToday = (history: Completed[]) =>
  history.some((h) => dayKey(h.finishedAt) === dayKey(Date.now()))

// Seconds to hold, if the dose is time-based ("30 sek", "30 sek pr. side")
export function holdSeconds(dose: string): number | null {
  const m = dose.match(/^(\d+)\s*sek/)
  return m ? Number(m[1]) : null
}
