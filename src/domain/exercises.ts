import type { Joint, Muscle, Setup } from './types'

export type Pattern =
  | 'squat'
  | 'hinge'
  | 'lunge'
  | 'push_h'
  | 'chest_fly'
  | 'push_v'
  | 'pull_h'
  | 'pull_v'
  | 'back_ext'
  | 'side_delt'
  | 'rear_delt'
  | 'biceps'
  | 'triceps'
  | 'hamstring'
  | 'quad'
  | 'glute_iso'
  | 'calf'
  | 'core'

export type LoadType = 'barbell' | 'dumbbells' | 'machine' | 'bodyweight'

export interface Exercise {
  id: string
  name: string
  pattern: Pattern
  load: LoadType
  setups: Setup[]
  /** First muscle is the main one. */
  muscles: Muscle[]
  /** First-session load for a beginner man, as a share of body weight. Per hand for dumbbells. */
  startRatio: number
  /** Smallest sensible jump in kg. */
  step: number
  stresses: Joint[]
  beginnerFriendly: boolean
  timed?: true
  cues: [string, string, string]
}

const GYM: Setup[] = ['gym']
const DB: Setup[] = ['gym', 'dumbbells']
const ANY: Setup[] = ['gym', 'dumbbells', 'bodyweight']
const HOME: Setup[] = ['bodyweight']
/** Floor exercises that a machine does better. Gym plans leave them out. */
const NO_MACHINES: Setup[] = ['dumbbells', 'bodyweight']

/** Order matters: within a pattern, the first suitable exercise is the default pick. */
export const EXERCISES: Exercise[] = [
  { id: 'goblet-squat', name: 'Goblet squat', pattern: 'squat', load: 'dumbbells', setups: DB, muscles: ['quads', 'glutes', 'core'], startRatio: 0.16, step: 2, stresses: ['knee'], beginnerFriendly: true, cues: ['Hold one dumbbell upright against your chest.', 'Sit down between your hips, knees following your toes.', 'Stand up by pushing the whole foot into the floor.'] },
  { id: 'leg-press', name: 'Leg press', pattern: 'squat', load: 'machine', setups: GYM, muscles: ['quads', 'glutes'], startRatio: 0.7, step: 5, stresses: [], beginnerFriendly: true, cues: ['Feet shoulder-width in the middle of the plate.', 'Lower until your hips are about to roll off the pad, then stop.', 'Press up without locking your knees hard.'] },
  { id: 'hack-squat', name: 'Hack squat machine', pattern: 'squat', load: 'machine', setups: GYM, muscles: ['quads', 'glutes'], startRatio: 0.25, step: 5, stresses: ['knee'], beginnerFriendly: true, cues: ['Back flat on the pad, shoulders under the shoulder pads.', 'Sit down slowly until your thighs are level with the plate.', 'Push through your whole foot. The kilos are the plates you add, without the sled.'] },
  { id: 'back-squat', name: 'Barbell back squat', pattern: 'squat', load: 'barbell', setups: GYM, muscles: ['quads', 'glutes', 'core'], startRatio: 0.4, step: 2.5, stresses: ['knee', 'lower_back'], beginnerFriendly: false, cues: ['Rest the bar on your upper back, not your neck.', 'Brace your belly before you go down.', 'Go as deep as you can while your back stays flat.'] },
  { id: 'bodyweight-squat', name: 'Bodyweight squat', pattern: 'squat', load: 'bodyweight', setups: HOME, muscles: ['quads', 'glutes'], startRatio: 0, step: 2, stresses: ['knee'], beginnerFriendly: true, cues: ['Feet a little wider than your hips.', 'Reach your arms forward for balance as you sit.', 'Take two seconds on the way down.'] },
  { id: 'romanian-deadlift', name: 'Dumbbell Romanian deadlift', pattern: 'hinge', load: 'dumbbells', setups: DB, muscles: ['hamstrings', 'glutes', 'back'], startRatio: 0.14, step: 2, stresses: ['lower_back'], beginnerFriendly: true, cues: ['Push your hips back as if closing a door behind you.', 'Keep the dumbbells close to your legs.', 'Stop when your hamstrings feel tight, then stand tall.'] },
  { id: 'deadlift', name: 'Barbell deadlift', pattern: 'hinge', load: 'barbell', setups: GYM, muscles: ['hamstrings', 'glutes', 'back'], startRatio: 0.5, step: 2.5, stresses: ['lower_back'], beginnerFriendly: false, cues: ['Bar over the middle of your foot.', 'Flat back, chest up, arms straight.', 'Push the floor away. The bar stays against your legs.'] },
  { id: 'hip-thrust-machine', name: 'Hip thrust machine', pattern: 'hinge', load: 'machine', setups: GYM, muscles: ['glutes', 'hamstrings'], startRatio: 0.4, step: 5, stresses: [], beginnerFriendly: true, cues: ['Upper back on the pad and the belt or pad across your hips.', 'Push through your heels until your hips are level with your knees.', 'Squeeze for one second, then lower slowly.'] },
  { id: 'hip-thrust', name: 'Barbell hip thrust', pattern: 'hinge', load: 'barbell', setups: GYM, muscles: ['glutes', 'hamstrings'], startRatio: 0.5, step: 5, stresses: [], beginnerFriendly: true, cues: ['Upper back on the bench, bar across your hips with a pad.', 'Tuck your chin and look forward.', 'Finish with your hips level with your knees and squeeze.'] },
  { id: 'dumbbell-hip-thrust', name: 'Dumbbell hip thrust', pattern: 'hinge', load: 'dumbbells', setups: ['dumbbells'], muscles: ['glutes', 'hamstrings'], startRatio: 0.2, step: 2, stresses: [], beginnerFriendly: true, cues: ['Upper back on a sofa or bench, one dumbbell across your hips.', 'Tuck your chin and look forward.', 'Finish with your hips level with your knees and squeeze.'] },
  { id: 'glute-bridge', name: 'Glute bridge', pattern: 'hinge', load: 'bodyweight', setups: NO_MACHINES, muscles: ['glutes', 'hamstrings'], startRatio: 0, step: 2, stresses: [], beginnerFriendly: true, cues: ['Lie on your back with your heels close to your hips.', 'Lift until knees, hips and shoulders line up.', 'Hold the top for one second.'] },
  { id: 'split-squat', name: 'Dumbbell split squat', pattern: 'lunge', load: 'dumbbells', setups: DB, muscles: ['quads', 'glutes'], startRatio: 0.08, step: 2, stresses: ['knee'], beginnerFriendly: true, cues: ['Take a long step and keep that stance for the whole set.', 'Drop straight down until the back knee is near the floor.', 'Count the reps for each leg.'] },
  { id: 'single-leg-press', name: 'Single-leg press', pattern: 'lunge', load: 'machine', setups: GYM, muscles: ['quads', 'glutes'], startRatio: 0.3, step: 5, stresses: [], beginnerFriendly: true, cues: ['Sit in the leg press with one foot in the middle of the plate.', 'Keep the other foot on the floor and lower slowly.', 'Count the reps for each leg.'] },
  { id: 'reverse-lunge', name: 'Reverse lunge', pattern: 'lunge', load: 'bodyweight', setups: HOME, muscles: ['quads', 'glutes'], startRatio: 0, step: 2, stresses: ['knee'], beginnerFriendly: true, cues: ['Step backwards, not forwards.', 'Keep most of your weight on the front foot.', 'Count the reps for each leg.'] },
  { id: 'step-up', name: 'Low step-up', pattern: 'lunge', load: 'bodyweight', setups: NO_MACHINES, muscles: ['glutes', 'quads'], startRatio: 0, step: 2, stresses: [], beginnerFriendly: true, cues: ['Use a step below knee height.', 'Push through the top foot, not the one on the floor.', 'Count the reps for each leg.'] },
  { id: 'machine-chest-press', name: 'Machine chest press', pattern: 'push_h', load: 'machine', setups: GYM, muscles: ['chest', 'triceps', 'shoulders'], startRatio: 0.3, step: 5, stresses: [], beginnerFriendly: true, cues: ['Set the seat so the handles are at mid-chest.', 'Shoulder blades back against the pad.', 'Press out, then take two seconds to come back.'] },
  { id: 'incline-machine-press', name: 'Incline chest press machine', pattern: 'push_h', load: 'machine', setups: GYM, muscles: ['chest', 'shoulders', 'triceps'], startRatio: 0.25, step: 5, stresses: ['shoulder'], beginnerFriendly: true, cues: ['Set the seat so the handles are beside your upper chest.', 'Press up and forward without locking your elbows hard.', 'Take two seconds to come back.'] },
  { id: 'bench-press', name: 'Barbell bench press', pattern: 'push_h', load: 'barbell', setups: GYM, muscles: ['chest', 'triceps', 'shoulders'], startRatio: 0.4, step: 2.5, stresses: ['shoulder', 'wrist'], beginnerFriendly: false, cues: ['Squeeze your shoulder blades into the bench.', 'Touch the bar to your lower chest.', 'Use the safety arms or ask for a spotter.'] },
  { id: 'dumbbell-bench', name: 'Dumbbell bench press', pattern: 'push_h', load: 'dumbbells', setups: DB, muscles: ['chest', 'triceps', 'shoulders'], startRatio: 0.13, step: 2, stresses: ['shoulder'], beginnerFriendly: true, cues: ['Start with the dumbbells above your shoulders.', 'Elbows at about 45 degrees from your body.', 'Lower until you feel a light stretch in the chest.'] },
  { id: 'incline-dumbbell-press', name: 'Incline dumbbell press', pattern: 'push_h', load: 'dumbbells', setups: DB, muscles: ['chest', 'shoulders', 'triceps'], startRatio: 0.11, step: 2, stresses: ['shoulder'], beginnerFriendly: true, cues: ['Set the bench to about 30 degrees.', 'Start with the dumbbells beside your upper chest.', 'Press up and slightly together.'] },
  { id: 'floor-press', name: 'Dumbbell floor press', pattern: 'push_h', load: 'dumbbells', setups: DB, muscles: ['chest', 'triceps'], startRatio: 0.13, step: 2, stresses: [], beginnerFriendly: true, cues: ['Lie on the floor with your knees bent.', 'Lower until your upper arms touch the floor, then pause.', 'Press up. The floor keeps your shoulders in a safe range.'] },
  { id: 'push-up', name: 'Push-up', pattern: 'push_h', load: 'bodyweight', setups: HOME, muscles: ['chest', 'triceps', 'core'], startRatio: 0, step: 2, stresses: ['wrist', 'shoulder'], beginnerFriendly: true, cues: ['Hands on a bench or table if the floor is too hard.', 'Body in one straight line from head to heels.', 'Chest goes down first, not your hips.'] },
  { id: 'incline-push-up', name: 'High incline push-up', pattern: 'push_h', load: 'bodyweight', setups: NO_MACHINES, muscles: ['chest', 'triceps'], startRatio: 0, step: 2, stresses: [], beginnerFriendly: true, cues: ['Hands on a table or kitchen counter, wrists straight on the edge.', 'Lean in with a straight body.', 'Stay in the range that feels comfortable.'] },
  { id: 'pec-deck', name: 'Pec deck', pattern: 'chest_fly', load: 'machine', setups: GYM, muscles: ['chest'], startRatio: 0.3, step: 5, stresses: [], beginnerFriendly: true, cues: ['Set the seat so your hands are at chest height.', 'Bring the handles together in front of you.', 'Open slowly and stop when your chest feels stretched.'] },
  { id: 'cable-fly', name: 'Cable chest fly', pattern: 'chest_fly', load: 'machine', setups: GYM, muscles: ['chest', 'shoulders'], startRatio: 0.07, step: 2.5, stresses: ['shoulder'], beginnerFriendly: true, cues: ['Stand between two high pulleys with the same weight on both sides.', 'Step forward and bring your hands together in front of your chest.', 'Open slowly with soft elbows. The kilos are for each side.'] },
  { id: 'dumbbell-fly', name: 'Dumbbell fly', pattern: 'chest_fly', load: 'dumbbells', setups: DB, muscles: ['chest'], startRatio: 0.07, step: 1, stresses: ['shoulder'], beginnerFriendly: true, cues: ['Lie down with the dumbbells above your chest, palms facing.', 'Open your arms wide with soft elbows.', 'Close them as if you were hugging a tree.'] },
  { id: 'machine-shoulder-press', name: 'Shoulder press machine', pattern: 'push_v', load: 'machine', setups: GYM, muscles: ['shoulders', 'triceps'], startRatio: 0.2, step: 5, stresses: ['shoulder'], beginnerFriendly: true, cues: ['Set the seat so the handles are level with your shoulders.', 'Press up without lifting your back off the pad.', 'Lower slowly until your hands are beside your ears.'] },
  { id: 'dumbbell-shoulder-press', name: 'Seated dumbbell shoulder press', pattern: 'push_v', load: 'dumbbells', setups: DB, muscles: ['shoulders', 'triceps'], startRatio: 0.09, step: 2, stresses: ['shoulder'], beginnerFriendly: true, cues: ['Sit with your back supported.', 'Start at ear height, palms forward.', 'Press up without arching your lower back.'] },
  { id: 'overhead-press', name: 'Barbell overhead press', pattern: 'push_v', load: 'barbell', setups: GYM, muscles: ['shoulders', 'triceps', 'core'], startRatio: 0.27, step: 2.5, stresses: ['shoulder', 'lower_back', 'wrist'], beginnerFriendly: false, cues: ['Bar at your collarbone, squeeze your glutes.', 'Move your head back, then press straight up.', 'Finish with the bar over the middle of your feet.'] },
  { id: 'pike-push-up', name: 'Pike push-up', pattern: 'push_v', load: 'bodyweight', setups: HOME, muscles: ['shoulders', 'triceps'], startRatio: 0, step: 2, stresses: ['shoulder', 'wrist'], beginnerFriendly: true, cues: ['Hips high, body shaped like an upside-down V.', 'Lower your head in front of your hands.', 'Put your hands on a bench if the floor is too hard.'] },
  { id: 'cable-row', name: 'Seated cable row', pattern: 'pull_h', load: 'machine', setups: GYM, muscles: ['back', 'biceps'], startRatio: 0.35, step: 5, stresses: [], beginnerFriendly: true, cues: ['Sit tall with a small bend in your knees.', 'Pull the handle to your belly button.', 'Squeeze your shoulder blades, then let your arms go long.'] },
  { id: 'machine-row', name: 'Chest-supported row machine', pattern: 'pull_h', load: 'machine', setups: GYM, muscles: ['back', 'biceps'], startRatio: 0.35, step: 5, stresses: [], beginnerFriendly: true, cues: ['Set the seat so the handles are at chest height.', 'Keep your chest on the pad and pull your elbows back.', 'Squeeze your shoulder blades, then let your arms go long.'] },
  { id: 'barbell-row', name: 'Barbell row', pattern: 'pull_h', load: 'barbell', setups: GYM, muscles: ['back', 'biceps'], startRatio: 0.37, step: 2.5, stresses: ['lower_back'], beginnerFriendly: false, cues: ['Hinge forward until your chest faces the floor.', 'Pull the bar to your lower ribs.', 'If you need to swing, take weight off.'] },
  { id: 'dumbbell-row', name: 'One-arm dumbbell row', pattern: 'pull_h', load: 'dumbbells', setups: DB, muscles: ['back', 'biceps'], startRatio: 0.16, step: 2, stresses: [], beginnerFriendly: true, cues: ['One hand and one knee on the bench, back flat.', 'Pull your elbow towards your hip.', 'Count the reps for each arm.'] },
  { id: 'table-row', name: 'Table row', pattern: 'pull_h', load: 'bodyweight', setups: HOME, muscles: ['back', 'biceps'], startRatio: 0, step: 2, stresses: [], beginnerFriendly: true, cues: ['Lie under a heavy, stable table and hold the edge.', 'Keep your body straight as you pull your chest up.', 'Bend your knees to make it easier.'] },
  { id: 'lat-pulldown', name: 'Lat pulldown', pattern: 'pull_v', load: 'machine', setups: GYM, muscles: ['back', 'biceps'], startRatio: 0.4, step: 5, stresses: [], beginnerFriendly: true, cues: ['Hands a little wider than your shoulders.', 'Pull the bar to your upper chest, elbows down.', 'Control the way up until your arms are long.'] },
  { id: 'close-grip-pulldown', name: 'Close-grip lat pulldown', pattern: 'pull_v', load: 'machine', setups: GYM, muscles: ['back', 'biceps'], startRatio: 0.4, step: 5, stresses: [], beginnerFriendly: true, cues: ['Use the narrow handle, palms facing each other.', 'Pull it to your upper chest with your elbows close to you.', 'Control the way up until your arms are long.'] },
  { id: 'pull-up', name: 'Pull-up', pattern: 'pull_v', load: 'bodyweight', setups: GYM, muscles: ['back', 'biceps'], startRatio: 0, step: 2.5, stresses: ['shoulder'], beginnerFriendly: false, cues: ['Start from a dead hang.', 'Pull your elbows to your sides.', 'Chin over the bar, then lower slowly.'] },
  { id: 'dumbbell-pullover', name: 'Dumbbell pullover', pattern: 'pull_v', load: 'dumbbells', setups: ['dumbbells'], muscles: ['back', 'chest'], startRatio: 0.13, step: 2, stresses: ['shoulder'], beginnerFriendly: true, cues: ['Lie down with one dumbbell above your chest.', 'Lower it behind your head with soft elbows.', 'Pull back with your lats, not your arms.'] },
  { id: 'prone-y-raise', name: 'Lying Y raise', pattern: 'pull_v', load: 'bodyweight', setups: NO_MACHINES, muscles: ['back', 'shoulders'], startRatio: 0, step: 1, stresses: [], beginnerFriendly: true, cues: ['Lie face down with your arms in a Y.', 'Lift your arms with your thumbs up.', 'Hold the top for one second.'] },
  { id: 'back-extension', name: 'Back extension machine', pattern: 'back_ext', load: 'machine', setups: GYM, muscles: ['back', 'glutes'], startRatio: 0.3, step: 5, stresses: ['lower_back'], beginnerFriendly: true, cues: ['Sit with your hips against the pad and your feet on the plate.', 'Push back slowly with a straight back.', 'Stop when you are leaning back a little, then return slowly.'] },
  { id: 'superman', name: 'Superman', pattern: 'back_ext', load: 'bodyweight', setups: NO_MACHINES, muscles: ['back', 'glutes'], startRatio: 0, step: 1, stresses: ['lower_back'], beginnerFriendly: true, cues: ['Lie face down with your arms in front of you.', 'Lift your arms, chest and legs a little off the floor.', 'Hold for two seconds and keep looking down.'] },
  { id: 'lateral-raise', name: 'Lateral raise', pattern: 'side_delt', load: 'dumbbells', setups: DB, muscles: ['shoulders'], startRatio: 0.05, step: 1, stresses: [], beginnerFriendly: true, cues: ['Lean forward a little with soft elbows.', 'Lift to shoulder height and no higher.', 'Lower slowly. Light weight is normal here.'] },
  { id: 'reverse-pec-deck', name: 'Reverse pec deck', pattern: 'rear_delt', load: 'machine', setups: GYM, muscles: ['shoulders', 'back'], startRatio: 0.15, step: 5, stresses: [], beginnerFriendly: true, cues: ['Sit facing the machine with your chest on the pad.', 'Open your arms wide with soft elbows, at shoulder height.', 'Come back slowly and do not let the weights touch.'] },
  { id: 'reverse-fly', name: 'Bent-over reverse fly', pattern: 'rear_delt', load: 'dumbbells', setups: DB, muscles: ['shoulders', 'back'], startRatio: 0.04, step: 1, stresses: [], beginnerFriendly: true, cues: ['Hinge forward with a flat back and let the weights hang.', 'Lift your arms out to the sides.', 'Lead with your elbows and lower slowly.'] },
  { id: 'prone-t-raise', name: 'Lying T raise', pattern: 'side_delt', load: 'bodyweight', setups: HOME, muscles: ['shoulders', 'back'], startRatio: 0, step: 1, stresses: [], beginnerFriendly: true, cues: ['Lie face down with your arms straight out to the sides.', 'Lift your arms by squeezing your shoulder blades.', 'Hold the top for one second.'] },
  { id: 'dumbbell-curl', name: 'Dumbbell curl', pattern: 'biceps', load: 'dumbbells', setups: DB, muscles: ['biceps'], startRatio: 0.08, step: 1, stresses: [], beginnerFriendly: true, cues: ['Elbows stay beside your ribs.', 'Turn your palms up as you lift.', 'Lower for two full seconds.'] },
  { id: 'cable-curl', name: 'Cable curl', pattern: 'biceps', load: 'machine', setups: GYM, muscles: ['biceps'], startRatio: 0.15, step: 2.5, stresses: [], beginnerFriendly: true, cues: ['Stand close to a low pulley and hold the bar with your palms up.', 'Lift the bar to your chest. Your elbows stay beside your ribs.', 'Lower for two full seconds.'] },
  { id: 'hammer-curl', name: 'Hammer curl', pattern: 'biceps', load: 'dumbbells', setups: DB, muscles: ['biceps'], startRatio: 0.08, step: 1, stresses: [], beginnerFriendly: true, cues: ['Hold the dumbbells with your palms facing each other.', 'Lift without moving your elbows.', 'Lower until your arms are straight.'] },
  { id: 'cable-pushdown', name: 'Cable triceps pushdown', pattern: 'triceps', load: 'machine', setups: GYM, muscles: ['triceps'], startRatio: 0.17, step: 2.5, stresses: [], beginnerFriendly: true, cues: ['Elbows locked to your sides.', 'Push down until your arms are straight.', 'Only your forearms move.'] },
  { id: 'seated-dip', name: 'Seated dip machine', pattern: 'triceps', load: 'machine', setups: GYM, muscles: ['triceps', 'chest'], startRatio: 0.3, step: 5, stresses: ['shoulder'], beginnerFriendly: true, cues: ['Sit with your back on the pad and hold the handles beside you.', 'Push down until your arms are straight.', 'Come up slowly and stop when your elbows are at 90 degrees.'] },
  { id: 'overhead-triceps', name: 'Dumbbell overhead triceps extension', pattern: 'triceps', load: 'dumbbells', setups: DB, muscles: ['triceps'], startRatio: 0.09, step: 1, stresses: ['shoulder'], beginnerFriendly: true, cues: ['Hold one dumbbell with both hands above your head.', 'Lower it behind your head, elbows pointing up.', 'Straighten your arms without arching your back.'] },
  { id: 'dumbbell-kickback', name: 'Dumbbell kickback', pattern: 'triceps', load: 'dumbbells', setups: DB, muscles: ['triceps'], startRatio: 0.05, step: 1, stresses: [], beginnerFriendly: true, cues: ['Hinge forward with your upper arm beside your body.', 'Straighten your arm behind you.', 'Pause for one second at the end.'] },
  { id: 'close-incline-push-up', name: 'Close-hand incline push-up', pattern: 'triceps', load: 'bodyweight', setups: HOME, muscles: ['triceps', 'chest'], startRatio: 0, step: 2, stresses: [], beginnerFriendly: true, cues: ['Hands close together on the edge of a table or counter.', 'Keep your elbows near your ribs.', 'Push away until your arms are straight.'] },
  { id: 'leg-curl', name: 'Leg curl', pattern: 'hamstring', load: 'machine', setups: GYM, muscles: ['hamstrings'], startRatio: 0.25, step: 2.5, stresses: [], beginnerFriendly: true, cues: ['Line up your knees with the machine’s pivot.', 'Curl all the way in.', 'Take three seconds to return.'] },
  { id: 'seated-leg-curl', name: 'Seated leg curl', pattern: 'hamstring', load: 'machine', setups: GYM, muscles: ['hamstrings'], startRatio: 0.25, step: 2.5, stresses: [], beginnerFriendly: true, cues: ['Line up your knees with the machine’s pivot and lock the thigh pad.', 'Pull your heels down and under the seat.', 'Take three seconds to return.'] },
  { id: 'single-leg-bridge', name: 'Single-leg glute bridge', pattern: 'hamstring', load: 'bodyweight', setups: HOME, muscles: ['hamstrings', 'glutes'], startRatio: 0, step: 2, stresses: [], beginnerFriendly: true, cues: ['Lie on your back with one foot down and the other leg straight.', 'Push through your heel and keep your hips level.', 'Count the reps for each leg.'] },
  { id: 'leg-extension', name: 'Leg extension', pattern: 'quad', load: 'machine', setups: GYM, muscles: ['quads'], startRatio: 0.27, step: 2.5, stresses: ['knee'], beginnerFriendly: true, cues: ['Line up your knees with the machine’s pivot.', 'Straighten your legs and pause.', 'Lower slowly and do not let the stack drop.'] },
  { id: 'machine-calf-raise', name: 'Calf raise machine', pattern: 'calf', load: 'machine', setups: GYM, muscles: ['calves'], startRatio: 0.4, step: 5, stresses: [], beginnerFriendly: true, cues: ['Shoulders under the pads, front of your feet on the step.', 'Go up as high as you can and pause.', 'Lower until you feel a stretch.'] },
  { id: 'calf-raise', name: 'Standing calf raise', pattern: 'calf', load: 'bodyweight', setups: NO_MACHINES, muscles: ['calves'], startRatio: 0, step: 2, stresses: [], beginnerFriendly: true, cues: ['Stand with the front of your feet on a step.', 'Go up as high as you can and pause.', 'Lower until you feel a stretch.'] },
  { id: 'hip-abduction', name: 'Hip abduction machine', pattern: 'glute_iso', load: 'machine', setups: GYM, muscles: ['glutes'], startRatio: 0.35, step: 5, stresses: [], beginnerFriendly: true, cues: ['Sit tall with the pads on the outside of your knees.', 'Push your knees apart as far as you can with control.', 'Come back slowly and do not let the weights touch.'] },
  { id: 'cable-kickback', name: 'Cable glute kickback', pattern: 'glute_iso', load: 'machine', setups: GYM, muscles: ['glutes', 'hamstrings'], startRatio: 0.08, step: 2.5, stresses: [], beginnerFriendly: true, cues: ['Strap the low cable to your ankle and hold the frame.', 'Push your leg straight back without arching your back.', 'Count the reps for each leg.'] },
  { id: 'donkey-kick', name: 'Donkey kick', pattern: 'glute_iso', load: 'bodyweight', setups: NO_MACHINES, muscles: ['glutes', 'hamstrings'], startRatio: 0, step: 1, stresses: ['wrist', 'knee'], beginnerFriendly: true, cues: ['Start on your hands and knees.', 'Push one heel up to the ceiling with the knee bent.', 'Count the reps for each leg.'] },
  { id: 'ab-crunch-machine', name: 'Ab crunch machine', pattern: 'core', load: 'machine', setups: GYM, muscles: ['core'], startRatio: 0.2, step: 5, stresses: ['lower_back'], beginnerFriendly: true, cues: ['Hold the handles and keep your feet still.', 'Curl your ribs towards your hips, using your belly and not your arms.', 'Breathe out as you curl, then return slowly.'] },
  { id: 'cable-crunch', name: 'Cable crunch', pattern: 'core', load: 'machine', setups: GYM, muscles: ['core'], startRatio: 0.2, step: 2.5, stresses: ['lower_back', 'knee'], beginnerFriendly: true, cues: ['Kneel in front of a high pulley and hold the rope beside your head.', 'Curl your elbows down towards your thighs.', 'Your hips stay still. Only your back bends.'] },
  { id: 'knee-raise', name: 'Captain’s chair knee raise', pattern: 'core', load: 'bodyweight', setups: GYM, muscles: ['core'], startRatio: 0, step: 1, stresses: ['lower_back', 'shoulder'], beginnerFriendly: true, cues: ['Back on the pad, forearms on the armrests, legs hanging.', 'Lift your knees to hip height, or a little higher.', 'Lower slowly without swinging.'] },
  { id: 'plank', name: 'Plank', pattern: 'core', load: 'bodyweight', setups: ANY, muscles: ['core'], startRatio: 0, step: 2.5, stresses: [], beginnerFriendly: true, timed: true, cues: ['Elbows under your shoulders.', 'Squeeze your glutes and pull your ribs down.', 'Stop the set when your hips start to drop.'] },
  { id: 'dead-bug', name: 'Dead bug', pattern: 'core', load: 'bodyweight', setups: ANY, muscles: ['core'], startRatio: 0, step: 1, stresses: [], beginnerFriendly: true, cues: ['Lie on your back, arms up, knees at 90 degrees.', 'Lower the opposite arm and leg together.', 'Your lower back stays on the floor.'] },
  { id: 'crunch', name: 'Crunch', pattern: 'core', load: 'bodyweight', setups: NO_MACHINES, muscles: ['core'], startRatio: 0, step: 1, stresses: [], beginnerFriendly: true, cues: ['Lie on your back with your knees bent.', 'Curl your shoulders off the floor, not your whole back.', 'Breathe out on the way up.'] },
  { id: 'leg-raise', name: 'Lying leg raise', pattern: 'core', load: 'bodyweight', setups: NO_MACHINES, muscles: ['core'], startRatio: 0, step: 1, stresses: ['lower_back'], beginnerFriendly: true, cues: ['Lie on your back with your hands beside your hips.', 'Lift your legs until they point at the ceiling.', 'Lower them slowly and keep your back on the floor.'] },
]

const byId = new Map(EXERCISES.map((e) => [e.id, e]))

export function exercise(id: string): Exercise {
  const found = byId.get(id)
  if (!found) throw new Error(`Unknown exercise: ${id}`)
  return found
}

export const BAR_KG = 20

export function loadLabel(load: LoadType): string {
  return { barbell: 'kg with bar', dumbbells: 'kg per dumbbell', machine: 'kg', bodyweight: 'kg added' }[load]
}
