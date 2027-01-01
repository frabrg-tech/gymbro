import type { Pose, Spot } from './rig'

export interface Mistake {
  /** What goes wrong, as drawn. */
  avoid: string
  instead: string
  /** A second common mistake, in words only. */
  also: string
  /** The wrong position is the start or end position with these changes. */
  from: 'start' | 'end'
  pose: Partial<Pose>
  spot: Spot
}

const OVERARCHED_THRUST: Mistake = { avoid: 'Arching your lower back at the top.', instead: 'Tuck your chin and stop when your hips are level with your knees.', also: 'Feet too far away. Your shins should be upright at the top.', from: 'end', pose: { hip: [100, 95], torso: -96, hand: [97, 84], round: -9 }, spot: 'lower_back' }
const SAGGING_LEAN = { from: 'start', pose: { hip: [98, 93], torso: 19, round: -6 }, spot: 'hip' } as const

/** The mistake most worth knowing for each exercise, keyed by exercise id. */
export const MISTAKES: Record<string, Mistake> = {
  'goblet-squat': { avoid: 'Rounding your back and dropping your chest.', instead: 'Keep your chest up and the dumbbell close to you.', also: 'Knees falling inwards. Push them out over your toes.', from: 'end', pose: { torso: 48, round: 10, neck: 25, hand: [122, 104] }, spot: 'back' },
  'leg-press': { avoid: 'Going so low that your hips roll off the pad.', instead: 'Stop while your lower back is still flat on the pad.', also: 'Locking your knees hard at the top.', from: 'end', pose: { hip: [74, 106], foot: [96, 100], round: 9, hand: [68, 112] }, spot: 'lower_back' },
  'back-squat': { avoid: 'Tipping forward with a round back.', instead: 'Brace your belly and keep your chest up.', also: 'Heels lifting off the floor.', from: 'end', pose: { torso: 58, round: 9, neck: 15, hand: [111, 87] }, spot: 'back' },
  'bodyweight-squat': { avoid: 'Heels coming up, with your weight on your toes.', instead: 'Keep the whole foot on the floor. Go less deep if you have to.', also: 'Looking down and rounding your back.', from: 'end', pose: { hip: [84, 110], foot: [98, 135], toe: 48 }, spot: 'foot' },
  'romanian-deadlift': { avoid: 'Rounding your back to reach lower.', instead: 'Keep your back straight and stop when your hamstrings feel tight.', also: 'Bending your knees more and more, like a squat.', from: 'end', pose: { round: 12, neck: 25 }, spot: 'back' },
  deadlift: { avoid: 'Lifting with a round back.', instead: 'Back straight, chest up and belly tight before the bar leaves the floor.', also: 'Letting the bar drift away from your legs.', from: 'start', pose: { round: 12, neck: 25 }, spot: 'back' },
  'hip-thrust': OVERARCHED_THRUST,
  'dumbbell-hip-thrust': OVERARCHED_THRUST,
  'glute-bridge': { avoid: 'Pushing so high that your back arches.', instead: 'Stop when your knees, hips and shoulders line up.', also: 'Pushing through your toes. Use your heels.', from: 'end', pose: { hip: [96, 108], torso: -128, round: -10 }, spot: 'lower_back' },
  'split-squat': { avoid: 'Leaning far over your front leg.', instead: 'Drop straight down with your chest up and back straight.', also: 'Front knee falling inwards.', from: 'end', pose: { torso: 32, round: 7, hand: [118, 119] }, spot: 'back' },
  'reverse-lunge': { avoid: 'A short step, so your front knee shoots past your toes.', instead: 'Step back far enough to keep your front shin almost upright.', also: 'Front knee falling inwards.', from: 'end', pose: { hip: [98, 108], foot: [108, 144], foot2: [80, 139], hand: [105, 103] }, spot: 'knee' },
  'step-up': { avoid: 'Throwing your body forward to get up.', instead: 'Stand tall and push through the top foot.', also: 'Bouncing off the foot on the floor.', from: 'start', pose: { torso: 36, round: 7, hand: [128, 92] }, spot: 'back' },
  'machine-chest-press': { avoid: 'Shoulders and back coming off the pad.', instead: 'Keep your shoulder blades on the pad the whole time.', also: 'Elbows as high as your shoulders. Keep them a little lower.', from: 'end', pose: { torso: 14, round: 9, neck: 15, hand: [132, 66] }, spot: 'back' },
  'bench-press': { avoid: 'Lifting your hips off the bench.', instead: 'Hips, shoulder blades and feet stay planted.', also: 'Bouncing the bar off your chest.', from: 'start', pose: { hip: [107, 94], torso: -104, round: -8 }, spot: 'lower_back' },
  'dumbbell-bench': { avoid: 'Letting the dumbbells drift over your face.', instead: 'Press straight up, above your shoulders.', also: 'Elbows straight out to the sides. Keep them at about 45 degrees.', from: 'end', pose: { hand: [43, 63] }, spot: 'hand' },
  'incline-dumbbell-press': { avoid: 'Arching so much that it turns into a flat press.', instead: 'Keep your hips and upper back on the bench.', also: 'Setting the bench too upright, which moves the work to your shoulders.', from: 'end', pose: { hip: [103, 102], torso: -60, round: -9 }, spot: 'lower_back' },
  'floor-press': { avoid: 'Letting the weights drift towards your head.', instead: 'Press straight up, above your shoulders.', also: 'Bouncing your elbows off the floor.', from: 'end', pose: { hand: [33, 100] }, spot: 'hand' },
  'push-up': { avoid: 'Letting your hips sag.', instead: 'Squeeze your glutes and belly so your body is one straight line.', also: 'Elbows straight out to the sides. Keep them at about 45 degrees.', from: 'start', pose: { hip: [92, 128], torso: 56, round: -6 }, spot: 'hip' },
  'incline-push-up': { avoid: 'Letting your hips sag towards the table.', instead: 'Keep your body straight, like a plank.', also: 'Shrugging your shoulders up to your ears.', ...SAGGING_LEAN },
  'close-incline-push-up': { avoid: 'Letting your hips sag towards the table.', instead: 'Keep your body straight, like a plank.', also: 'Elbows opening out to the sides.', ...SAGGING_LEAN },
  'pec-deck': { avoid: 'Rounding your shoulders forward to squeeze harder.', instead: 'Back on the pad and chest open. Only your arms move.', also: 'Letting the weight pull your arms too far back.', from: 'end', pose: { torso: 14, round: 9, neck: 15, hand: [133, 68] }, spot: 'back' },
  'dumbbell-fly': { avoid: 'Going so low that your shoulders take the load.', instead: 'Stop when your hands are level with your chest.', also: 'Straight arms. Keep a soft bend in your elbows.', from: 'start', pose: { hand: [67, 122] }, spot: 'hand' },
  'dumbbell-shoulder-press': { avoid: 'Arching your lower back to push the weight up.', instead: 'Ribs down and back straight. Use less weight if you have to.', also: 'Letting the dumbbells drift forward.', from: 'end', pose: { torso: -14, round: -10, hand: [80, 15] }, spot: 'lower_back' },
  'overhead-press': { avoid: 'Leaning back and arching your lower back.', instead: 'Squeeze your glutes and keep your ribs down.', also: 'Pushing the bar around your face in a curve.', from: 'end', pose: { torso: -14, round: -10, hand: [92, -13] }, spot: 'lower_back' },
  'pike-push-up': { avoid: 'Letting your hips drop, so it becomes a normal push-up.', instead: 'Keep your hips high the whole time.', also: 'Landing on your head. Stop just above the floor.', from: 'start', pose: { hip: [94, 96], torso: 110, foot: [48, 139] }, spot: 'hip' },
  'cable-row': { avoid: 'Swinging your body back to move the weight.', instead: 'Sit tall with a straight back. Only your arms move.', also: 'Shoulders up by your ears.', from: 'end', pose: { torso: -34, hand: [70, 93] }, spot: 'back' },
  'barbell-row': { avoid: 'Rounding your back.', instead: 'Keep your back straight, chest out and belly tight.', also: 'Standing up a little more with every rep.', from: 'start', pose: { round: 12, neck: 22 }, spot: 'back' },
  'dumbbell-row': { avoid: 'Rounding your back.', instead: 'Keep your back straight and level, like a table.', also: 'Turning your chest up to the side as you pull.', from: 'start', pose: { round: 12, neck: 22 }, spot: 'back' },
  'table-row': { avoid: 'Letting your hips hang down.', instead: 'Squeeze your glutes and pull your body up in one straight line.', also: 'Pulling with a jerk.', from: 'end', pose: { hip: [95, 132], torso: -50 }, spot: 'hip' },
  'lat-pulldown': { avoid: 'Leaning far back and pulling with your body weight.', instead: 'Sit tall and bring your elbows down to your sides.', also: 'Pulling the bar down behind your neck.', from: 'end', pose: { torso: -38, hand: [80, 68] }, spot: 'back' },
  'pull-up': { avoid: 'Stopping halfway.', instead: 'Start with long arms and finish with your chin over the bar.', also: 'Swinging your legs to get up.', from: 'end', pose: { hip: [100, 68], foot: [106, 135] }, spot: 'elbow' },
  'dumbbell-pullover': { avoid: 'Arching your back to reach further.', instead: 'Keep your ribs down and stop when you feel a stretch.', also: 'Bending your elbows more and more.', from: 'start', pose: { hip: [107, 96], torso: -102, round: -9 }, spot: 'lower_back' },
  'prone-y-raise': { avoid: 'Lifting your head and looking forward.', instead: 'Look at the floor and keep your neck long.', also: 'Swinging your arms up.', from: 'end', pose: { neck: -45 }, spot: 'neck' },
  superman: { avoid: 'Throwing your head back.', instead: 'Look at the floor and keep your neck long.', also: 'Jerking up. Lift slowly and hold.', from: 'end', pose: { neck: -48 }, spot: 'neck' },
  'lateral-raise': { avoid: 'Lifting your hands above your shoulders.', instead: 'Stop at shoulder height.', also: 'Swinging your body. Use a lighter weight.', from: 'end', pose: { hand: [157, 9] }, spot: 'hand' },
  'reverse-fly': { avoid: 'Rounding your back.', instead: 'Hinge at your hips with a straight back.', also: 'Swinging the weights up.', from: 'end', pose: { round: 12, neck: 22 }, spot: 'back' },
  'prone-t-raise': { avoid: 'Lifting your head and looking forward.', instead: 'Look at the floor and keep your neck long.', also: 'Bending your elbows to lift higher.', from: 'end', pose: { neck: -45 }, spot: 'neck' },
  'dumbbell-curl': { avoid: 'Leaning back to swing the weight up.', instead: 'Stand still with a straight back. Use a lighter weight if you need to swing.', also: 'Dropping the weight quickly on the way down.', from: 'end', pose: { torso: -17, round: -7, hand: [102, 40] }, spot: 'lower_back' },
  'hammer-curl': { avoid: 'Letting your elbows move forward.', instead: 'Keep your elbows beside your ribs.', also: 'Leaning back to swing the weight up.', from: 'end', pose: { hand: [114, 20] }, spot: 'elbow' },
  'cable-pushdown': { avoid: 'Leaning over and pushing with your body weight.', instead: 'Stand tall with a straight back and your elbows at your sides.', also: 'Elbows drifting forwards and backwards.', from: 'end', pose: { torso: 32, round: 8, hand: [124, 84] }, spot: 'back' },
  'overhead-triceps': { avoid: 'Arching your lower back.', instead: 'Belly tight and back straight.', also: 'Elbows opening out to the sides.', from: 'end', pose: { torso: -14, round: -10, hand: [78, 15] }, spot: 'lower_back' },
  'dumbbell-kickback': { avoid: 'Rounding your back.', instead: 'Hinge at your hips with a straight back.', also: 'Swinging your whole arm. Only your forearm moves.', from: 'end', pose: { round: 12, neck: 22 }, spot: 'back' },
  'leg-curl': { avoid: 'Lifting your hips off the bench.', instead: 'Press your hips down and use less weight.', also: 'Letting the weight drop on the way back.', from: 'end', pose: { hip: [98, 91], torso: 107, foot: [68, 68] }, spot: 'hip' },
  'single-leg-bridge': { avoid: 'Letting your hips sag or twist.', instead: 'Keep both hips high and level.', also: 'Pushing through your toes. Use your heel.', from: 'end', pose: { hip: [96, 131], torso: -98, hand: [99, 146], foot2: [150, 98] }, spot: 'hip' },
  'leg-extension': { avoid: 'Lifting off the seat to kick the weight up.', instead: 'Hold the handles and stay down in the seat.', also: 'Letting the weight drop on the way back.', from: 'end', pose: { hip: [82, 92], hand: [86, 93], foot: [146, 92] }, spot: 'hip' },
  'calf-raise': { avoid: 'Bending your knees to bounce up.', instead: 'Keep your legs straight and rise slowly.', also: 'Rushing. Pause for a moment at the top.', from: 'end', pose: { hip: [96, 72], hand: [104, 68] }, spot: 'knee' },
  'donkey-kick': { avoid: 'Arching your lower back to kick higher.', instead: 'Belly tight. Stop when your thigh is level with your back.', also: 'Leaning over to one side.', from: 'end', pose: { round: -12, foot: [52, 52] }, spot: 'lower_back' },
  'cable-kickback': { avoid: 'Arching your back to swing your leg further.', instead: 'Keep your back straight and move only your leg.', also: 'Letting the cable pull your foot back fast.', from: 'end', pose: { torso: 24, round: -12, foot: [44, 118] }, spot: 'lower_back' },
  plank: { avoid: 'Letting your hips sag.', instead: 'Squeeze your glutes. Stop the set when you cannot hold the line.', also: 'Hips high in the air, like a tent.', from: 'start', pose: { hip: [93, 139], torso: 67, round: -6 }, spot: 'hip' },
  'dead-bug': { avoid: 'Your lower back lifting off the floor.', instead: 'Press it down. Move your leg less far if it lifts.', also: 'Going fast. Each rep takes about four seconds.', from: 'end', pose: { round: -11 }, spot: 'lower_back' },
  crunch: { avoid: 'Pulling your head forward with your hands.', instead: 'Keep your hands light and your chin away from your chest.', also: 'Sitting all the way up.', from: 'end', pose: { neck: 48 }, spot: 'neck' },
  'leg-raise': { avoid: 'Your lower back lifting off the floor.', instead: 'Press it down. Stop lowering your legs when it starts to lift.', also: 'Letting your legs drop.', from: 'start', pose: { round: -11 }, spot: 'lower_back' },
}
