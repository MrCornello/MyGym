// Simple front/back body map. Primary muscles are filled strongly, secondary lightly.
type Shape = { cx: number; cy: number; rx: number; ry: number }
const sym = (cx: number, cy: number, rx: number, ry: number): Shape[] => [
  { cx, cy, rx, ry },
  { cx: 100 - cx, cy, rx, ry },
]

const FRONT: Record<string, Shape[]> = {
  chest: sym(41, 36, 8, 5),
  shoulders: sym(29, 31, 5, 5),
  biceps: sym(25, 45, 3.5, 7),
  forearms: sym(21, 62, 3, 8),
  abdominals: [{ cx: 50, cy: 54, rx: 7, ry: 11 }],
  quadriceps: sym(42, 86, 6, 14),
  adductors: sym(47, 82, 2.5, 8),
  abductors: sym(36, 76, 2.5, 6),
  calves: sym(42, 118, 4, 10),
}
const BACK: Record<string, Shape[]> = {
  traps: [{ cx: 50, cy: 27, rx: 11, ry: 5 }],
  shoulders: sym(29, 31, 5, 5),
  triceps: sym(25, 45, 3.5, 7),
  forearms: sym(21, 62, 3, 8),
  lats: sym(41, 44, 6, 9),
  'middle back': [{ cx: 50, cy: 39, rx: 5, ry: 6 }],
  'lower back': [{ cx: 50, cy: 58, rx: 6, ry: 6 }],
  glutes: sym(43, 70, 7, 6),
  hamstrings: sym(42, 90, 5.5, 12),
  calves: sym(42, 118, 4.5, 10),
}

function Body({ title, regions, primary, secondary }: {
  title: string; regions: Record<string, Shape[]>; primary: string[]; secondary: string[]
}) {
  return (
    <figure className="body">
      <svg viewBox="0 0 100 140" width="110" height="154" aria-hidden="true">
        <g className="silhouette">
          <circle cx="50" cy="12" r="8" />
          <rect x="31" y="23" width="38" height="45" rx="10" />
          <rect x="18" y="26" width="10" height="46" rx="5" />
          <rect x="72" y="26" width="10" height="46" rx="5" />
          <rect x="35" y="64" width="13" height="66" rx="6" />
          <rect x="52" y="64" width="13" height="66" rx="6" />
        </g>
        {Object.entries(regions).map(([m, shapes]) => {
          const cls = primary.includes(m) ? 'm primary' : secondary.includes(m) ? 'm secondary' : 'm'
          return shapes.map((s, i) => <ellipse key={m + i} {...s} className={cls} />)
        })}
      </svg>
      <figcaption>{title}</figcaption>
    </figure>
  )
}

export const MUSCLE_DA: Record<string, string> = {
  chest: 'bryst', shoulders: 'skuldre', biceps: 'biceps', triceps: 'triceps', forearms: 'underarme',
  abdominals: 'mave', quadriceps: 'forlår', hamstrings: 'baglår', glutes: 'baller', calves: 'lægge',
  adductors: 'inderlår', abductors: 'yderhofte', lats: 'brede rygmuskler', 'middle back': 'midterste ryg',
  'lower back': 'lænd', traps: 'trapezius', neck: 'nakke',
}

export function MuscleMap({ primary, secondary }: { primary: string[]; secondary: string[] }) {
  return (
    <div className="musclemap">
      <div className="bodies">
        <Body title="Forfra" regions={FRONT} primary={primary} secondary={secondary} />
        <Body title="Bagfra" regions={BACK} primary={primary} secondary={secondary} />
      </div>
      <p className="legend">
        <span className="dot primary" /> {primary.map((m) => MUSCLE_DA[m] ?? m).join(', ')}
        {secondary.length > 0 && (
          <>
            {'  '}<span className="dot secondary" /> {secondary.map((m) => MUSCLE_DA[m] ?? m).join(', ')}
          </>
        )}
      </p>
    </div>
  )
}
