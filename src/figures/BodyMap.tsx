import type { Muscle } from '../domain/types'

/** Right half of each shape, with the middle of the body at x = 0. The left half mirrors it. */
const BODY = [
  'M0 26 L5.5 26 C6 32 12 34 20 36 C26 38 27.5 43 26 50 L22 63 C19.5 72 17 80 17 88 C17 95 20 100 21 108 L0 116 Z',
  'M20 36 C28 36 32 43 32 51 C33 59 36 66 37 75 C39 84 41 92 42 101 L37 103 C33 93 28.5 84 27.5 75 C26 66 23 58 21 50 Z',
  'M37 101 C40 99 43 101 43.5 105 C44 110 42.5 114 40 114 C37.5 113 36.5 106 37 101 Z',
  'M21 104 C23 116 22 129 19 142 C20 151 19.5 160 17.5 169 C16 177 15 185 14.5 191 L19 196 C19 198 17 198.500 14 198.500 L8.500 198.500 L8 191 C8 181 7 172 6.500 163 C5.500 155 6 148 6 142 C4 130 1.500 120 0.500 110 Z',
]

const FRONT: [Muscle, string][] = [
  ['shoulders', 'M19 36.500 C27 36 31.500 42 31.500 50.500 C28 50.500 24 48 21.500 44.500 C19.500 42 18.500 39 19 36.500 Z'],
  ['chest', 'M1 40 C8 37 14 37 18 40 C20.500 44 22.500 47 22.500 51.500 C19 58.500 9 60.500 1 56.500 Z'],
  ['biceps', 'M24.500 51.500 C29 51.500 31.500 54 32.500 60 C34 65 34.500 69 33.500 72 C30 71 27.500 66 26.500 61 C25.500 57 24 54 24.500 51.500 Z'],
  ['core', 'M1 59.500 C4 60.500 7 60.500 9.500 60 C10.500 70 10 86 7 99 L1 106 Z'],
  ['core', 'M11.500 60.500 C15 60 18 58 20.500 56 C19 67 16 78 16 88 C14 91 11.500 94 9.500 98 C12 85 12.500 72 11.500 60.500 Z'],
  ['quads', 'M4.500 113 C10 113 15.500 110 19.500 106.500 C22 118 21 130 17.500 141 C14 145 10 144.500 8 140.500 C5.500 131 3.500 121 4.500 113 Z'],
  ['calves', 'M17.500 149 C19 158 17.500 168 15 176 C13.500 168 14.500 157 17.500 149 Z'],
  ['calves', 'M8 149 C10 157 10.500 166 10 174 C8 167 7 157 8 149 Z'],
]

const BACK: [Muscle, string][] = [
  ['shoulders', 'M20 37 C28 36.500 31.500 43 31.500 50.500 C27.500 49.500 22.500 46.500 20.500 43 Z'],
  ['back', 'M1 29 L5.500 29.500 C8 34 14 36 18.500 37.500 C17.500 45 10 53 1 66 Z'],
  ['back', 'M19 44.500 C21 48 23 51.500 22.500 57 C20.500 67 18 76 16 83 C11 85.500 6 85.500 1 88 L1 70 C8 63 14 54 19 44.500 Z'],
  ['triceps', 'M24.500 51.500 C29 51.500 31.500 54 32.500 60 C34 65 34.500 69 33.500 72 C30 71 27.500 66 26.500 61 C25.500 57 24 54 24.500 51.500 Z'],
  ['glutes', 'M1 93 C8 89 14 91 18 96 C21 102 21.500 108 19 112.500 C13 118 6 117.500 1 114 Z'],
  ['hamstrings', 'M3 119 C9 122 15 121 20.500 115 C21 126 20 135 17 142 C13 145.500 10 145.500 8 142 C5.500 134 3.500 127 3 119 Z'],
  ['calves', 'M7 148.500 C11 145.500 15 146 17.500 150 C19.500 158 17.500 168 14.500 175 C11 175 9 173 8 169 C6.500 160 6 154 7 148.500 Z'],
]

export const MUSCLE_LABEL: Record<Muscle, string> = { chest: 'Chest', back: 'Back', shoulders: 'Shoulders', biceps: 'Biceps', triceps: 'Triceps', quads: 'Quads (front thigh)', hamstrings: 'Hamstrings (back thigh)', glutes: 'Glutes', calves: 'Calves', core: 'Core' }

/** Front and back of the body with the worked muscles filled in. The same facts are always written next to it. */
export function BodyMap({ main, helpers = [], onPick }: { main: Muscle[]; helpers?: Muscle[]; onPick?: (m: Muscle) => void }) {
  const tone = (m: Muscle) => (main.includes(m) ? 'main' : helpers.includes(m) ? 'helper' : 'rest')
  const side = (shapes: [Muscle, string][], at: number) => (
    <g transform={`translate(${at} 0)`}>
      <ellipse className="skin" cx="0" cy="14" rx="8.5" ry="11" />
      {[1, -1].map((s) => (
        <g key={s} transform={`scale(${s} 1)`}>
          {BODY.map((d) => <path key={d} className="skin" d={d} />)}
          {shapes.map(([m, d]) => <path key={d} className={tone(m)} d={d} onClick={onPick && (() => onPick(m))} />)}
        </g>
      ))}
    </g>
  )
  return (
    <svg className={`body-map ${onPick ? 'pickable' : ''}`} viewBox="0 0 200 202" aria-hidden="true">
      {side(FRONT, 48)}
      {side(BACK, 152)}
    </svg>
  )
}
