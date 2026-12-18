import { useState } from 'react'
import {
  BUILD_NAME, GOAL_NAME, INJURY_NAME, LEVEL_NAME, PAIRED, SIDE_NAME,
  type Build, type Goal, type Level, type Profile, type Side,
} from './plan'

function Choice<T extends string>({ value, options, onChange }: {
  value: T; options: Record<T, string>; onChange: (v: T) => void
}) {
  return (
    <div className="seg">
      {(Object.keys(options) as T[]).map((k) => (
        <button key={k} type="button" className={k === value ? 'on' : ''} onClick={() => onChange(k)}>{options[k]}</button>
      ))}
    </div>
  )
}

export function ProfileForm({ initial, onSave, onCancel }: {
  initial: Profile | null; onSave: (p: Profile) => void; onCancel: () => void
}) {
  const [level, setLevel] = useState<Level>(initial?.level ?? 'beginner')
  const [goal, setGoal] = useState<Goal>(initial?.goal ?? 'muscle')
  const [build, setBuild] = useState<Build>(initial?.build ?? 'medium')
  const [height, setHeight] = useState(String(initial?.heightCm ?? ''))
  const [weight, setWeight] = useState(String(initial?.weightKg ?? ''))
  const [injuries, setInjuries] = useState<string[]>(initial?.injuries ?? [])
  const [mild, setMild] = useState<string[]>(initial?.mild ?? [])
  const [sides, setSides] = useState<Record<string, Side>>(initial?.sides ?? {})

  const h = Number(height.replace(',', '.'))
  const w = Number(weight.replace(',', '.'))
  const valid = h >= 120 && h <= 230 && w >= 30 && w <= 250

  const save = () => {
    const log = initial?.weightLog ?? []
    const last = log[log.length - 1]
    onSave({
      level, goal, build, heightCm: h, weightKg: w, injuries, mild: mild.filter((m) => injuries.includes(m)),
      sides: Object.fromEntries(Object.entries(sides).filter(([k, v]) => injuries.includes(k) && v !== 'both')),
      weightLog: last?.kg === w ? log : [...log, { date: Date.now(), kg: w }],
    })
  }

  return (
    <main>
      <header className="top"><h1>{initial ? 'Rediger profil' : 'Din profil'}</h1></header>
      <p className="muted">Bruges til at tilpasse sæt, gentagelser, øvelser og 3D-kroppen. Gemmes kun på din telefon.</p>

      <section className="card">
        <h4>Erfaring</h4>
        <Choice value={level} options={LEVEL_NAME} onChange={setLevel} />
        <p className="muted small">Bestemmer antal sæt (2, 3 eller 4) og om du får lettere varianter.</p>
      </section>

      <section className="card">
        <h4>Mål</h4>
        <Choice value={goal} options={GOAL_NAME} onChange={setGoal} />
        <p className="muted small">Muskelmasse: 8–12 gentagelser. Styrke: 5–8, længere pauser. Udholdenhed: 15–20, korte pauser.</p>
      </section>

      <section className="card">
        <h4>Krop</h4>
        <div className="fields">
          <label>Højde (cm)<input inputMode="numeric" value={height} onChange={(e) => setHeight(e.target.value)} placeholder="180" /></label>
          <label>Vægt (kg)<input inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="80" /></label>
        </div>
        <Choice value={build} options={BUILD_NAME} onChange={setBuild} />
        <p className="muted small">Former 3D-kroppen. Vægten gemmes også som en simpel vægtlog.</p>
      </section>

      <section className="card">
        <h4>Skader eller ømme områder</h4>
        <div className="chips">
          {Object.entries(INJURY_NAME).map(([k, name]) => (
            <button key={k} type="button" className={injuries.includes(k) ? 'on' : ''}
              onClick={() => setInjuries(injuries.includes(k) ? injuries.filter((x) => x !== k) : [...injuries, k])}>
              {name}
            </button>
          ))}
        </div>
        {injuries.map((k) => (
          <div key={k} className="severity">
            <span>{INJURY_NAME[k]}</span>
            {PAIRED.includes(k) && (
              <div className="seg">
                {(['left', 'right', 'both'] as Side[]).map((sd) => (
                  <button key={sd} type="button" className={(sides[k] ?? 'both') === sd ? 'on' : ''}
                    onClick={() => setSides({ ...sides, [k]: sd })}>{SIDE_NAME[sd]}</button>
                ))}
              </div>
            )}
            <div className="seg">
              <button type="button" className={mild.includes(k) ? 'on' : ''} onClick={() => setMild([...mild.filter((x) => x !== k), k])}>Kun ved tung belastning</button>
              <button type="button" className={!mild.includes(k) ? 'on' : ''} onClick={() => setMild(mild.filter((x) => x !== k))}>Altid</button>
            </div>
          </div>
        ))}
        <p className="muted small">
          "Kun ved tung belastning": øvelsen beholdes med let vægt eller en lettere variant.
          "Altid": øvelser der belaster området, bliver skiftet til en skånsom variant eller sprunget over.
          Det er en tommelfingerregel, ikke en vurdering af din skade: følg din fysioterapeuts råd.
        </p>
      </section>

      <button className="primary big" disabled={!valid} onClick={save}>
        {valid ? 'Gem profil' : 'Udfyld højde og vægt'}
      </button>
      <button className="danger" onClick={onCancel}>{initial ? 'Annuller' : 'Spring over for nu'}</button>
    </main>
  )
}

export function ProfileSummary({ profile: p, onEdit }: { profile: Profile; onEdit: () => void }) {
  const log = p.weightLog
  const first = log[0]
  const diff = first && log.length > 1 ? p.weightKg - first.kg : null
  return (
    <div className="card">
      <p>
        {LEVEL_NAME[p.level]} · {GOAL_NAME[p.goal]} · {p.heightCm} cm · {p.weightKg} kg · {BUILD_NAME[p.build].toLowerCase()} bygning
      </p>
      {diff !== null && (
        <p className="muted small">
          Vægt siden {new Date(first.date).toLocaleDateString('da-DK', { day: 'numeric', month: 'short' })}: {diff > 0 ? '+' : ''}{diff.toFixed(1)} kg
        </p>
      )}
      <p className="muted small">
        Skader: {p.injuries.length
          ? p.injuries.map((i) => {
              const sd = p.sides?.[i]
              return (sd && sd !== 'both' ? SIDE_NAME[sd].toLowerCase() + ' ' : '') + INJURY_NAME[i].toLowerCase()
                + ((p.mild ?? []).includes(i) ? ' (kun tung belastning)' : '')
            }).join(', ')
          : 'ingen'}
      </p>
      <button className="link" onClick={onEdit}>Rediger profil</button>
    </div>
  )
}
