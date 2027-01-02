import type { WarmUpMachine } from '../domain/types'
import type { Figure } from './rig'

const FLAT_BENCH: Figure['scene'] = [[40, 117, 118, 117, 9], [54, 121, 54, 150, 4], [106, 121, 106, 150, 4]]
const HIP_BENCH: Figure['scene'] = [[26, 113, 60, 113, 10], [32, 118, 32, 150, 4], [54, 118, 54, 150, 4]]
const SEAT: Figure['scene'] = [[66, 115, 98, 115, 8], [82, 119, 82, 150, 5]]
const SEAT_BACK: Figure['scene'] = [...SEAT, [62, 62, 66, 108, 7]]
const COUNTER: Figure['scene'] = [[136, 96, 184, 96, 6], [176, 99, 176, 150, 5]]

const DUMBBELL = { kind: 'dumbbell' } as const
const HIP_HINGE: Figure = { start: { hip: [98, 76.3], torso: 0, hand: [107, 79], foot: [100, 144] }, end: { hip: [84, 84], torso: 74, hand: [122, 118], foot: [100, 144] }, load: DUMBBELL }
const HIP_THRUST: Figure = { start: { hip: [92, 128], torso: -52, hand: [93, 117], foot: [134, 144] }, end: { hip: [100, 103], torso: -88, hand: [97, 92], foot: [134, 144] }, scene: HIP_BENCH }
const LYING_PRESS: Figure = { start: { hip: [108, 105], torso: -90, hand: [72, 91], foot: [140, 144] }, end: { hip: [108, 105], torso: -90, hand: [66, 59], foot: [140, 144] }, scene: FLAT_BENCH }
const LEAN_PUSH_UP: Figure = { start: { hip: [88, 86], torso: 35, hand: [141, 88], foot: [50, 140], toe: 60 }, end: { hip: [100, 97], torso: 50, hand: [141, 88], foot: [50, 140], toe: 60 }, scene: COUNTER }
const CURL: Figure = { start: { hip: [96, 76.3], torso: 0, hand: [103, 81], foot: [96, 144] }, end: { hip: [96, 76.3], torso: 0, hand: [113, 43], foot: [96, 144] }, load: DUMBBELL }
const LEG_PRESS: Figure['scene'] = [[66, 127, 26, 94, 8], [64, 128, 84, 132, 8], [72, 132, 72, 150, 5], [90, 146, 168, 92, 4]]
const PULLEY_MAST: Figure['scene'] = [[134, -18, 134, 150, 6]]

/** One moving drawing per exercise, keyed by exercise id. */
export const FIGURES: Record<string, Figure> = {
  'goblet-squat': { start: { hip: [96, 76.3], torso: 2, hand: [112, 48], foot: [98, 144] }, end: { hip: [78, 114], torso: 28, hand: [114, 88], foot: [98, 144] }, load: { kind: 'dumbbell', upright: true } },
  'leg-press': { start: { hip: [70, 114], torso: -50, hand: [68, 117], foot: [124, 82], toe: -125 }, end: { hip: [70, 114], torso: -50, hand: [68, 117], foot: [104, 95], toe: -125 }, load: { kind: 'sled' }, scene: LEG_PRESS },
  'back-squat': { start: { hip: [98, 76.3], torso: 4, hand: [97, 37], foot: [100, 144], elbow: -1 }, end: { hip: [80, 112], torso: 35, hand: [99, 75], foot: [100, 144], elbow: -1 }, load: { kind: 'plate', r: 15 } },
  'bodyweight-squat': { start: { hip: [96, 76.3], torso: 2, hand: [106, 80], foot: [98, 144] }, end: { hip: [78, 114], torso: 28, hand: [143, 74], foot: [98, 144] } },
  'romanian-deadlift': HIP_HINGE,
  deadlift: { start: { hip: [80, 104], torso: 56, hand: [117, 127], foot: [104, 144] }, end: { hip: [98, 76.3], torso: 0, hand: [107, 79], foot: [100, 144] }, load: { kind: 'plate', r: 18 } },
  'hip-thrust': { ...HIP_THRUST, load: { kind: 'plate', r: 14 } },
  'dumbbell-hip-thrust': { ...HIP_THRUST, load: DUMBBELL },
  'glute-bridge': { start: { hip: [100, 140], torso: -90, hand: [102, 146], foot: [128, 144] }, end: { hip: [96, 117], torso: -115, hand: [102, 146], foot: [128, 144] } },
  'split-squat': { start: { hip: [94, 86], torso: 3, hand: [96, 90], foot: [122, 144], foot2: [66, 139], toe2: 60 }, end: { hip: [94, 110], torso: 3, hand: [96, 113], foot: [122, 144], foot2: [66, 139], toe2: 60 }, load: DUMBBELL },
  'reverse-lunge': { start: { hip: [116, 76.3], torso: 0, hand: [123, 74], foot: [118, 144], foot2: [112, 144] }, end: { hip: [96, 110], torso: 4, hand: [103, 105], foot: [120, 144], foot2: [66, 139], toe2: 60 } },
  'step-up': { start: { hip: [98, 83], torso: 8, hand: [102, 86], foot: [126, 126], foot2: [90, 144] }, end: { hip: [124, 61], torso: 0, hand: [127, 64], foot: [126, 126], foot2: [120, 126] }, scene: [[112, 141, 158, 141, 18]] },
  'machine-chest-press': { start: { hip: [80, 104], torso: -4, hand: [95, 68], foot: [112, 144] }, end: { hip: [80, 104], torso: -4, hand: [122, 64], foot: [112, 144] }, load: { kind: 'lever', from: [112, 20] }, scene: SEAT_BACK },
  'bench-press': { ...LYING_PRESS, load: { kind: 'plate', r: 14 } },
  'dumbbell-bench': { ...LYING_PRESS, load: DUMBBELL },
  'incline-dumbbell-press': { start: { hip: [98, 110], torso: -48, hand: [80, 72], foot: [132, 144] }, end: { hip: [98, 110], torso: -48, hand: [69, 34], foot: [132, 144] }, load: DUMBBELL, scene: [[84, 117, 112, 117, 8], [87, 118, 52, 86, 8], [96, 120, 96, 150, 5]] },
  'floor-press': { start: { hip: [100, 140], torso: -90, hand: [67, 116], foot: [128, 144] }, end: { hip: [100, 140], torso: -90, hand: [58, 93], foot: [128, 144] }, load: DUMBBELL },
  'push-up': { start: { hip: [92, 114], torso: 71, hand: [133, 145], foot: [30, 138], toe: 80 }, end: { hip: [96, 134], torso: 86, hand: [133, 145], foot: [30, 138], toe: 80 } },
  'incline-push-up': LEAN_PUSH_UP,
  'close-incline-push-up': LEAN_PUSH_UP,
  'pec-deck': { start: { hip: [80, 104], torso: -4, hand: [84, 66], foot: [112, 144], arm: 0.4 }, end: { hip: [80, 104], torso: -4, hand: [121, 66], foot: [112, 144], arm: 1 }, load: { kind: 'handle' }, scene: SEAT_BACK },
  'dumbbell-fly': { start: { hip: [108, 105], torso: -90, hand: [66, 97], foot: [140, 144], arm: 0.4 }, end: { hip: [108, 105], torso: -90, hand: [66, 59], foot: [140, 144], arm: 1 }, load: DUMBBELL, scene: FLAT_BENCH },
  'dumbbell-shoulder-press': { start: { hip: [84, 104], torso: -3, hand: [94, 54], foot: [114, 144] }, end: { hip: [84, 104], torso: -3, hand: [87, 14], foot: [114, 144] }, load: DUMBBELL, scene: [...SEAT, [68, 66, 70, 108, 7]] },
  'overhead-press': { start: { hip: [96, 76.3], torso: 0, hand: [107, 37], foot: [96, 144] }, end: { hip: [96, 76.3], torso: 0, hand: [99, -12], foot: [96, 144] }, load: { kind: 'plate', r: 14 } },
  'pike-push-up': { start: { hip: [96, 76.3], torso: 145, hand: [151, 145], foot: [68, 139], toe: 70 }, end: { hip: [104, 90], torso: 135, hand: [151, 145], foot: [68, 139], toe: 70 } },
  'cable-row': { start: { hip: [70, 112], torso: 14, hand: [120, 84], foot: [126, 118], toe: -80 }, end: { hip: [70, 112], torso: -6, hand: [85, 92], foot: [126, 118], toe: -80 }, load: { kind: 'cable', from: [176, 90] }, scene: [[50, 124, 94, 124, 8], [72, 128, 72, 150, 5], [136, 102, 136, 134, 5], [178, 60, 178, 150, 6]] },
  'barbell-row': { start: { hip: [82, 90], torso: 64, hand: [120, 117], foot: [102, 144] }, end: { hip: [82, 90], torso: 64, hand: [108, 92], foot: [102, 144] }, load: { kind: 'plate', r: 15 } },
  'dumbbell-row': { start: { hip: [84, 88], torso: 78, hand: [126, 126], foot: [80, 144], hand2: [132, 118], foot2: [60, 113], toe2: 170 }, end: { hip: [84, 88], torso: 78, hand: [108, 92], foot: [80, 144], hand2: [132, 118], foot2: [60, 113], toe2: 170 }, load: DUMBBELL, scene: [[54, 126, 150, 126, 8], [66, 130, 66, 150, 4], [138, 130, 138, 150, 4]] },
  'table-row': { start: { hip: [96, 132], torso: -84, hand: [60, 84], foot: [161, 140], toe: -80 }, end: { hip: [99, 116], torso: -69, hand: [60, 84], foot: [161, 140], toe: -80 }, scene: [[40, 79, 132, 79, 7], [46, 82, 46, 150, 5], [126, 82, 126, 150, 5]] },
  'lat-pulldown': { start: { hip: [82, 104], torso: -4, hand: [92, 15], foot: [114, 144] }, end: { hip: [82, 104], torso: -12, hand: [90, 56], foot: [114, 144] }, load: { kind: 'cable', from: [94, -24] }, scene: [...SEAT, [106, 92, 122, 92, 7]] },
  'pull-up': { view: 'front', start: { hip: [100, 82], torso: 0, hand: [126, -6], foot: [106, 149] }, end: { hip: [100, 52], torso: 0, hand: [126, -6], foot: [106, 119] }, scene: [[52, -6, 148, -6, 5]], noFloor: true },
  'dumbbell-pullover': { start: { hip: [108, 105], torso: -90, hand: [24, 88], foot: [140, 144] }, end: { hip: [108, 105], torso: -90, hand: [68, 59], foot: [140, 144] }, load: { kind: 'dumbbell', upright: true }, scene: FLAT_BENCH },
  'prone-y-raise': { start: { hip: [88, 141], torso: 90, hand: [178, 145], foot: [22, 143], toe: 170 }, end: { hip: [88, 141], torso: 88, hand: [174, 119], foot: [22, 143], toe: 170 } },
  superman: { start: { hip: [90, 139], torso: 90, hand: [180, 143], foot: [24, 142], toe: 175 }, end: { hip: [90, 139], torso: 70, hand: [176, 104], foot: [27, 116], toe: 195 } },
  'lateral-raise': { view: 'front', start: { hip: [100, 76.3], torso: 0, hand: [123, 82], foot: [110, 145] }, end: { hip: [100, 76.3], torso: 0, hand: [163, 34], foot: [110, 145] }, load: DUMBBELL },
  'reverse-fly': { start: { hip: [82, 90], torso: 68, hand: [122, 116], foot: [102, 144], arm: 1 }, end: { hip: [82, 90], torso: 68, hand: [121, 60], foot: [102, 144], arm: 0.4 }, load: DUMBBELL },
  'prone-t-raise': { start: { hip: [88, 141], torso: 90, hand: [134, 147], foot: [22, 143], toe: 170, arm: 0.45 }, end: { hip: [88, 141], torso: 88, hand: [130, 121], foot: [22, 143], toe: 170, arm: 0.45 } },
  'dumbbell-curl': CURL,
  'hammer-curl': { ...CURL, load: { kind: 'dumbbell', upright: true } },
  'cable-pushdown': { start: { hip: [94, 76.3], torso: 6, hand: [121, 52], foot: [94, 144] }, end: { hip: [94, 76.3], torso: 6, hand: [110, 80], foot: [94, 144] }, load: { kind: 'cable', from: [130, -14] }, scene: PULLEY_MAST },
  'overhead-triceps': { start: { hip: [84, 104], torso: 0, hand: [66, 42], foot: [114, 144] }, end: { hip: [84, 104], torso: 0, hand: [88, 13], foot: [114, 144] }, load: { kind: 'dumbbell', upright: true }, scene: SEAT },
  'dumbbell-kickback': { start: { hip: [82, 90], torso: 66, hand: [102, 103], foot: [102, 144] }, end: { hip: [82, 90], torso: 66, hand: [76, 84], foot: [102, 144] }, load: DUMBBELL },
  'leg-curl': { start: { hip: [96, 104], torso: 90, hand: [158, 128], foot: [30, 108], toe: 110 }, end: { hip: [96, 104], torso: 90, hand: [158, 128], foot: [64, 73], toe: 190 }, load: { kind: 'ankle_pad' }, scene: [[58, 116, 156, 116, 8], [72, 120, 72, 150, 5], [142, 120, 142, 150, 5]] },
  'single-leg-bridge': { start: { hip: [100, 140], torso: -90, hand: [102, 146], foot: [128, 144], foot2: [164, 122], toe2: -60 }, end: { hip: [96, 117], torso: -115, hand: [102, 146], foot: [128, 144], foot2: [150, 78], toe2: -100 } },
  'leg-extension': { start: { hip: [80, 104], torso: -4, hand: [84, 106], foot: [112, 138] }, end: { hip: [80, 104], torso: -4, hand: [84, 106], foot: [147, 100], toe: -75 }, load: { kind: 'ankle_pad' }, scene: SEAT_BACK },
  'calf-raise': { start: { hip: [98, 74], torso: 0, hand: [106, 70], foot: [98, 139], toe: -18 }, end: { hip: [99, 62], torso: 0, hand: [107, 58], foot: [99, 128], toe: 48 }, scene: [[108, 145, 150, 145, 10]] },
  'donkey-kick': { start: { hip: [80, 106], torso: 82, hand: [124, 146], foot: [46, 142], toe: 170 }, end: { hip: [80, 106], torso: 82, hand: [124, 146], foot: [52, 66], toe: 180, foot2: [46, 142], toe2: 170 } },
  'cable-kickback': { start: { hip: [96, 76.3], torso: 12, hand: [140, 62], foot: [104, 143], foot2: [96, 144] }, end: { hip: [96, 76.3], torso: 20, hand: [140, 62], foot: [54, 130], toe: 40, foot2: [96, 144] }, load: { kind: 'cable', from: [150, 140], to: 'foot' }, scene: [[150, 30, 150, 150, 6], [140, 62, 148, 62, 4]] },
  plank: { start: { hip: [94, 128], torso: 79, hand: [161, 144], foot: [29, 140], toe: 80 }, end: { hip: [94, 125], torso: 82, hand: [161, 144], foot: [29, 140], toe: 80 } },
  'dead-bug': { start: { hip: [100, 138], torso: -90, hand: [58, 91], foot: [134, 104], toe: -90 }, end: { hip: [100, 138], torso: -90, hand: [58, 91], hand2: [12, 126], foot: [165, 126], toe: -80, foot2: [134, 104], toe2: -90 } },
  crunch: { start: { hip: [100, 140], torso: -90, hand: [46, 133], foot: [128, 144] }, end: { hip: [100, 140], torso: -66, hand: [51, 115], foot: [128, 144] } },
  'leg-raise': { start: { hip: [96, 140], torso: -90, hand: [99, 146], foot: [162, 136], toe: -85 }, end: { hip: [96, 140], torso: -90, hand: [99, 146], foot: [108, 74], toe: -175 } },
  'hack-squat': { start: { hip: [80, 86], torso: -20, hand: [78, 38], foot: [118, 138], toe: -15 }, end: { hip: [90, 112], torso: -20, hand: [88, 64], foot: [118, 138], toe: -15 }, load: { kind: 'back_pad', along: [-0.1, 1.15] }, scene: [[104, 149, 142, 139, 6], [34, 10, 84, 148, 4]] },
  'single-leg-press': { start: { hip: [70, 114], torso: -50, hand: [68, 117], foot: [124, 82], toe: -125, foot2: [112, 144], toe2: 0 }, end: { hip: [70, 114], torso: -50, hand: [68, 117], foot: [104, 95], toe: -125, foot2: [112, 144], toe2: 0 }, load: { kind: 'sled' }, scene: LEG_PRESS },
  'hip-thrust-machine': { ...HIP_THRUST, load: { kind: 'hip_pad', from: [158, 132] } },
  'incline-machine-press': { start: { hip: [84, 106], torso: -28, hand: [82, 70], foot: [116, 144] }, end: { hip: [84, 106], torso: -28, hand: [94, 33], foot: [116, 144] }, load: { kind: 'lever', from: [138, 20] }, scene: [[70, 117, 102, 117, 8], [86, 121, 86, 150, 5], [48, 70, 68, 110, 7]] },
  'cable-fly': { start: { hip: [94, 79], torso: 10, hand: [94, 42], foot: [110, 144], foot2: [76, 141], toe2: 35, arm: 0.45 }, end: { hip: [94, 79], torso: 10, hand: [141, 58], foot: [110, 144], foot2: [76, 141], toe2: 35, arm: 1 }, load: { kind: 'cable', from: [46, 2] }, scene: [[44, -2, 44, 150, 6]] },
  'machine-shoulder-press': { start: { hip: [84, 104], torso: -3, hand: [98, 52], foot: [114, 144] }, end: { hip: [84, 104], torso: -3, hand: [93, 14], foot: [114, 144] }, load: { kind: 'lever', from: [140, 34] }, scene: [...SEAT, [68, 50, 70, 108, 7], [142, 30, 142, 150, 5]] },
  'machine-row': { start: { hip: [78, 104], torso: 5, hand: [127, 72], foot: [112, 144] }, end: { hip: [78, 104], torso: 5, hand: [103, 82], foot: [112, 144] }, load: { kind: 'lever', from: [140, 126] }, scene: [...SEAT, [97, 62, 97, 90, 7], [99, 92, 140, 128, 4], [140, 126, 140, 150, 5]] },
  'close-grip-pulldown': { start: { hip: [82, 104], torso: -4, hand: [94, 15], foot: [114, 144] }, end: { hip: [82, 104], torso: -12, hand: [96, 62], foot: [114, 144] }, load: { kind: 'cable', from: [98, -24] }, scene: [...SEAT, [106, 92, 122, 92, 7]] },
  'back-extension': { start: { hip: [78, 104], torso: 42, hand: [106, 88], foot: [110, 138], toe: -10 }, end: { hip: [78, 104], torso: -20, hand: [77, 75], foot: [110, 138], toe: -10 }, load: { kind: 'back_pad', along: [0.6, 1] }, scene: [[64, 115, 96, 115, 8], [80, 119, 80, 150, 5], [62, 92, 62, 110, 7], [104, 148, 126, 144, 5]] },
  'reverse-pec-deck': { start: { hip: [78, 104], torso: 4, hand: [127, 62], foot: [112, 144], arm: 1 }, end: { hip: [78, 104], torso: 4, hand: [74, 64], foot: [112, 144], arm: 0.4 }, load: { kind: 'handle' }, scene: [...SEAT, [97, 66, 97, 98, 7], [99, 82, 140, 82, 4], [140, 40, 140, 150, 5]] },
  'cable-curl': { start: { hip: [90, 76.3], torso: 0, hand: [99, 80], foot: [90, 144] }, end: { hip: [90, 76.3], torso: 0, hand: [108, 43], foot: [90, 144] }, load: { kind: 'cable', from: [132, 142] }, scene: PULLEY_MAST },
  'seated-dip': { start: { hip: [84, 104], torso: 6, hand: [99, 80], foot: [114, 144] }, end: { hip: [84, 104], torso: 6, hand: [99, 105], foot: [114, 144] }, load: { kind: 'lever', from: [146, 92] }, scene: [...SEAT, [66, 62, 66, 108, 7], [146, 92, 146, 150, 5]] },
  'seated-leg-curl': { start: { hip: [80, 104], torso: -4, hand: [84, 106], foot: [147, 102], toe: -75 }, end: { hip: [80, 104], torso: -4, hand: [84, 106], foot: [104, 135], toe: 20 }, load: { kind: 'ankle_pad' }, scene: [...SEAT_BACK, [98, 91, 112, 91, 7]] },
  'machine-calf-raise': { start: { hip: [98, 74], torso: 0, hand: [112, 34], foot: [98, 139], toe: -18 }, end: { hip: [99, 62], torso: 0, hand: [113, 22], foot: [99, 128], toe: 48 }, load: { kind: 'lever', from: [152, 44] }, scene: [[108, 145, 154, 145, 10], [152, 20, 152, 145, 6]] },
  'leg-press-calf-raise': { start: { hip: [70, 114], torso: -50, hand: [68, 117], foot: [124, 84], toe: -138 }, end: { hip: [70, 114], torso: -50, hand: [68, 117], foot: [127, 81], toe: -88 }, load: { kind: 'sled', toes: true }, scene: LEG_PRESS },
  'seated-calf-raise': { start: { hip: [80, 106], torso: 0, hand: [108, 98], foot: [112, 139], toe: -18 }, end: { hip: [80, 106], torso: 0, hand: [108, 88], foot: [113, 128], toe: 48 }, load: { kind: 'lever', from: [146, 92] }, scene: [...SEAT, [122, 145, 148, 145, 10], [146, 92, 146, 145, 5]] },
  'dumbbell-calf-raise': { start: { hip: [98, 74], torso: 0, hand: [102, 77], foot: [98, 139], toe: -18 }, end: { hip: [99, 62], torso: 0, hand: [103, 65], foot: [99, 128], toe: 48 }, load: DUMBBELL, scene: [[108, 145, 150, 145, 10]] },
  'hip-abduction': { view: 'front', start: { hip: [100, 102], torso: 0, hand: [114, 98], foot: [112, 145], leg: 0.68, arm: 0.95 }, end: { hip: [100, 102], torso: 0, hand: [114, 98], foot: [140, 140], leg: 0.74, arm: 0.95 }, load: { kind: 'knee_pads' }, scene: [[76, 114, 124, 114, 8], [100, 118, 100, 150, 5]] },
  'ab-crunch-machine': { start: { hip: [80, 104], torso: -4, hand: [84, 46], foot: [112, 140], toe: -10 }, end: { hip: [80, 104], torso: 34, hand: [118, 62], foot: [112, 140], toe: -10, round: 7, neck: 12 }, load: { kind: 'lever', from: [62, 40] }, scene: SEAT_BACK },
  'cable-crunch': { start: { hip: [76, 104], torso: 20, hand: [102, 52], foot: [46, 140], toe: 160 }, end: { hip: [74, 106], torso: 72, hand: [122, 104], foot: [46, 140], toe: 160, round: 9, neck: 15 }, load: { kind: 'cable', from: [136, -14] }, scene: [[140, -18, 140, 150, 6]] },
  'knee-raise': { start: { hip: [92, 84], torso: 0, hand: [116, 62], foot: [98, 148], toe: 50 }, end: { hip: [92, 84], torso: -4, hand: [113, 62], foot: [122, 102], toe: 40, round: 3 }, scene: [[78, 32, 78, 92, 7], [84, 70, 122, 70, 6], [70, 32, 70, 168, 6], [56, 168, 130, 168, 5]], noFloor: true },
}

/** The warm-up machines, which are not exercises. */
export const WARM_UP_FIGURES: Record<WarmUpMachine, Figure> = {
  elliptical: { start: { hip: [94, 72], torso: 6, hand: [122, 62], hand2: [136, 50], foot: [112, 134], foot2: [76, 130], toe: 5, toe2: 30 }, end: { hip: [94, 72], torso: 6, hand: [136, 50], hand2: [122, 62], foot: [76, 130], foot2: [112, 134], toe: 30, toe2: 5 }, orbit: { height: 7 }, load: { kind: 'lever', from: [146, 116] }, scene: [[50, 146, 156, 146, 6], [54, 140, 142, 142, 4], [148, 30, 144, 146, 6], [134, 30, 150, 30, 5]] },
  bike: { start: { hip: [82, 80], torso: 22, hand: [132, 64], foot: [118, 124], foot2: [90, 124], toe: 5, toe2: 25 }, end: { hip: [82, 80], torso: 22, hand: [132, 64], foot: [90, 124], foot2: [118, 124], toe: 25, toe2: 5 }, orbit: { height: 14 }, scene: [[68, 92, 94, 92, 8], [82, 94, 98, 128, 5], [98, 128, 134, 66, 5], [126, 64, 138, 64, 5], [66, 148, 146, 148, 5], [104, 128, 104, 146, 5]] },
  treadmill: { start: { hip: [94, 70], torso: 4, hand: [88, 72], hand2: [114, 66], foot: [116, 134], foot2: [74, 133], toe: -8, toe2: 35 }, end: { hip: [94, 70], torso: 4, hand: [114, 66], hand2: [88, 72], foot: [74, 133], foot2: [116, 134], toe: 35, toe2: -8 }, orbit: { height: 10, floor: true }, scene: [[46, 145, 156, 145, 9], [150, 50, 146, 142, 5], [132, 54, 152, 48, 6]] },
  march: { start: { hip: [98, 76.3], torso: 0, hand: [92, 76], hand2: [122, 56], foot: [100, 172], foot2: [100, 116] }, end: { hip: [98, 76.3], torso: 0, hand: [122, 56], hand2: [92, 76], foot: [100, 116], foot2: [100, 172] }, ground: 144 },
}
