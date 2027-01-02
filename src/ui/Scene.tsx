import type { ReactNode } from 'react'

/** Original beach-city drawings behind the page titles. Decoration only, so screen readers skip them. */
export type SceneName = 'today' | 'train' | 'food' | 'progress' | 'you'

const W = 390
const H = 200
/** Where the sea meets the sky. */
const HORIZON = 150

const NIGHT = '#1b0836'
const DUSK = '#3a1260'
const PLUM = '#5c1b78'
const BERRY = '#8f2583'
const PINK = '#ff5fa8'
const AQUA = '#4df0e2'
const LAMP = '#ffd27a'

export function Scene({ name }: { name: SceneName }) {
  return (
    <div className={`vista ${name}`} aria-hidden="true">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice">
        <defs>
          <linearGradient id="scene-sun" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff0b0" />
            <stop offset="0.55" stopColor="#ffb35c" />
            <stop offset="1" stopColor="#ff6a7c" />
          </linearGradient>
          <linearGradient id="scene-sea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#d2407f" />
            <stop offset="0.45" stopColor="#6d2386" />
            <stop offset="1" stopColor="#2c0f52" />
          </linearGradient>
        </defs>
        {SCENES[name]}
      </svg>
    </div>
  )
}

function Sun({ x, r = 44 }: { x: number; r?: number }) {
  return (
    <>
      <circle cx={x} cy={HORIZON - r * 0.35} r={r * 1.5} fill="#ffb35c" opacity="0.22" />
      <circle cx={x} cy={HORIZON - r * 0.35} r={r} fill="url(#scene-sun)" />
    </>
  )
}

/** Sea with the light of the sun on it. */
function Sea({ sun }: { sun: number }) {
  return (
    <>
      <rect y={HORIZON} width={W} height={H - HORIZON} fill="url(#scene-sea)" />
      {[38, 30, 34, 20, 26, 14].map((half, i) => <rect key={i} x={sun - half + (i % 2) * 6} y={HORIZON + 3 + i * 6} width={half * 2} height="2.2" rx="1.1" fill="#ffb96b" opacity={0.95 - i * 0.12} />)}
    </>
  )
}

const LEAVES = 13

/** One palm leaf: a bent stem with leaflets hanging from it. */
function frond(angle: number, length: number, droop: number): string {
  const end = [Math.cos(angle) * length, Math.sin(angle) * length + droop] as const
  const bend = [Math.cos(angle) * length * 0.55, Math.sin(angle) * length * 0.95 - length * 0.18] as const
  const at = (t: number) => [2 * (1 - t) * t * bend[0] + t * t * end[0], 2 * (1 - t) * t * bend[1] + t * t * end[1]] as const
  const side = Math.sign(Math.cos(angle)) || 1
  let d = `M0 0Q${bend.map(round)} ${end.map(round)}`
  for (let i = 1; i <= LEAVES; i++) {
    const t = i / LEAVES
    const [x, y] = at(t)
    const leaf = length * 0.34 * Math.sin(Math.PI * (0.18 + t * 0.72))
    d += `M${round(x)} ${round(y)}l${round(side * leaf * 0.55)} ${round(leaf * 0.9)}`
    d += `M${round(x)} ${round(y)}l${round(side * leaf * 0.8)} ${round(-leaf * 0.12)}`
  }
  return d
}

const round = (n: number) => Math.round(n * 10) / 10

const CROWN = [[-2.95, 30, 15], [-2.45, 31, 8], [-1.95, 25, 2], [-1.25, 26, 3], [-0.75, 32, 8], [-0.2, 31, 15], [0.35, 23, 15], [2.8, 22, 15]].map(([a, l, d]) => frond(a!, l!, d!)).join('')

function Palm({ x, y, height, lean = 0, size = 1, color = NIGHT }: { x: number; y: number; height: number; lean?: number; size?: number; color?: string }) {
  return (
    <g stroke={color} fill="none" strokeLinecap="round">
      <path d={`M${x - 3.5 * size} ${y}Q${x + lean * 0.15 - 2 * size} ${y - height * 0.55} ${x + lean} ${y - height}Q${x + lean * 0.15 + 2.5 * size} ${y - height * 0.5} ${x + 3.5 * size} ${y}Z`} fill={color} strokeWidth={1.6 * size} strokeLinejoin="round" />
      <path d={CROWN} strokeWidth="2" transform={`translate(${x + lean} ${y - height}) scale(${size})`} />
    </g>
  )
}

/** A rounded seafront hotel with ledges, windows and a neon fin. */
function Hotel({ x, width, height, floors, wall, shade, neon, base = HORIZON + 14 }: { x: number; width: number; height: number; floors: number; wall: string; shade: string; neon: string; base?: number }) {
  const top = base - height
  const fin = x + width / 2
  const step = (height - 16) / floors
  const windows = Math.max(1, Math.floor((width / 2 - 9) / 8))
  return (
    <g>
      <path d={`M${x} ${base}V${top + 7}q0 -7 7 -7H${x + width - 7}q7 0 7 7V${base}Z`} fill={wall} />
      <path d={`M${x} ${base}V${top + 7}q0 -7 7 -7H${fin}V${base}Z`} fill={shade} />
      {Array.from({ length: floors }, (_, f) => {
        const y = top + 9 + f * step
        return (
          <g key={f}>
            <rect x={x - 2} y={y - 3.5} width={width + 4} height="1.8" fill={neon} opacity={f === 0 ? 1 : 0.4} />
            {[0, 1].flatMap((half) => Array.from({ length: windows }, (_, i) => (
              <rect key={`${half}-${i}`} x={(half ? fin + 6 : x + 5) + i * 8} y={y + 1} width="5" height={Math.min(6, step - 6)} fill={(f * 3 + i * 2 + half) % 4 ? LAMP : DUSK} opacity="0.9" />
            )))}
          </g>
        )
      })}
      <rect x={fin - 4} y={top - 15} width="8" height={height * 0.72} rx="2" fill={DUSK} />
      <rect x={fin - 1.2} y={top - 12} width="2.4" height={height * 0.72 - 6} rx="1.2" fill={neon} />
    </g>
  )
}

/** A low open-top sports car, seen from the side, 120 wide. */
function Car({ x, y, size = 1, body = PINK }: { x: number; y: number; size?: number; body?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <ellipse cx="60" cy="1" rx="62" ry="3" fill={NIGHT} opacity="0.55" />
      <path d="M44 -19L56 -31L59 -30L52 -18Z" fill={AQUA} opacity="0.75" />
      <path d="M72 -19q-1 -7 4 -7t6 8Z" fill={NIGHT} />
      <circle cx="68" cy="-28" r="4.2" fill={NIGHT} />
      <path d="M62 -17q0 -8 6 -8t7 8Z" fill={NIGHT} />
      <path d="M1 -6Q0 -14 8 -15L42 -19H88L112 -21Q119 -20 119 -13L118 -6Q117 -4 113 -4H6Q2 -4 1 -6Z" fill={body} />
      <path d="M1 -8H119L118 -6Q117 -4 113 -4H6Q2 -4 1 -6Z" fill={BERRY} />
      <path d="M8 -12.5H112" stroke="#ffd9e6" strokeWidth="1" opacity="0.8" />
      <rect x="2" y="-12.5" width="7" height="3" rx="1.5" fill="#fff3c4" />
      <rect x="112" y="-15" width="6.5" height="3" rx="1" fill="#ff3b4e" />
      {[25, 94].map((cx) => <g key={cx}><circle cx={cx} cy="-6.5" r="8.5" fill={NIGHT} /><circle cx={cx} cy="-6.5" r="4" fill="#d9c8ea" /><circle cx={cx} cy="-6.5" r="1.3" fill={NIGHT} /></g>)}
    </g>
  )
}

/** The seafront road in front of the sea. */
function Road({ y = 166 }: { y?: number }) {
  return (
    <>
      <rect y={y} width={W} height={H - y} fill="#2a0e4c" />
      <rect y={y} width={W} height="2" fill={PINK} opacity="0.55" />
      {Array.from({ length: 8 }, (_, i) => <rect key={i} x={i * 54 - 6} y={y + 19} width="26" height="1.8" fill={LAMP} opacity="0.5" />)}
    </>
  )
}

const towers: [x: number, width: number, height: number][] = [[92, 20, 30], [110, 24, 42], [132, 20, 36], [150, 26, 58], [174, 20, 50], [192, 26, 74], [216, 22, 64], [236, 28, 92], [262, 22, 80]]

const SCENES: Record<SceneName, ReactNode> = {
  today: (
    <>
      <Sun x={286} />
      <Sea sun={286} />
      <Hotel x={-16} width={62} height={62} floors={4} wall={PLUM} shade={DUSK} neon={PINK} />
      <Hotel x={52} width={50} height={46} floors={3} wall={BERRY} shade={PLUM} neon={AQUA} />
      <Hotel x={108} width={66} height={56} floors={4} wall="#a92f86" shade={BERRY} neon="#ffb35c" />
      <Hotel x={180} width={46} height={38} floors={2} wall={PLUM} shade={DUSK} neon={PINK} />
      <Road />
      <Palm x={242} y={170} height={62} lean={-7} size={0.8} />
      <Palm x={352} y={172} height={90} lean={-16} size={1.25} />
      <Palm x={378} y={172} height={62} lean={10} size={0.95} />
      <Car x={196} y={184} size={0.8} />
    </>
  ),
  train: (
    <>
      <Sun x={232} r={50} />
      <Sea sun={232} />
      <path d={`M0 164Q90 156 200 162T${W} 160V${H}H0Z`} fill="#4b1668" />
      <path d={`M0 176Q120 168 240 175T${W} 172V${H}H0Z`} fill="#2f0f52" />
      {/* Lifeguard hut */}
      <path d="M34 172L41 140M78 172L71 140M36 164L76 150M76 164L36 150" stroke={NIGHT} strokeWidth="2.6" />
      <rect x="32" y="137" width="48" height="4" fill={NIGHT} />
      <rect x="38" y="114" width="36" height="24" fill={BERRY} />
      <rect x="38" y="114" width="18" height="24" fill={PLUM} />
      <rect x="60" y="119" width="9" height="9" fill={LAMP} />
      <path d="M31 115L56 102L81 115Z" fill={AQUA} />
      {/* Rack with a loaded bar */}
      <path d="M194 178V104M270 178V104M184 178H204M260 178H280M194 106H270" stroke={NIGHT} strokeWidth="4" strokeLinecap="round" />
      <path d="M160 127H304" stroke="#f3dcef" strokeWidth="2.6" />
      {[[168, 34, PINK], [175, 26, AQUA], [181, 18, '#ffb35c'], [290, 34, PINK], [284, 26, AQUA], [278, 18, '#ffb35c']].map(([x, h, c]) => <rect key={x} x={Number(x)} y={127 - Number(h) / 2} width="5.5" height={h} rx="2" fill={String(c)} />)}
      <Palm x={340} y={178} height={104} lean={12} size={1.2} />
      <Palm x={126} y={172} height={52} lean={-6} size={0.7} color={DUSK} />
    </>
  ),
  food: (
    <>
      <Sun x={96} r={38} />
      <Sea sun={96} />
      <Palm x={22} y={170} height={84} lean={10} size={1} />
      {/* Diner */}
      <path d="M150 168V128Q150 116 162 116H318Q330 116 330 128V168Z" fill={BERRY} />
      <path d="M142 118Q142 110 150 110H330Q338 110 338 118Z" fill={DUSK} />
      <rect x="144" y="118" width="192" height="2.4" fill={AQUA} />
      <rect x="150" y="155" width="180" height="2" fill={PINK} />
      <rect x="150" y="159" width="180" height="2" fill={PINK} opacity="0.6" />
      {[158, 184, 210, 262, 288].map((x) => <rect key={x} x={x} y="127" width="22" height="20" rx="2" fill={LAMP} />)}
      {[163, 193, 217, 269, 292].map((x) => <path key={x} d={`M${x} 147v-4q0 -4 4 -4t4 4v4ZM${x + 4} 138a3 3 0 1 0 -.1 0Z`} fill={PLUM} />)}
      <rect x="237" y="126" width="20" height="42" rx="2" fill={NIGHT} />
      <rect x="240" y="130" width="14" height="20" fill={LAMP} opacity="0.75" />
      {/* Roadside sign */}
      <path d="M352 170V92M364 170V92" stroke={NIGHT} strokeWidth="3" />
      <rect x="329" y="66" width="58" height="32" rx="7" fill={NIGHT} />
      <rect x="332" y="69" width="52" height="26" rx="5" fill="none" stroke={AQUA} strokeWidth="1.8" />
      <text x="358" y="88.5" textAnchor="middle" fill={PINK} fontSize="17" letterSpacing="1">FOOD</text>
      <Road />
      <Car x={34} y={186} size={0.78} body="#3fd8cc" />
    </>
  ),
  progress: (
    <>
      <Sun x={306} r={48} />
      <Sea sun={318} />
      {towers.map(([x, width, height], i) => (
        <g key={x}>
          <rect x={x} y={HORIZON + 2 - height} width={width} height={height} fill={i % 2 ? PLUM : DUSK} />
          <rect x={x} y={HORIZON + 2 - height} width={width} height="2" fill={[PINK, AQUA, '#ffb35c'][i % 3]} />
          {Array.from({ length: Math.floor(height / 9) }, (_, f) => [0, 1].map((c) => (f + c + i) % 3 > 0 && <rect key={`${f}-${c}`} x={x + 4 + c * (width / 2 - 1)} y={HORIZON + 7 - height + f * 9} width="5" height="3.5" fill={LAMP} opacity="0.85" />))}
        </g>
      ))}
      {/* Bridge to the islands */}
      <path d={`M-4 158Q120 140 244 158`} fill="none" stroke={NIGHT} strokeWidth="5" />
      {[14, 46, 78, 110, 142, 174, 206].map((x) => <path key={x} d={`M${x} 153V178`} stroke={NIGHT} strokeWidth="3.5" />)}
      {[30, 62, 94, 126, 158, 190].map((x) => <circle key={x} cx={x} cy={147 + Math.abs(x - 120) * 0.035} r="1.7" fill={LAMP} />)}
      {/* Yacht */}
      <path d="M282 172H352L342 182H292Z" fill="#f7e3f1" />
      <path d="M296 172L302 164H330L336 172Z" fill="#e0b9dd" />
      <path d="M308 168H327" stroke={DUSK} strokeWidth="2.4" />
      <path d={`M0 ${H}V184Q40 178 90 190T180 ${H}Z`} fill={NIGHT} />
      <Palm x={34} y={188} height={86} lean={-8} size={1} />
    </>
  ),
  you: (
    <>
      <Sun x={212} r={56} />
      <Sea sun={212} />
      <Palm x={72} y={170} height={70} lean={-8} size={0.9} color={DUSK} />
      <Palm x={330} y={170} height={82} lean={10} size={1} color={DUSK} />
      <Road y={164} />
      <Palm x={18} y={178} height={88} lean={8} size={1.1} />
      <Palm x={372} y={180} height={116} lean={-10} size={1.3} />
      <Car x={122} y={187} size={1.45} />
    </>
  ),
}
