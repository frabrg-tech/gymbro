import { Check, Pause, Play, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { exercise } from '../domain/exercises'
import type { Muscle, WarmUpMachine } from '../domain/types'
import { WARM_UPS } from '../domain/warmUp'
import { MISTAKES } from './mistakes'
import { FIGURES, WARM_UP_FIGURES } from './poses'
import { FLOOR_Y, poseAt, solve, spotOn, wrongPose, type Figure, type Joints, type Limb, type Load, type Point, type Pose, type Spot } from './rig'

const CYCLE_MS = 3200
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

type WarmUpId = `warm-up-${WarmUpMachine}`
/** What the drawings call a warm-up machine, next to the exercise ids. */
export const warmUpId = (machine: WarmUpMachine): WarmUpId => `warm-up-${machine}`

interface Subject {
  name: string
  figure: Figure | undefined
  /** First muscle is the main one. A warm-up has none, because it is for the whole body. */
  muscles: Muscle[]
}

function subject(id: string): Subject {
  const machine = (Object.keys(WARM_UP_FIGURES) as WarmUpMachine[]).find((m) => warmUpId(m) === id)
  if (machine) return { name: WARM_UPS[machine].name, figure: WARM_UP_FIGURES[machine], muscles: [] }
  const { name, muscles } = exercise(id)
  return { name, figure: FIGURES[id], muscles }
}

/** The exercise as a still picture, for lists. */
export function FigureThumb({ id }: { id: string }) {
  return <span className="thumb"><Drawing id={id} phase={0.5} /></span>
}

/** The exercise moving between its two positions. */
export function MovingFigure({ id }: { id: string }) {
  const [playing, setPlaying] = useState(() => !reducedMotion())
  const [phase, setPhase] = useState(0)

  useEffect(() => {
    if (!playing) return
    let frame = 0
    let last = performance.now()
    let at = 0
    const tick = (now: number) => {
      at = (at + (now - last) / CYCLE_MS) % 1
      last = now
      setPhase(at)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing, id])

  return (
    <button type="button" className="figure" onClick={() => setPlaying(!playing)} aria-label={`${playing ? 'Pause' : 'Play'} the ${subject(id).name} drawing`}>
      <Drawing id={id} phase={phase} />
      <i aria-hidden="true">{playing ? <Pause size={14} /> : <Play size={14} />}</i>
    </button>
  )
}

/** The common mistake beside the right position. */
export function MistakePictures({ id }: { id: string }) {
  const mistake = MISTAKES[id]
  const figure = FIGURES[id]
  if (!mistake || !figure) return null
  return (
    <div className="wrong-right">
      <figure className="wrong"><div className="thumb"><Body id={id} figure={figure} pose={wrongPose(figure, mistake)} spot={mistake.spot} /></div><figcaption><X size={16} aria-hidden="true" />Wrong</figcaption></figure>
      <figure className="right"><div className="thumb"><Body id={id} figure={figure} pose={figure[mistake.from]} /></div><figcaption><Check size={16} aria-hidden="true" />Right</figcaption></figure>
    </div>
  )
}

function Drawing({ id, phase }: { id: string; phase: number }) {
  const { figure } = subject(id)
  return figure ? <Body id={id} figure={figure} pose={poseAt(figure, phase)} /> : null
}

function Body({ id, figure, pose, spot }: { id: string; figure: Figure; pose: Pose; spot?: Spot }) {
  const view = figure.view ?? 'side'
  const j = solve(pose, view)
  const [main, ...helpers] = subject(id).muscles
  // A mistake drawing marks one place only, so the muscles stay plain.
  const tone = (m: Muscle) => (spot ? null : m === main ? 'main' : helpers.includes(m) ? 'helper' : null)
  const [x, y, w, h] = frameOf(id, figure)
  const mark = spot && spotOn(j, spot)
  return (
    <svg viewBox={`${x} ${y} ${w} ${h}`} aria-hidden="true">
      {!figure.noFloor && <line className="floor" x1={x} x2={x + w} y1={FLOOR_Y + 1} y2={FLOOR_Y + 1} />}
      {figure.scene?.map(([x1, y1, x2, y2, width], i) => <line key={i} className="scene" x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={width} />)}
      {figure.load && <LoadBehind load={figure.load} j={j} />}
      {view === 'side' ? <SideBody j={j} tone={tone} toes={j.toes} /> : <FrontBody j={j} tone={tone} />}
      {figure.load && <LoadInHand load={figure.load} j={j} both={view === 'front'} />}
      {mark && <circle className="mark" cx={mark[0]} cy={mark[1]} r="15" />}
    </svg>
  )
}

type Tone = (m: Muscle) => 'main' | 'helper' | null

const line = (a: Point, b: Point, width: number, className: string, key?: string) => <line key={key} className={className} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} strokeWidth={width} />

/** A muscle belly on a bone. `front` is the distance towards the front of the body. */
function Belly({ a, b, from, to, front, width, tone }: { a: Point; b: Point; from: number; to: number; front: number; width: number; tone: 'main' | 'helper' | null }) {
  if (!tone) return null
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
  const [ux, uy] = [(b[0] - a[0]) / length, (b[1] - a[1]) / length]
  const mid = (from + to) / 2
  const cx = a[0] + (b[0] - a[0]) * mid + uy * front
  const cy = a[1] + (b[1] - a[1]) * mid - ux * front
  return <ellipse className={tone} cx={cx} cy={cy} rx={(length * (to - from)) / 2} ry={width / 2} transform={`rotate(${(Math.atan2(uy, ux) * 180) / Math.PI} ${cx} ${cy})`} />
}

function SideBody({ j, tone, toes }: { j: Joints; tone: Tone; toes: [Point, Point] }) {
  const leg = (l: Limb, toe: Point, part: string) => (
    <g className={part}>
      {line(l.to, toe, 6, 'limb')}
      {line(l.joint, l.to, 9, 'limb')}
      {line(l.from, l.joint, 13, 'limb')}
    </g>
  )
  const arm = (l: Limb, part: string) => (
    <g className={part}>
      {part === 'near' && <>{line(l.joint, l.to, 10.5, 'halo')}{line(l.from, l.joint, 12.5, 'halo')}</>}
      {line(l.joint, l.to, 6.5, 'limb')}
      {line(l.from, l.joint, 8.5, 'limb')}
      <circle cx={l.to[0]} cy={l.to[1]} r="4" />
    </g>
  )
  const [near, far] = j.legs
  const [nearArm, farArm] = j.arms
  return (
    <>
      {arm(farArm, 'far')}
      {leg(far, toes[1], 'far')}
      <g className="near">
        <path className="limb spine" d={`M${j.hip} Q${j.spine} ${j.shoulder}`} strokeWidth={17} />
        {line(j.shoulder, j.head, 7, 'limb')}
        <circle cx={j.head[0]} cy={j.head[1]} r="9.5" />
      </g>
      {leg(near, toes[0], 'near')}
      <Belly a={j.hip} b={j.shoulder} from={0.58} to={0.98} front={-4.5} width={8} tone={tone('chest')} />
      <Belly a={j.hip} b={j.shoulder} from={0.12} to={0.58} front={-5} width={6.5} tone={tone('core')} />
      <Belly a={j.hip} b={j.shoulder} from={0.3} to={0.98} front={4.5} width={8} tone={tone('back')} />
      <Belly a={j.hip} b={j.shoulder} from={-0.16} to={0.22} front={5} width={12} tone={tone('glutes')} />
      <Belly a={near.from} b={near.joint} from={0.15} to={0.92} front={3} width={7} tone={tone('quads')} />
      <Belly a={near.from} b={near.joint} from={0.22} to={0.95} front={-3.2} width={6.5} tone={tone('hamstrings')} />
      <Belly a={near.joint} b={near.to} from={0.08} to={0.62} front={-2.2} width={6.5} tone={tone('calves')} />
      {arm(nearArm, 'near')}
      <Belly a={nearArm.from} b={nearArm.joint} from={0.25} to={0.95} front={1.8} width={5} tone={tone('biceps')} />
      <Belly a={nearArm.from} b={nearArm.joint} from={0.2} to={0.95} front={-1.8} width={5} tone={tone('triceps')} />
      {tone('shoulders') && <circle className={tone('shoulders')!} cx={nearArm.from[0]} cy={nearArm.from[1]} r="5.5" />}
    </>
  )
}

/** Drawn from behind, which is where the back muscles show. */
function FrontBody({ j, tone }: { j: Joints; tone: Tone }) {
  const [right, left] = j.arms
  const top = right.from[1] - 3
  const [cx, hipY] = j.hip
  const back = tone('back')
  return (
    <>
      <g className="near">
        {j.legs.map((l, i) => <g key={i}>{line(l.to, j.toes[i]!, 6, 'limb')}{line(l.joint, l.to, 9, 'limb')}{line(l.from, l.joint, 13, 'limb')}</g>)}
        <path d={`M${left.from[0]} ${top} L${right.from[0]} ${top} L${cx + 11} ${hipY + 3} L${cx - 11} ${hipY + 3} Z`} className="torso" />
        {line(j.shoulder, j.head, 8, 'limb')}
        <circle cx={j.head[0]} cy={j.head[1]} r="9.5" />
      </g>
      {tone('glutes') && [1, -1].map((s) => <ellipse key={s} className={tone('glutes')!} cx={cx + s * 9} cy={hipY + 1} rx="7" ry="8.5" />)}
      {back && [1, -1].map((s) => <path key={s} className={back} d={`M${cx + s * 2} ${top + 3} L${cx + s * 15} ${top + 5} C${cx + s * 17} ${top + 18} ${cx + s * 10} ${top + 30} ${cx + s * 2} ${top + 36} Z`} />)}
      {j.arms.map((l, i) => (
        <g key={i}>
          <g className="near">{line(l.joint, l.to, 6.5, 'limb')}{line(l.from, l.joint, 8.5, 'limb')}<circle cx={l.to[0]} cy={l.to[1]} r="4" /></g>
          <Belly a={l.from} b={l.joint} from={0.25} to={0.95} front={0} width={5} tone={tone('biceps')} />
          {tone('shoulders') && <circle className={tone('shoulders')!} cx={l.from[0]} cy={l.from[1]} r="6.5" />}
        </g>
      ))}
    </>
  )
}

function LoadBehind({ load, j }: { load: Load; j: Joints }) {
  const hand = j.arms[0].to
  const foot = j.legs[0].to
  switch (load.kind) {
    case 'plate':
      return <><circle className="plate" cx={hand[0]} cy={hand[1]} r={load.r} /><circle className="plate-hub" cx={hand[0]} cy={hand[1]} r={load.r * 0.35} /></>
    case 'cable':
      return line(load.from, load.to === 'foot' ? foot : hand, 1.5, 'rope')
    case 'lever':
      return line(load.from, hand, 4, 'scene')
    case 'sled': {
      const toe = j.toes[0]
      if (load.toes) return line([toe[0] + 6, toe[1] + 2], [toe[0] - 9, toe[1] - 19], 6, 'metal')
      const [dx, dy] = [toe[0] - foot[0], toe[1] - foot[1]]
      const sole: Point = [-dy * 0.45, dx * 0.45]
      return line([foot[0] - dx * 1.3 + sole[0], foot[1] - dy * 1.3 + sole[1]], [foot[0] + dx * 1.9 + sole[0], foot[1] + dy * 1.9 + sole[1]], 6, 'metal')
    }
    case 'back_pad': {
      const [dx, dy] = [(j.shoulder[0] - j.hip[0]), (j.shoulder[1] - j.hip[1])]
      const length = Math.hypot(dx, dy)
      const behind = (t: number): Point => [j.hip[0] + dx * t + (dy / length) * 13, j.hip[1] + dy * t - (dx / length) * 13]
      return line(behind(load.along[0]), behind(load.along[1]), 7, 'metal')
    }
    case 'hip_pad':
      return line(load.from, j.arms[0].to, 4, 'scene')
    default:
      return null
  }
}

function LoadInHand({ load, j, both }: { load: Load; j: Joints; both: boolean }) {
  const hands = both ? j.arms.map((a) => a.to) : [j.arms[0].to]
  const foot = j.legs[0].to
  switch (load.kind) {
    case 'dumbbell':
      return hands.map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})${load.upright ? ' rotate(90)' : ''}`}>
          {line([-7, 0], [7, 0], 3, 'metal')}
          <rect className="metal-fill" x="-11" y="-5.5" width="6" height="11" rx="1.5" />
          <rect className="metal-fill" x="5" y="-5.5" width="6" height="11" rx="1.5" />
        </g>
      ))
    case 'handle':
    case 'lever':
    case 'cable':
      if (load.kind === 'cable' && load.to === 'foot') return <circle className="metal-fill" cx={foot[0]} cy={foot[1]} r="5" />
      return line([hands[0]![0], hands[0]![1] - 6], [hands[0]![0], hands[0]![1] + 6], 4, 'metal')
    case 'hip_pad':
      return <circle className="metal-fill" cx={hands[0]![0]} cy={hands[0]![1]} r="7" />
    case 'knee_pads':
      return j.legs.map((l, i) => {
        const out = Math.sign(l.joint[0] - j.hip[0]) * 9
        return <g key={i}>{line([l.joint[0] + out, l.joint[1] - 8], [l.joint[0] + out, l.joint[1] + 8], 6, 'metal')}</g>
      })
    case 'ankle_pad':
      return <circle className="metal-fill" cx={foot[0]} cy={foot[1]} r="6" />
    default:
      return null
  }
}

const frames = new Map<string, [number, number, number, number]>()
const RATIO = 1.2
const MIN_WIDTH = 150

/** Fits both positions, the mistake and the equipment, so the drawing does not jump or get cut off. */
function frameOf(id: string, figure: Figure): [number, number, number, number] {
  const known = frames.get(id)
  if (known) return known
  const mistake = MISTAKES[id]
  const poses = [...[0, 0.25, 0.5, 0.75].map((t) => poseAt(figure, t)), ...(mistake ? [wrongPose(figure, mistake)] : [])].map((p) => solve(p, figure.view ?? 'side'))
  const body = poses.flatMap((j) => [...[j.hip, j.shoulder, j.head].map((p) => ({ p, r: 11 })), ...[...j.arms, ...j.legs].flatMap((l) => [{ p: l.joint, r: 7 }, { p: l.to, r: figure.load?.kind === 'plate' ? figure.load.r : 12 }])])
  const all = [...body, ...(figure.scene ?? []).flatMap(([x1, y1, x2, y2, w]) => [{ p: [x1, y1] as Point, r: w / 2 }, { p: [x2, y2] as Point, r: w / 2 }])]
  const left = Math.min(...all.map(({ p, r }) => p[0] - r)) - 2
  const right = Math.max(...all.map(({ p, r }) => p[0] + r)) + 2
  const top = Math.min(...all.map(({ p, r }) => p[1] - r)) - 2
  const bottom = figure.noFloor ? Math.max(...all.map(({ p, r }) => p[1] + r)) + 2 : FLOOR_Y + 4
  const width = Math.max(right - left, (bottom - top) * RATIO, MIN_WIDTH)
  const frame: [number, number, number, number] = [(left + right - width) / 2, bottom - width / RATIO, width, width / RATIO]
  frames.set(id, frame)
  return frame
}
