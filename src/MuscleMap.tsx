import { lazy, Suspense } from 'react'
import type { Profile } from './plan'

// three.js is loaded only when a muscle map is opened
const Body3D = lazy(() => import('./Body3D'))

export const MUSCLE_DA: Record<string, string> = {
  chest: 'bryst', shoulders: 'skuldre', biceps: 'biceps', triceps: 'triceps', forearms: 'underarme',
  abdominals: 'mave', quadriceps: 'forlår', hamstrings: 'baglår', glutes: 'baller', calves: 'lægge',
  adductors: 'inderlår', abductors: 'yderhofte', lats: 'brede rygmuskler', 'middle back': 'midterste ryg',
  'lower back': 'lænd', traps: 'trapezius', neck: 'nakke',
}

export function MuscleMap({ primary, secondary, profile }: { primary: string[]; secondary: string[]; profile: Profile | null }) {
  const shape = profile ? { heightCm: profile.heightCm, weightKg: profile.weightKg, build: profile.build } : null
  return (
    <div className="musclemap">
      <Suspense fallback={<div className="body3d loading">Indlæser 3D…</div>}>
        <Body3D primary={primary} secondary={secondary} shape={shape} />
      </Suspense>
      <p className="muted small center">Træk for at dreje kroppen</p>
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
