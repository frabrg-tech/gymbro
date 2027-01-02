import { expect, it } from 'vitest'
import { EXERCISES } from '../domain/exercises'
import { FIGURES, WARM_UP_FIGURES } from './poses'
import { MISTAKES } from './mistakes'
import { FLOOR_Y, overreach, poseAt, solve, wrongPose } from './rig'

it('draws every exercise, with limbs that reach and nothing below the floor', () => {
  const problems: string[] = []
  for (const { id } of EXERCISES) {
    const figure = FIGURES[id]
    const mistake = MISTAKES[id]
    if (!figure || !mistake) {
      problems.push(`${id}: no drawing or no mistake`)
      continue
    }
    const poses = { start: figure.start, end: figure.end, wrong: wrongPose(figure, mistake) }
    for (const at of ['start', 'end', 'wrong'] as const) {
      const view = figure.view ?? 'side'
      const gap = overreach(poses[at], view)
      if (gap > 2) problems.push(`${id} ${at}: a limb is ${gap.toFixed(1)} short`)
      const j = solve(poses[at], view)
      const lowest = Math.max(...[j.hip, j.shoulder, j.head, ...j.toes, ...[...j.arms, ...j.legs].flatMap((l) => [l.joint, l.to])].map((p) => p[1]))
      if (!figure.noFloor && lowest > FLOOR_Y + 2) problems.push(`${id} ${at}: ${(lowest - FLOOR_Y).toFixed(1)} below the floor`)
    }
  }
  const known = new Set(EXERCISES.map((e) => e.id))
  for (const id of [...Object.keys(FIGURES), ...Object.keys(MISTAKES)]) if (!known.has(id)) problems.push(`${id}: no such exercise`)
  expect(problems).toEqual([])
})

it('draws every warm-up machine with limbs that reach through the whole turn', () => {
  for (const [machine, figure] of Object.entries(WARM_UP_FIGURES))
    for (let phase = 0; phase < 1; phase += 0.05) expect(overreach(poseAt(figure, phase), 'side'), `${machine} at ${phase}`).toBeLessThan(2)
})
