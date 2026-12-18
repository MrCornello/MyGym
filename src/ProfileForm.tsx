import { useState } from 'react'
import { BUILD_NAME, INJURY_NAME, PAIRED, SIDE_NAME, type Build, type Profile, type Side } from './plan'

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
  const [build, setBuild] = useState<Build>(initial?.build ?? 'medium')
  const [height, setHeight] = useState(String(initial?.heightCm ?? ''))
  const [weight, setWeight] = useState(String(initial?.weightKg ?? ''))
  const [injuries, setInjuries] = useState<string[]>(initial?.injuries ?? [])
  const [sides, setSides] = useState<Record<string, Side>>(initial?.sides ?? {})

  const h = Number(height.replace(',', '.'))
  const w = Number(weight.replace(',', '.'))
  const valid = h >= 120 && h <= 230 && w >= 30 && w <= 250

  const save = () => {
    const log = initial?.weightLog ?? []
    onSave({
      build, heightCm: h, weightKg: w, injuries,
      sides: Object.fromEntries(Object.entries(sides).filter(([k, v]) => injuries.includes(k) && v !== 'both')),
      weightLog: log[log.length - 1]?.kg === w ? log : [...log, { date: Date.now(), kg: w }],
    })
  }

  return (
    <main>
      <header className="top"><h1>{initial ? 'Rediger profil' : 'Din profil'}</h1></header>
      <p className="muted">Programmet er lavet til at starte forfra: 2 sæt, lette vægte. Profilen gemmes kun på din telefon.</p>

      <section className="card">
        <h4>Krop</h4>
        <div className="fields">
          <label>Højde (cm)<input inputMode="numeric" value={height} onChange={(e) => setHeight(e.target.value)} placeholder="180" /></label>
          <label>Vægt (kg)<input inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="80" /></label>
        </div>
        <Choice value={build} options={BUILD_NAME} onChange={setBuild} />
      </section>

      <section className="card">
        <h4>Ømme områder</h4>
        <p className="muted small">Steder der gør ondt under belastning. Øvelserne bliver lettere der.</p>
        <div className="chips">
          {Object.entries(INJURY_NAME).map(([k, name]) => (
            <button key={k} type="button" className={injuries.includes(k) ? 'on' : ''}
              onClick={() => setInjuries(injuries.includes(k) ? injuries.filter((x) => x !== k) : [...injuries, k])}>
              {name}
            </button>
          ))}
        </div>
        {injuries.filter((k) => PAIRED.includes(k)).map((k) => (
          <div key={k} className="severity">
            <span>{INJURY_NAME[k]}</span>
            <Choice value={sides[k] ?? 'both'} options={SIDE_NAME} onChange={(sd) => setSides({ ...sides, [k]: sd })} />
          </div>
        ))}
        <p className="muted small">Gør det ondt selv ved let belastning, så spring øvelsen over og spørg en fysioterapeut.</p>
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
  const sore = p.injuries.map((i) => {
    const sd = p.sides?.[i]
    return (sd && sd !== 'both' ? SIDE_NAME[sd].toLowerCase() + ' ' : '') + INJURY_NAME[i].toLowerCase()
  })
  return (
    <div className="card">
      <p>{p.heightCm} cm · {p.weightKg} kg · {BUILD_NAME[p.build].toLowerCase()} bygning</p>
      {diff !== null && (
        <p className="muted small">
          Vægt siden {new Date(first.date).toLocaleDateString('da-DK', { day: 'numeric', month: 'short' })}: {diff > 0 ? '+' : ''}{diff.toFixed(1)} kg
        </p>
      )}
      <p className="muted small">Ømme områder: {sore.length ? sore.join(', ') : 'ingen'}</p>
      <button className="link" onClick={onEdit}>Rediger profil</button>
    </div>
  )
}
