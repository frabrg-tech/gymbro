# GymBro

GymBro is a personal trainer that runs in your phone's browser. It builds a training plan from your age, weight, level, goal, schedule and equipment. Then it tells you what to lift each session and tracks your food, weight and goals.

Everything is stored on your device. There is no account and no server.

## Use it on your phone

Open <https://frabrg-tech.github.io/gymbro/> in Safari on iPhone or Chrome on Android, then add it to your home screen. Open it from the new icon before you fill in your details. Each phone keeps its own data.

Every push to `main` that passes the tests is published there.

## Run it

You need Node.js 22 or newer.

```sh
npm install
npm run dev
```

Open <http://localhost:5173>. To try it on a phone on the same Wi-Fi, run `npm run dev -- --host` and open the network address it prints.

Installing the app to a home screen and using it offline both need HTTPS, so use the published address for those. `npm run build` creates a static site in `dist/` that any static host can serve.

## How the coach decides

| Decision | Rule | Code |
| --- | --- | --- |
| Which plan | Two or three days are full body, four are upper/lower, and six are push/pull/legs. Beginners get at most four lifting days. | `src/domain/program.ts` |
| Which exercises | They match your equipment and level, and leave out joints you want to protect. Gym plans use machines, cables and weights. Exercises without equipment are for the other setups. Short sessions keep the most important lifts. | `src/domain/exercises.ts` |
| Body-part plans | Choose parts in your profile to build the whole week around them. One part gets at most three days. From four days on, different parts take turns so muscles can rest. | `src/domain/program.ts` |
| Body-part days | **Choose what to train** builds a one-off workout for the parts you pick. Your plan carries on where it was. | `src/domain/program.ts` |
| Skip or replace | In a workout, **Skip** leaves an exercise out for that day and **Replace** finds another one. You can type a part of the body in everyday words. The plan only changes if you choose **From now on**. | `src/domain/search.ts` |
| Warm-up | Every workout starts with 5 easy minutes on the elliptical, or the bike or treadmill if you prefer. Without a gym, you march on the spot. | `src/domain/warmUp.ts` |
| First weight | A cautious share of body weight, adjusted for sex, level and age. | `src/domain/progression.ts` |
| Next weight | Fill the rep range first, then add weight. Two failed sessions, or three weeks away, lower it by 10%. | `src/domain/progression.ts` |
| Calories | Mifflin-St Jeor resting calories, plus daily activity and training. It then adjusts by 150 kcal when your weigh-ins disagree. | `src/domain/nutrition.ts` |

People under 18 and people who are underweight never get a calorie cut.

The numbers are general guidance, not medical advice.

## Food data

Almost 90 common foods are built in with typical values. **Search brands** sends the text you typed to [Open Food Facts](https://world.openfoodfacts.org), a free public database, and **Scan a barcode** sends the number it read. Nothing else leaves your device, and the camera picture never does.

Foods can be counted in pieces, spoons or grams. The weight of one piece comes from the label when the database has it. Otherwise the app uses a typical weight, and you can enter how many are in the pack to get the real one. The rules are in `src/domain/units.ts`.

Scanning uses [zxing-wasm](https://github.com/Sec-ant/zxing-wasm), because Safari on iPhone has no barcode reader. It is downloaded from the app's own address the first time someone scans.

## Code layout

- `src/domain`: training, nutrition and progress rules. Plain functions with no browser code.
- `src/data`: storage in IndexedDB, backup and restore, and product search.
- `src/figures`: the moving exercise drawings, the muscle map, and the common mistakes in `mistakes.ts`. Each exercise is a start and an end pose in `poses.ts`, and `rig.ts` works out the joints.
- `src/screens` and `src/ui`: React screens and shared parts.

## Checks

```sh
npm run typecheck
npm test
npm run build && npm run test:e2e
```

The end-to-end tests use your installed Chrome.
