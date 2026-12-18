import { createContext, useContext, useEffect, useState } from 'react'
import { Figure } from './Figure'
import { MuscleMap } from './MuscleMap'
import { ProfileForm, ProfileSummary } from './ProfileForm'
import { newActive, resolveDay, type Profile } from './plan'
import {
  EXERCISES, GROUPS, GROUP_NAME, holdSeconds, streak, trainedToday, useStore,
  type Active, type Planned, type SetLog,
} from './store'

const ProfileCtx = createContext<Profile | null>(null)

export default function App() {
  const [state, setState] = useStore()
  const { active } = state
  const [screen, setScreen] = useState<'home' | 'session' | 'profile'>(
    active ? 'session' : state.profile ? 'home' : 'profile',
  )

  const update = (fn: (a: Active) => Active) =>
    setState((s) => (s.active ? { ...s, active: fn(s.active) } : s))

  const start = () => {
    if (!state.active) setState((s) => ({ ...s, active: newActive(GROUPS[s.nextGroup], s.profile) }))
    setScreen('session')
  }
  const cancel = () => {
    if (!confirm('Afbryd træningen? Den tæller ikke med.')) return
    setState((s) => ({ ...s, active: null }))
    setScreen('home')
  }
  const finish = () => {
    setState((s) => {
      if (!s.active) return s
      const idx = GROUPS.indexOf(s.active.group)
      return {
        ...s,
        nextGroup: (idx + 1) % GROUPS.length,
        active: null,
        history: [...s.history, { group: s.active.group, startedAt: s.active.startedAt, finishedAt: Date.now(), log: s.active.log }],
      }
    })
    setScreen('home')
  }

  let view
  if (screen === 'profile') {
    view = (
      <ProfileForm
        initial={state.profile}
        onSave={(profile) => { setState((s) => ({ ...s, profile })); setScreen('home') }}
        onCancel={() => setScreen('home')}
      />
    )
  } else if (screen === 'session' && active) {
    view = active.phase === 'warmup'
      ? <Warmup active={active} update={update} onCancel={cancel} onHome={() => setScreen('home')} />
      : <Workout active={active} update={update} onFinish={finish} onCancel={cancel} onHome={() => setScreen('home')} />
  } else {
    view = <Home state={state} onStart={start} onProfile={() => setScreen('profile')} />
  }
  return <ProfileCtx.Provider value={state.profile}>{view}</ProfileCtx.Provider>
}

function Home({ state, onStart, onProfile }: {
  state: ReturnType<typeof useStore>[0]; onStart: () => void; onProfile: () => void
}) {
  const next = GROUPS[state.nextGroup]
  const group = state.active?.group ?? next
  const day = state.active ?? resolveDay(group, state.profile)
  const s = streak(state.history)
  return (
    <main>
      <header className="top">
        <h1>MyGym</h1>
        <div className="streak" title="Dage i træk med gennemført træning">🔥 {s} {s === 1 ? 'dag' : 'dage'}</div>
      </header>

      <section className="card hero">
        <p className="muted">{state.active ? 'I gang' : trainedToday(state.history) ? 'Næste træning' : 'Dagens træning'}</p>
        <h2>{GROUP_NAME[group]}</h2>
        <p className="muted">
          {day.stretch.length} udstrækninger · {day.strength.length} øvelser
          {state.profile && ` · ${setsText(day)}`}
        </p>
        <Changes list={day.changes} />
        <button className="primary big" onClick={onStart}>
          {state.active ? 'Fortsæt træning' : 'Start opvarmning'}
        </button>
      </section>

      <section>
        <h3>Profil</h3>
        {state.profile
          ? <ProfileSummary profile={state.profile} onEdit={onProfile} />
          : <button className="ghost" onClick={onProfile}>Opret profil: niveau, mål, krop og skader</button>}
      </section>

      <section>
        <h3>Rækkefølge</h3>
        <ol className="rotation">
          {GROUPS.map((g) => (
            <li key={g} className={g === group ? 'current' : ''}>{GROUP_NAME[g]}</li>
          ))}
        </ol>
      </section>

      <section>
        <h3>Historik</h3>
        {state.history.length === 0 && <p className="muted">Ingen gennemførte træninger endnu.</p>}
        <ul className="history">
          {[...state.history].reverse().slice(0, 15).map((h) => {
            const sets = Object.values(h.log).flat().filter((x) => x.done).length
            const min = Math.round((h.finishedAt - h.startedAt) / 60000)
            return (
              <li key={h.finishedAt}>
                <strong>{GROUP_NAME[h.group]}</strong>
                <span className="muted">
                  {new Date(h.finishedAt).toLocaleDateString('da-DK', { weekday: 'short', day: 'numeric', month: 'short' })} · {sets} sæt · {min} min
                </span>
              </li>
            )
          })}
        </ul>
      </section>

      <footer className="credit">
        Øvelser og instruktioner: <a href="https://github.com/yuhonas/free-exercise-db">free-exercise-db</a> (public domain).
        Appen erstatter ikke vejledning fra en fysioterapeut eller træner.
      </footer>
    </main>
  )
}

function setsText(day: { rest: string | null; sets?: number; log?: Record<string, SetLog[]> }) {
  const sets = day.sets ?? (day.log ? Object.values(day.log)[0]?.length : undefined) ?? 3
  return day.rest ? `${sets} sæt · pause ${day.rest}` : `${sets} sæt`
}

function Changes({ list }: { list: string[] }) {
  if (!list.length) return null
  return (
    <div className="note">
      <strong>Tilpasset dine skader og ømme områder:</strong>
      <ul>{list.map((c) => <li key={c}>{c}</li>)}</ul>
      Stop ved smerte, og få en fysioterapeut til at vurdere, hvad du må.
    </div>
  )
}

function Details({ id }: { id: string }) {
  const e = EXERCISES[id]
  const profile = useContext(ProfileCtx)
  return (
    <div className="details">
      {e.note && <p className="note">{e.note}</p>}
      <ol className="steps">
        {e.instructions.map((s, i) => <li key={i}>{s}</li>)}
      </ol>
      <MuscleMap primary={e.primary} secondary={e.secondary} profile={profile} />
    </div>
  )
}

function ExerciseHead({ p, open, onToggle }: { p: Planned; open: boolean; onToggle: () => void }) {
  const e = EXERCISES[p.id]
  return (
    <div className="exhead">
      <Figure animation={e.animation} size={110} />
      <div className="exinfo">
        <h4>{e.nameDa}</h4>
        <p className="muted small">{e.name}{e.equipment === 'dumbbell' ? ' · håndvægte' : ''}</p>
        <p className="dose">{p.dose}</p>
        {p.light && <p className="light">{p.light}</p>}
        <button className="link" onClick={onToggle}>{open ? 'Skjul teknik' : 'Vis teknik og muskler'}</button>
      </div>
    </div>
  )
}

function HoldTimer({ seconds }: { seconds: number }) {
  const [left, setLeft] = useState<number | null>(null)
  useEffect(() => {
    if (left === null || left <= 0) return
    const t = setTimeout(() => setLeft(left - 1), 1000)
    return () => clearTimeout(t)
  }, [left])
  if (left === null) return <button className="ghost" onClick={() => setLeft(seconds)}>Start {seconds} sek</button>
  if (left === 0) return <button className="ghost" onClick={() => setLeft(seconds)}>Færdig ✓ · igen</button>
  return <button className="ghost running" onClick={() => setLeft(null)}>{left} sek</button>
}

function Warmup({ active, update, onCancel, onHome }: {
  active: Active; update: (fn: (a: Active) => Active) => void; onCancel: () => void; onHome: () => void
}) {
  const [open, setOpen] = useState<string | null>(null)
  const items = active.stretch
  const allDone = items.every((p) => active.warmupDone.includes(p.id))
  const toggle = (id: string) =>
    update((a) => ({
      ...a,
      warmupDone: a.warmupDone.includes(id) ? a.warmupDone.filter((x) => x !== id) : [...a.warmupDone, id],
    }))
  return (
    <main>
      <header className="top">
        <button className="link" onClick={onHome}>‹ Hjem</button>
        <h1>Opvarmning · {GROUP_NAME[active.group]}</h1>
      </header>
      <p className="muted">Stræk roligt uden at give smerte. Markér hver udstrækning, når den er udført.</p>
      <Changes list={active.changes} />
      {items.map((p) => {
        const done = active.warmupDone.includes(p.id)
        const sec = holdSeconds(p.dose)
        return (
          <section key={p.id} className={`card ${done ? 'done' : ''}`}>
            <ExerciseHead p={p} open={open === p.id} onToggle={() => setOpen(open === p.id ? null : p.id)} />
            {open === p.id && <Details id={p.id} />}
            <div className="row">
              {sec && <HoldTimer seconds={sec} />}
              <label className="check">
                <input type="checkbox" checked={done} onChange={() => toggle(p.id)} /> Udført
              </label>
            </div>
          </section>
        )
      })}
      <button className="primary big" disabled={!allDone} onClick={() => update((a) => ({ ...a, phase: 'workout' }))}>
        {allDone ? 'Start træning' : `Udfør opvarmningen først (${active.warmupDone.length}/${items.length})`}
      </button>
      <button className="danger" onClick={onCancel}>Afbryd</button>
    </main>
  )
}

function Elapsed({ since }: { since: number }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  const s = Math.max(0, Math.floor((now - since) / 1000))
  return <span className="elapsed">{Math.floor(s / 60)}:{String(s % 60).padStart(2, '0')}</span>
}

function Workout({ active, update, onFinish, onCancel, onHome }: {
  active: Active; update: (fn: (a: Active) => Active) => void; onFinish: () => void; onCancel: () => void; onHome: () => void
}) {
  const [open, setOpen] = useState<string | null>(null)
  const items = active.strength
  const setField = (id: string, i: number, patch: Partial<SetLog>) =>
    update((a) => ({ ...a, log: { ...a.log, [id]: a.log[id].map((s, j) => (j === i ? { ...s, ...patch } : s)) } }))
  const all = Object.values(active.log).flat()
  const doneCount = all.filter((s) => s.done).length

  const finish = () => {
    if (doneCount < all.length && !confirm(`Du har udført ${doneCount} af ${all.length} sæt. Afslut alligevel?`)) return
    onFinish()
  }

  return (
    <main>
      <header className="top">
        <button className="link" onClick={onHome}>‹ Hjem</button>
        <h1>{GROUP_NAME[active.group]}</h1>
        <Elapsed since={active.startedAt} />
      </header>
      {items.map((p) => {
        const e = EXERCISES[p.id]
        const timed = /sek/.test(p.dose)
        return (
          <section key={p.id} className="card">
            <ExerciseHead p={p} open={open === p.id} onToggle={() => setOpen(open === p.id ? null : p.id)} />
            {active.rest && <p className="muted small">Pause mellem sæt: {active.rest}</p>}
            {open === p.id && <Details id={p.id} />}
            <table className="sets">
              <thead>
                <tr><th>Sæt</th><th>{timed ? 'Sek' : 'Gentagelser'}</th>{e.equipment === 'dumbbell' && <th>Kg</th>}<th /></tr>
              </thead>
              <tbody>
                {active.log[p.id].map((s, i) => (
                  <tr key={i} className={s.done ? 'done' : ''}>
                    <td>{i + 1}</td>
                    <td><input inputMode="numeric" value={s.reps} placeholder={p.dose.split(' ')[0]} onChange={(ev) => setField(p.id, i, { reps: ev.target.value })} /></td>
                    {e.equipment === 'dumbbell' && (
                      <td><input inputMode="decimal" value={s.weight} placeholder="kg" onChange={(ev) => setField(p.id, i, { weight: ev.target.value })} /></td>
                    )}
                    <td><input type="checkbox" aria-label={`Sæt ${i + 1} udført`} checked={s.done} onChange={() => setField(p.id, i, { done: !s.done })} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )
      })}
      <button className="primary big" disabled={doneCount === 0} onClick={finish}>
        Afslut træning ({doneCount}/{all.length} sæt)
      </button>
      <button className="danger" onClick={onCancel}>Afbryd</button>
    </main>
  )
}
