import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'

const DAY1 = new Date('2027-01-04T18:00:00')
const later = (days: number) => new Date(DAY1.getTime() + days * 86_400_000)

test.beforeEach(async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  // Chrome also logs failed requests as errors, and one test makes a request fail on purpose.
  page.on('console', (m) => m.type() === 'error' && !m.text().startsWith('Failed to load resource') && errors.push(m.text()))
  page.on('close', () => expect(errors).toEqual([]))
  await page.clock.install({ time: DAY1 })
})

async function setUp(page: Page) {
  await page.goto('/')
  await page.getByLabel('First name').fill('Sam')
  await page.getByLabel('Date of birth').fill('1995-06-15')
  await page.getByLabel('Height').fill('178')
  await page.getByLabel('Weight').fill('75,5')
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: 'See my plan' }).click()
  await expect(page.getByText('Full body, three times a week')).toBeVisible()
  await page.getByRole('button', { name: 'Start with this plan' }).click()
  await expect(page.getByRole('heading', { name: 'Hi, Sam' })).toBeVisible()
}

/** The screen shows a change a moment before it is stored, and leaving the page in between cancels it. */
async function saved(page: Page) {
  await page.evaluate(
    () =>
      new Promise<void>((ok, no) => {
        const open = indexedDB.open('gymbro')
        open.onerror = () => no(open.error)
        open.onsuccess = () => {
          const db = open.result
          // A new read has to wait for every write that started before it.
          const read = db.transaction([...db.objectStoreNames])
          read.oncomplete = () => { db.close(); ok() }
          read.onabort = () => no(read.error)
          read.objectStore(db.objectStoreNames[0]!).count()
        }
      }),
  )
}

async function reload(page: Page) {
  await saved(page)
  await page.reload()
}

/** Ticks every set of the open workout with the given amount. */
async function completeWorkout(page: Page, amount: string, effort: string) {
  await expect(page.getByRole('group', { name: 'Sets' })).toBeVisible()
  for (;;) {
    const open = page.getByRole('region').filter({ has: page.getByRole('group', { name: 'Sets' }) })
    if (!(await open.count())) break
    const name = await open.getAttribute('aria-label')
    const ticks = open.getByRole('button', { name: /^Set \d done$/ })
    for (let i = 0; i < (await ticks.count()); i++) {
      await open.getByLabel(new RegExp(`^Set ${i + 1} (reps|seconds)$`)).fill(amount)
      await ticks.nth(i).click()
      await expect(ticks.nth(i)).toHaveAttribute('aria-pressed', 'true')
    }
    await open.getByRole('radio', { name: effort }).click()
    await expect(page.getByRole('region', { name: name!, exact: true })).toHaveCount(0)
  }
  await page.getByRole('button', { name: 'Finish workout' }).click()
  await expect(page.getByRole('heading', { name: 'Mission passed' })).toBeVisible()
}

test('explains what is missing before it builds a plan', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Date of birth').fill('2020-01-01')
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByText('GymBro is for people aged 14 and over.')).toBeVisible()
  await expect(page.getByText('Enter a height from 120 to 230 cm.')).toBeVisible()
  await expect(page.getByText('Enter a weight from 30 to 300 kg.')).toBeVisible()
})

test('trains, survives a reload, and adds weight next time', async ({ page }) => {
  await setUp(page)
  await page.getByRole('button', { name: 'Start workout' }).click()
  const squat = page.getByRole('region', { name: 'Goblet squat' })
  await expect(squat.getByLabel('Set 1 weight in kg')).toHaveValue('12')
  await squat.getByLabel('Set 1 reps').fill('12')
  await squat.getByRole('button', { name: 'Set 1 done' }).click()
  await expect(page.getByRole('timer')).toBeVisible()

  await reload(page)
  await expect(page.getByRole('region', { name: 'Goblet squat' }).getByRole('button', { name: 'Set 1 done' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('timer')).toBeVisible()
  // Unticking and ticking again must not lose the set.
  await page.getByRole('button', { name: 'Set 1 done' }).click()
  await completeWorkout(page, '12', 'About right')
  await page.getByRole('link', { name: 'Done' }).click()
  await expect(page.getByRole('heading', { name: 'Rest and eat well' })).toBeVisible()
  await expect(page.getByRole('img', { name: '1 of 3 workouts done this week' })).toBeVisible()

  await page.clock.setSystemTime(later(2))
  await reload(page)
  await expect(page.getByRole('heading', { name: 'Full body B' })).toBeVisible()
  await page.goto('/#/train')
  await page.getByText('Full body A', { exact: true }).first().click()
  await page.getByRole('button', { name: 'Start Full body A' }).click()
  await expect(page.getByRole('region', { name: 'Goblet squat' }).getByText('Time for more weight')).toBeVisible()
  await expect(page.getByLabel('Set 1 weight in kg')).toHaveValue('14')
  await completeWorkout(page, '8', 'About right')
  await expect(page.getByText(/new records?/)).toBeVisible()
})

test('replaces an exercise from now on and remembers it in the plan', async ({ page }) => {
  await setUp(page)
  await page.getByRole('button', { name: 'Start workout' }).click()
  await page.getByRole('button', { name: 'Replace Goblet squat' }).click()
  await page.getByRole('radio', { name: 'From now on' }).click()
  await page.getByRole('button', { name: /Leg press/ }).click()
  await expect(page.getByRole('region', { name: 'Leg press' })).toBeVisible()
  await page.getByRole('button', { name: 'Finish', exact: true }).click()
  await page.getByRole('button', { name: 'Discard workout' }).click()
  await expect(page.getByText('Leg press')).toBeVisible()
  await expect(page.getByText('Goblet squat')).toHaveCount(0)
})

test('replaces a machine that is not there, by body part and only for today', async ({ page }) => {
  await setUp(page)
  await page.getByRole('button', { name: 'Start workout' }).click()
  await page.getByRole('button', { name: /^Calf raise machine/ }).click()
  await page.getByRole('button', { name: 'Replace Calf raise machine' }).click()
  const sheet = page.getByRole('dialog', { name: 'Replace Calf raise machine' })
  await sheet.getByLabel('Which part of your body?').fill('xyzzy')
  await expect(sheet.getByText('Nothing found for "xyzzy".')).toBeVisible()
  await sheet.getByLabel('Which part of your body?').fill('my calfs')
  await expect(sheet.getByRole('heading', { name: 'Exercises for calves' })).toBeVisible()
  await expect(sheet.getByRole('listitem')).toHaveCount(4)
  expect(await sheet.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  await sheet.getByRole('button', { name: /^Leg press calf raise/ }).click()
  await expect(page.getByRole('region', { name: 'Leg press calf raise' }).getByRole('group', { name: 'Sets' })).toBeVisible()

  // Replacing it again from now on changes the exercise the plan has, not the one from today.
  await page.getByRole('button', { name: 'Replace Leg press calf raise' }).click()
  await page.getByRole('button', { name: /^Calf raise machine/ }).click()
  await page.getByRole('button', { name: 'Replace Calf raise machine' }).click()
  await page.getByRole('button', { name: /^Seated calf raise/ }).click()
  await expect(page.getByRole('region', { name: 'Seated calf raise machine' })).toBeVisible()
  await page.getByRole('button', { name: 'Finish', exact: true }).click()
  await page.getByRole('button', { name: 'Discard workout' }).click()
  await expect(page.getByRole('button', { name: /^Calf raise machine/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /^Seated calf raise/ })).toHaveCount(0)
})

test('skips an exercise, or the rest of one, without losing what was done', async ({ page }) => {
  await setUp(page)
  await page.getByRole('button', { name: 'Start workout' }).click()
  await page.getByRole('button', { name: 'Skip Goblet squat' }).click()
  await expect(page.getByRole('region', { name: 'Machine chest press' })).toBeVisible()
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByRole('button', { name: /^Goblet squat.*3 × 8–12/ })).toBeVisible()
  await page.getByRole('button', { name: /^Goblet squat/ }).click()
  await page.getByRole('button', { name: 'Skip Goblet squat' }).click()
  const skipped = page.getByRole('button', { name: /^Goblet squat.*Skipped today/ })
  await expect(skipped).toBeVisible()
  await reload(page)
  await expect(skipped).toBeVisible()

  await page.getByRole('button', { name: 'Set 1 done' }).click()
  await page.getByRole('button', { name: 'Skip the rest of Machine chest press' }).click()
  await expect(page.getByRole('button', { name: /^Machine chest press.*Skipped today, 1 done/ })).toBeVisible()
  await completeWorkout(page, '10', 'About right')
  await expect(page.getByRole('heading', { name: 'Mission passed' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Machine chest press' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Goblet squat' })).toHaveCount(0)
  await page.getByRole('link', { name: 'Done' }).click()
  await page.goto('/#/train')
  await page.locator('summary', { hasText: 'Full body A' }).click()
  await expect(page.getByRole('button', { name: /^Goblet squat/ })).toBeVisible()
})

test('does not save a workout in which everything was skipped', async ({ page }) => {
  await setUp(page)
  await page.getByRole('button', { name: 'Start workout' }).click()
  const skipped = page.getByRole('button', { name: /Skipped today/ })
  const exercises = await page.locator('.entry.closed').count() + 1
  for (let done = 0; done < exercises; done++) {
    await page.getByRole('button', { name: /^Skip / }).click()
    await expect(skipped).toHaveCount(done + 1)
  }
  await expect(page.getByRole('button', { name: 'Finish workout' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Finish', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'No sets logged yet' })).toBeVisible()
})

test('logs food, undoes a removal and repeats a meal', async ({ page }) => {
  await setUp(page)
  await page.goto('/#/food')
  await page.getByRole('button', { name: 'Add food to lunch' }).click()
  await page.getByLabel('Food name or barcode number').fill('chicken bre')
  await page.getByRole('button', { name: /Chicken breast/ }).click()
  await expect(page.getByLabel('How many breasts?')).toHaveValue('1')
  await page.getByRole('radio', { name: 'Grams' }).click()
  await page.getByLabel('How many grams?').fill('200')
  await page.getByRole('button', { name: 'Add food', exact: true }).click()
  const lunch = page.getByRole('region', { name: 'Lunch' })
  await expect(lunch.getByText('200 g, 330 kcal, 62 g protein')).toBeVisible()

  await lunch.getByRole('button', { name: /Remove/ }).click()
  await expect(lunch.getByText('330 kcal')).toHaveCount(0)
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(lunch.getByText('200 g, 330 kcal')).toBeVisible()

  await page.clock.setSystemTime(later(1))
  await reload(page)
  await page.getByRole('button', { name: 'Same as the day before' }).click()
  await expect(lunch.getByText('200 g, 330 kcal')).toBeVisible()
})

test('searches brands online and copes when the search is down', async ({ page }) => {
  await page.route('https://search.openfoodfacts.org/**', (r) =>
    r.fulfill({ json: { hits: [{ code: '123', product_name: 'Nutella', brands: ['xx:ferrero'], nutriments: { 'energy-kcal_100g': 539, proteins_100g: 6.3, carbohydrates_100g: 57.5, fat_100g: 30.9 }, serving_quantity: 15 }, { code: '124', product_name: 'No calories listed', nutriments: {} }] } }),
  )
  await setUp(page)
  await page.goto('/#/food')
  await page.getByRole('button', { name: 'Add food to breakfast' }).click()
  await page.getByLabel('Food name or barcode number').fill('nutella')
  await page.getByRole('button', { name: 'Search brands' }).click()
  await expect(page.getByText('No calories listed')).toHaveCount(0)
  await page.getByRole('button', { name: /Nutella \(ferrero\)/ }).click()
  await page.getByRole('radio', { name: 'Teaspoons' }).click()
  await page.getByRole('button', { name: 'More' }).click()
  await page.getByRole('button', { name: 'Add food', exact: true }).click()
  await expect(page.getByText('2 teaspoons (10 g), 54 kcal')).toBeVisible()

  await page.route('https://world.openfoodfacts.org/**', (r) => r.fulfill({ status: 404, json: {} }))
  await page.getByRole('button', { name: 'Add food to breakfast' }).click()
  await page.getByLabel('Food name or barcode number').fill('12345678')
  await page.getByRole('button', { name: 'Search brands' }).click()
  await expect(page.getByText('This product is not in the database')).toBeVisible()
})

test('corrects calories from weigh-ins, and tracks a goal', async ({ page }) => {
  await setUp(page)
  await page.goto('/#/progress')
  await page.getByRole('button', { name: 'Add goal' }).click()
  await page.getByRole('radio', { name: 'Body weight' }).click()
  await page.getByLabel('Target').fill('80')
  await page.getByRole('button', { name: 'Add goal' }).last().click()
  await expect(page.getByRole('heading', { name: 'Reach 80 kg' })).toBeVisible()

  for (const day of [5, 10, 15]) {
    await page.clock.setSystemTime(later(day))
    await reload(page)
    await page.getByRole('button', { name: 'Log weight' }).click()
    await page.getByLabel('Weight', { exact: true }).fill('75.5')
    await page.getByRole('button', { name: 'Save weight' }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
  }
  await page.goto('/#/')
  await page.getByRole('button', { name: 'Add 150 kcal' }).click()
  await expect(page.getByRole('heading', { name: 'Time to change your calories' })).toHaveCount(0)
  await page.goto('/#/you')
  await expect(page.getByText('Corrected by +150 kcal')).toBeVisible()
})

test('backs up, erases and restores everything', async ({ page }) => {
  await setUp(page)
  await page.goto('/#/you')
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save a backup' }).click()])
  const backup = await readFile(await download.path())

  await page.getByLabel('Restore a backup').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"hello":1}') })
  await page.getByRole('button', { name: 'Restore backup' }).click()
  await expect(page.getByText('This file is not a GymBro backup.')).toBeVisible()

  await page.getByRole('button', { name: 'Erase everything' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Erase everything' }).click()
  // Leaving the page before this would cancel the erase.
  await expect(page.getByText('Everything was erased')).toBeVisible()
  await setUp(page)
  await page.goto('/#/you')
  await page.getByLabel('First name').fill('Someone else')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await page.getByLabel('Restore a backup').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: backup })
  await page.getByRole('button', { name: 'Restore backup' }).click()
  await expect(page.getByRole('heading', { name: 'Hi, Sam' })).toBeVisible()
})

test('works offline after the first visit', async ({ page, context }) => {
  await setUp(page)
  await page.evaluate(() => navigator.serviceWorker.ready)
  await reload(page)
  await context.setOffline(true)
  await reload(page)
  await expect(page.getByRole('heading', { name: 'Hi, Sam' })).toBeVisible()
})

test('keeps the rest timer, typed weights and the right day', async ({ page }) => {
  await setUp(page)
  await page.getByRole('button', { name: 'Start workout' }).click()
  const weight = page.getByLabel('Set 2 weight in kg')
  await weight.click()
  await weight.press('End')
  await weight.press('Backspace')
  await weight.press('Backspace')
  await weight.blur()
  await expect(weight).toHaveValue('12')
  await expect(page.getByLabel('Set 3 weight in kg')).toHaveValue('12')
  // The same, but so fast that nothing is saved before the field is left.
  await weight.evaluate((el: HTMLInputElement) => {
    const type = (text: string) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, text)
      el.dispatchEvent(new Event('input', { bubbles: true }))
    }
    el.focus()
    type('1')
    type('')
    el.blur()
  })
  // Lets the saves finish, so a wrong one would show.
  await page.waitForTimeout(400)
  await reload(page)
  await expect(weight).toHaveValue('12')

  await page.getByRole('button', { name: 'Set 1 done' }).click()
  await page.getByRole('link', { name: /Back to Today/ }).click()
  await expect(page.getByRole('timer')).toBeVisible()
  await page.clock.runFor(125_000)
  await expect(page.getByRole('timer')).toHaveCount(0)

  await page.goto('/#/food')
  await page.getByRole('button', { name: 'Previous day' }).click()
  await page.getByRole('button', { name: 'Next day' }).click()
  await page.clock.fastForward('12:00:00')
  await expect(page.getByText('Today', { exact: true }).first()).toBeVisible()
  await expect(page.getByText('Yesterday')).toHaveCount(0)
})

test('shows how an exercise moves and what it trains, even before setup ends', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Date of birth').fill('1995-06-15')
  await page.getByLabel('Height').fill('178')
  await page.getByLabel('Weight').fill('75')
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: 'See my plan' }).click()
  await page.getByText('Full body A', { exact: true }).click()
  await page.getByRole('button', { name: /^Goblet squat/ }).click()
  const info = page.getByRole('dialog', { name: 'Goblet squat' })
  await expect(info.getByText('Quads (front thigh)')).toBeVisible()
  await expect(info.getByText('Glutes, Core')).toBeVisible()
  await info.getByRole('button', { name: 'Pause the Goblet squat drawing' }).click()
  await expect(info.getByRole('button', { name: 'Play the Goblet squat drawing' })).toBeVisible()
  await expect(info.getByRole('region', { name: 'What to avoid' })).toContainText('Rounding your back and dropping your chest.')
  // Closing must not submit the setup form around it.
  await info.getByRole('button', { name: 'Close' }).click()
  await expect(page.getByText('Step 4 of 4')).toBeVisible()
})

test('trains only the chosen body parts, then the plan carries on', async ({ page }) => {
  await setUp(page)
  await page.getByRole('button', { name: 'Choose what to train' }).click()
  const sheet = page.getByRole('dialog', { name: 'What do you want to train?' })
  await sheet.getByRole('checkbox', { name: 'Chest' }).click()
  await expect(sheet.getByRole('checkbox', { name: 'Full body' })).not.toBeChecked()
  await sheet.getByRole('checkbox', { name: 'Glutes' }).click()
  await expect(sheet.getByRole('region', { name: 'Your workout' }).getByText('Machine chest press')).toBeVisible()
  await expect(sheet.getByText('Hip thrust machine')).toBeVisible()
  await expect(sheet.getByText('Seated cable row')).toHaveCount(0)
  // Looking at an exercise and going back keeps the choice open.
  await sheet.getByRole('button', { name: /^Machine chest press/ }).click()
  await expect(page.getByRole('dialog', { name: 'Machine chest press' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog', { name: 'Machine chest press' })).toHaveCount(0)
  expect(await sheet.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  await sheet.getByRole('button', { name: 'Start chest and glutes' }).click()

  await expect(page.getByRole('heading', { name: 'Chest and glutes', exact: true })).toBeVisible()
  await completeWorkout(page, '10', 'About right')
  await page.getByRole('link', { name: 'Done' }).click()
  await expect(page.getByText('Next up is Full body A.')).toBeVisible()

  await page.clock.setSystemTime(later(1))
  await reload(page)
  await page.getByRole('button', { name: 'Choose what to train' }).click()
  await page.getByRole('checkbox', { name: 'Chest' }).click()
  await expect(page.getByText('You trained chest yesterday.')).toBeVisible()
})

test('builds the whole plan around chosen body parts', async ({ page }) => {
  await setUp(page)
  await page.goto('/#/you')
  await page.getByRole('checkbox', { name: 'Legs' }).click()
  await expect(page.getByRole('checkbox', { name: 'Full body' })).not.toBeChecked()
  await page.getByRole('button', { name: 'Save changes' }).click()
  await page.goto('/#/train')
  await expect(page.getByText('Legs, three times a week')).toBeVisible()
  await page.goto('/#/')
  await expect(page.getByRole('heading', { name: 'Legs A' })).toBeVisible()
  await expect(page.getByText('3 × 8–12 means 3 sets of 8 to 12 reps.')).toBeVisible()
  // Long exercise names wrap instead of pushing the sets out of the card, also on a small phone.
  await page.setViewportSize({ width: 360, height: 740 })
  const spills = await page.locator('.exercises li').evaluateAll((rows) => rows.filter((r) => r.lastElementChild!.lastElementChild!.getBoundingClientRect().right > r.getBoundingClientRect().right + 1).length)
  expect(spills).toBe(0)
  await page.getByRole('button', { name: 'Start workout' }).click()
  await completeWorkout(page, '10', 'About right')
  await page.getByRole('link', { name: 'Done' }).click()
  await expect(page.getByText('Next up is Legs B.')).toBeVisible()
})

test('keeps everything saved by the first version', async ({ page }) => {
  await setUp(page)
  await page.getByRole('button', { name: 'Start workout' }).click()
  await completeWorkout(page, '10', 'About right')
  await page.getByRole('link', { name: 'Done' }).click()
  await page.goto('/#/food')
  await page.getByRole('button', { name: 'Add food to lunch' }).click()
  await page.getByLabel('Food name or barcode number').fill('egg, whole')
  await page.getByRole('button', { name: /^Egg, whole/ }).click()
  await page.getByRole('button', { name: 'More' }).click()
  await page.getByRole('button', { name: 'Add food', exact: true }).click()
  await expect(page.getByText('2 eggs (110 g), 157 kcal')).toBeVisible()
  await saved(page)
  await page.goto('/icon.svg')
  // Rewrites the database as the first version left it: older number, no body parts in the profile, no machines for core and calves.
  await page.evaluate(async () => {
    const done = <T>(r: IDBRequest<T>) => new Promise<T>((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) })
    const now = await done(indexedDB.open('gymbro'))
    const tables = await Promise.all([...now.objectStoreNames].map(async (name) => {
      const store = now.transaction(name).objectStore(name)
      return { name, keyPath: store.keyPath, indexes: [...store.indexNames], rows: await done(store.getAll()) }
    }))
    now.close()
    await done(indexedDB.deleteDatabase('gymbro'))
    const open = indexedDB.open('gymbro', 10)
    open.onupgradeneeded = () => {
      for (const t of tables) {
        const store = open.result.createObjectStore(t.name, { keyPath: t.keyPath })
        for (const i of t.indexes) store.createIndex(i, i)
        for (const row of t.rows) {
          if (t.name === 'profile') delete row.areas
          if (t.name === 'foodLog') delete row.amount
          if (t.name === 'foods') {
            delete row.units
            delete row.lastUnit
            row.portion.label = '1 egg'
          }
          if (t.name === 'program') {
            delete row.revision
            const before: Record<string, string> = { 'ab-crunch-machine': 'plank', 'cable-crunch': 'dead-bug', 'knee-raise': 'crunch', 'machine-calf-raise': 'calf-raise' }
            for (const s of row.days.flatMap((d: { slots: { exerciseId: string }[] }) => d.slots)) s.exerciseId = before[s.exerciseId] ?? s.exerciseId
          }
          // History keeps the exercises that were really done, also the ones plans no longer use.
          if (t.name === 'workouts') {
            delete row.warmUp
            row.entries[0].slot.exerciseId = 'calf-raise'
          }
          store.add(row)
        }
      }
    }
    ;(await done(open)).close()
  })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Hi, Sam' })).toBeVisible()
  await expect(page.getByText('Next up is Full body B.')).toBeVisible()
  await page.goto('/#/food')
  await expect(page.getByText('110 g, 157 kcal')).toBeVisible()
  await page.getByRole('button', { name: 'Add food to dinner' }).click()
  await page.getByRole('button', { name: /^Egg, whole/ }).click()
  await expect(page.getByLabel('How many eggs?')).toHaveValue('2')
  await page.getByRole('button', { name: 'Close' }).click()
  await page.goto('/#/you')
  await expect(page.getByRole('checkbox', { name: 'Full body' })).toBeChecked()
  await page.goto('/#/train')
  await page.locator('summary', { hasText: 'Full body A' }).click()
  await expect(page.getByRole('button', { name: /^Ab crunch machine/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /^Calf raise machine/ }).first()).toBeVisible()
  await expect(page.getByRole('button', { name: /^(Plank|Dead bug|Crunch|Standing calf raise)/ })).toHaveCount(0)
  await page.getByRole('link', { name: /Full body A/ }).click()
  await expect(page.getByRole('heading', { name: 'Standing calf raise' })).toBeVisible()
})

test('shows the kilos to use before the workout, and the same ones in it', async ({ page }) => {
  await setUp(page)
  const listed = async () => (await page.getByRole('button', { name: /^Goblet squat/ }).innerText()).match(/([\d.]+) kg dumbbell/)![1]!
  const first = await listed()
  await page.getByRole('button', { name: 'Start workout' }).click()
  await expect(page.getByLabel('Set 1 weight in kg')).toHaveValue(first)
  await completeWorkout(page, '30', 'About right')
  await page.getByRole('link', { name: 'Done' }).click()
  await page.goto('/#/train')
  await page.locator('summary', { hasText: 'Full body A' }).click()
  // Every set was past the top of the range, so the plan now lists a heavier weight.
  await expect.poll(async () => Number(await listed())).toBeGreaterThan(Number(first))
})

test('opens every workout with a short warm-up and remembers the machine', async ({ page }) => {
  await setUp(page)
  await page.getByRole('button', { name: /^Warm-up/ }).click()
  const about = page.getByRole('dialog', { name: 'Warm-up: elliptical' })
  await expect(about).toBeVisible()
  expect(await about.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Start workout' }).click()
  const card = page.getByRole('region', { name: 'Warm-up' })
  await expect(card.getByRole('radio', { name: 'Elliptical' })).toBeChecked()
  await card.getByRole('radio', { name: 'Exercise bike' }).click()
  await expect(card.getByText('the easiest on your knees')).toBeVisible()
  await card.getByRole('button', { name: 'Start 5 min timer' }).click()
  await expect(page.getByRole('timer')).toHaveText(/^(5:00|4:5\d)$/)
  await card.getByRole('button', { name: 'Warm-up done' }).click()
  await expect(page.getByRole('timer')).toHaveCount(0)
  await expect(page.getByRole('button', { name: /Warm-up.*5 min on the bike/ })).toBeVisible()
  await completeWorkout(page, '10', 'About right')
  await expect(page.getByText('5 min on the bike')).toBeVisible()

  // It can be skipped: the first ticked set closes it.
  await page.clock.setSystemTime(later(2))
  await page.goto('/#/')
  await reload(page)
  await page.getByRole('button', { name: 'Start workout' }).click()
  await expect(card.getByRole('radio', { name: 'Exercise bike' })).toBeChecked()
  await page.getByRole('button', { name: 'Set 1 done' }).click()
  await expect(card).toHaveCount(0)
})
