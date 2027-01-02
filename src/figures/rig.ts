/** A jointed figure seen from the side, facing right. Units are roughly centimetres at half scale. */
export type Point = readonly [x: number, y: number]

export interface Pose {
  hip: Point
  /** Degrees from upright. Positive leans forward, -90 lies face up, 90 lies face down. */
  torso: number
  hand: Point
  foot: Point
  /** Direction of the toes in degrees. 0 points forward, 90 points down. */
  toe?: number
  /** Far arm and leg. They follow the near ones unless given. */
  hand2?: Point
  foot2?: Point
  toe2?: number
  /** Length of the arm as seen from the side: below 1 when it reaches towards the viewer. */
  arm?: number
  /** The same for the legs. */
  leg?: number
  /** Set to -1 when the elbow points the other way from usual. */
  elbow?: 1 | -1
  /** Bend of the spine: above 0 is a round back, below 0 is an arched one. */
  round?: number
  /** Degrees the head tips forward from the line of the back. */
  neck?: number
}

/** The place on the body a mistake drawing points at. */
export type Spot = 'neck' | 'back' | 'lower_back' | 'hip' | 'knee' | 'foot' | 'elbow' | 'hand'

/** In the front view, `hand` and `foot` are for one side and the other side mirrors them. */
export type View = 'side' | 'front'

export type Load =
  | { kind: 'dumbbell'; upright?: true }
  | { kind: 'plate'; r: number }
  | { kind: 'handle' }
  | { kind: 'cable'; from: Point; to?: 'foot' }
  | { kind: 'lever'; from: Point }
  | { kind: 'ankle_pad' }
  /** With `toes`, only the front of the foot is on the plate, and the plate keeps its angle while the heel moves. */
  | { kind: 'sled'; toes?: true }
  /** A pad that moves with the back, between two points along it (0 is the hip, 1 the shoulder). */
  | { kind: 'back_pad'; along: [number, number] }
  | { kind: 'hip_pad'; from: Point }
  | { kind: 'knee_pads' }

export interface Figure {
  view?: View
  start: Pose
  end: Pose
  load?: Load
  /** Bench, box, bar and so on, as thick lines: x1, y1, x2, y2, width. */
  scene?: [number, number, number, number, number][]
  noFloor?: true
  /** Makes the feet go round instead of back and forth. `floor` keeps a foot down while it moves back. */
  orbit?: { height: number; floor?: true }
  /** Feet never go lower than this, so one can wait on the ground while the other lifts. */
  ground?: number
}

export const SIZE = { torso: 44, upperArm: 24, foreArm: 24, thigh: 34, shin: 34, foot: 11, head: 9, neck: 16 }
export const FLOOR_Y = 150
const SHOULDER_HALF = 17
const HIP_HALF = 8

export interface Limb {
  from: Point
  joint: Point
  to: Point
}

export interface Joints {
  hip: Point
  shoulder: Point
  head: Point
  /** Pulls the line of the back into a curve. Halfway between hip and shoulder when straight. */
  spine: Point
  arms: [near: Limb, far: Limb]
  legs: [near: Limb, far: Limb]
  toes: [near: Point, far: Point]
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t
const mixPoint = (a: Point, b: Point, t: number): Point => [mix(a[0], b[0], t), mix(a[1], b[1], t)]
const rad = (deg: number) => (deg * Math.PI) / 180

export function between(a: Pose, b: Pose, t: number): Pose {
  return {
    hip: mixPoint(a.hip, b.hip, t),
    torso: mix(a.torso, b.torso, t),
    hand: mixPoint(a.hand, b.hand, t),
    foot: mixPoint(a.foot, b.foot, t),
    toe: mix(a.toe ?? 0, b.toe ?? 0, t),
    hand2: mixPoint(a.hand2 ?? a.hand, b.hand2 ?? b.hand, t),
    foot2: mixPoint(a.foot2 ?? a.foot, b.foot2 ?? b.foot, t),
    toe2: mix(a.toe2 ?? a.toe ?? 0, b.toe2 ?? b.toe ?? 0, t),
    arm: mix(a.arm ?? 1, b.arm ?? 1, t),
    leg: mix(a.leg ?? 1, b.leg ?? 1, t),
    elbow: a.elbow ?? 1,
    round: mix(a.round ?? 0, b.round ?? 0, t),
    neck: mix(a.neck ?? 0, b.neck ?? 0, t),
  }
}

/** The position at a moment of the cycle, from 0 to 1. */
export function poseAt(figure: Figure, phase: number): Pose {
  const pose = between(figure.start, figure.end, (1 - Math.cos(phase * 2 * Math.PI)) / 2)
  if (!figure.orbit && !figure.ground) return pose
  const { height, floor } = figure.orbit ?? { height: 0 }
  const ground = figure.ground ?? Infinity
  const turn = Math.sin(phase * 2 * Math.PI) * height
  const drop = (by: number) => (floor ? Math.min(0, by) : by)
  const foot2 = pose.foot2 ?? pose.foot
  return { ...pose, foot: [pose.foot[0], Math.min(ground, pose.foot[1] + drop(turn))], foot2: [foot2[0], Math.min(ground, foot2[1] + drop(-turn))] }
}

/** Finds the elbow or knee between two ends. `side` picks which way it bends. */
function bend(from: Point, to: Point, a: number, b: number, side: 1 | -1): Limb {
  const dx = to[0] - from[0]
  const dy = to[1] - from[1]
  const gap = Math.hypot(dx, dy) || 0.01
  const d = Math.min(gap, a + b - 0.01)
  const [ux, uy] = [dx / gap, dy / gap]
  const along = (a * a - b * b + d * d) / (2 * d)
  const out = Math.sqrt(Math.max(0, a * a - along * along)) * side
  return { from, joint: [from[0] + ux * along + uy * out, from[1] + uy * along - ux * out], to: [from[0] + ux * d, from[1] + uy * d] }
}

const KNEE = 1
const ELBOW = -1

export function solve(pose: Pose, view: View): Joints {
  const lean = rad(pose.torso)
  const up: Point = [Math.sin(lean), -Math.cos(lean)]
  const shoulder: Point = [pose.hip[0] + up[0] * SIZE.torso, pose.hip[1] + up[1] * SIZE.torso]
  const nod = rad(pose.torso + (pose.neck ?? 0))
  const head: Point = [shoulder[0] + Math.sin(nod) * SIZE.neck, shoulder[1] - Math.cos(nod) * SIZE.neck]
  const curve = 2 * (pose.round ?? 0)
  const spine: Point = [(pose.hip[0] + shoulder[0]) / 2 + up[1] * curve, (pose.hip[1] + shoulder[1]) / 2 - up[0] * curve]
  const scale = pose.arm ?? 1
  const thin = pose.leg ?? 1
  const elbow = ((pose.elbow ?? 1) * ELBOW) as 1 | -1
  const arm = (from: Point, to: Point, side: 1 | -1) => bend(from, to, SIZE.upperArm * scale, SIZE.foreArm * scale, side)
  const leg = (from: Point, to: Point, side: 1 | -1) => bend(from, to, SIZE.thigh * thin, SIZE.shin * thin, side)
  const toe = (at: Point, deg: number): Point => [at[0] + Math.cos(rad(deg)) * SIZE.foot, at[1] + Math.sin(rad(deg)) * SIZE.foot]

  if (view === 'front') {
    const flip = (p: Point): Point => [2 * pose.hip[0] - p[0], p[1]]
    const one = arm([shoulder[0] + SHOULDER_HALF, shoulder[1] + 2], pose.hand, elbow)
    const legOne = leg([pose.hip[0] + HIP_HALF, pose.hip[1]], pose.foot, KNEE)
    const mirror = (l: Limb): Limb => ({ from: flip(l.from), joint: flip(l.joint), to: flip(l.to) })
    const tip: Point = [legOne.to[0] + 4, legOne.to[1] + 5]
    return { hip: pose.hip, shoulder, head, spine, arms: [one, mirror(one)], legs: [legOne, mirror(legOne)], toes: [tip, flip(tip)] }
  }

  const arms: [Limb, Limb] = [arm(shoulder, pose.hand, elbow), arm(shoulder, pose.hand2 ?? pose.hand, elbow)]
  const legs: [Limb, Limb] = [leg(pose.hip, pose.foot, KNEE), leg(pose.hip, pose.foot2 ?? pose.foot, KNEE)]
  return { hip: pose.hip, shoulder, head, spine, arms, legs, toes: [toe(legs[0].to, pose.toe ?? 0), toe(legs[1].to, pose.toe2 ?? pose.toe ?? 0)] }
}

/** How far a pose asks a hand or foot to go past what the limb can reach. */
export function overreach(pose: Pose, view: View): number {
  const j = solve(pose, view)
  const gap = (l: Limb, want: Point) => Math.hypot(l.to[0] - want[0], l.to[1] - want[1])
  const near = [gap(j.arms[0], pose.hand), gap(j.legs[0], pose.foot)]
  return Math.max(...near, ...(view === 'side' ? [gap(j.arms[1], pose.hand2 ?? pose.hand), gap(j.legs[1], pose.foot2 ?? pose.foot)] : []))
}

export function spotOn(j: Joints, spot: Spot): Point {
  const along = (t: number): Point => [0, 1].map((i) => (1 - t) ** 2 * j.hip[i]! + 2 * t * (1 - t) * j.spine[i]! + t ** 2 * j.shoulder[i]!) as unknown as Point
  const places: Record<Spot, Point> = { neck: mixPoint(j.shoulder, j.head, 0.6), back: along(0.55), lower_back: along(0.3), hip: j.hip, knee: j.legs[0].joint, foot: j.legs[0].to, elbow: j.arms[0].joint, hand: j.arms[0].to }
  return places[spot]
}

export const wrongPose = (figure: Figure, { from, pose }: { from: 'start' | 'end'; pose: Partial<Pose> }): Pose => ({ ...figure[from], ...pose })
