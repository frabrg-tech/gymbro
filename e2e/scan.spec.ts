import { mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test, type Page } from '@playwright/test'

const CODE = '8001234567897'

/** Draws an EAN-13 barcode as the black and white bars a camera would see. */
function bars(code: string): string {
  const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011']
  const SETS = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL']
  const flip = (s: string) => s.replace(/./g, (b) => (b === '1' ? '0' : '1'))
  const right = (d: string) => flip(L[Number(d)]!)
  const left = [...code.slice(1, 7)].map((d, i) => (SETS[Number(code[0])]![i] === 'L' ? L[Number(d)]! : [...right(d)].reverse().join('')))
  return `101${left.join('')}01010${[...code.slice(7)].map(right).join('')}101`
}

/** A one-picture film that Chrome plays in place of a camera. */
function film(): string {
  const [W, H, SCALE] = [640, 480, 4]
  const code = bars(CODE)
  const from = Math.round((W - code.length * SCALE) / 2)
  const light = Buffer.alloc(W * H, 200)
  for (let y = 150; y < 330; y++) for (let x = 0; x < code.length * SCALE; x++) if (code[Math.floor(x / SCALE)] === '1') light[y * W + from + x] = 30
  const frame = Buffer.concat([Buffer.from('FRAME\n'), light, Buffer.alloc((W * H) / 2, 128)])
  const dir = join(tmpdir(), 'gymbro-e2e')
  mkdirSync(dir, { recursive: true })
  const file = join(dir, `barcode-${process.pid}.y4m`)
  writeFileSync(file, Buffer.concat([Buffer.from(`YUV4MPEG2 W${W} H${H} F10:1 Ip A1:1 C420jpeg\n`), frame, frame]))
  return file
}

// Once the service worker takes over, requests pass by `page.route`.
test.use({ serviceWorkers: 'block', launchOptions: { args: ['--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${film()}`] } })

const BISCUITS = { code: CODE, product_name: 'Frollini', brands: 'Forno Test', nutriments: { 'energy-kcal_100g': 480, proteins_100g: 7, carbohydrates_100g: 68, fat_100g: 19 }, quantity: '350 g', product_quantity: '350', categories_tags: ['en:snacks', 'en:biscuits-and-cakes', 'en:biscuits'] }

async function openScanner(page: Page) {
  await page.getByRole('button', { name: 'Add food to breakfast' }).click()
  await page.getByRole('button', { name: 'Scan a barcode' }).click()
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Date of birth').fill('1995-06-15')
  await page.getByLabel('Height').fill('178')
  await page.getByLabel('Weight').fill('75')
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: 'See my plan' }).click()
  await page.getByRole('button', { name: 'Start with this plan' }).click()
  await page.goto('/#/food')
})

test('scans biscuits, counts them, and remembers how many are in the pack', async ({ page, context }) => {
  await context.grantPermissions(['camera'])
  let asked = 0
  await page.route('https://world.openfoodfacts.org/**', (r) => {
    asked++
    return r.fulfill({ json: { product: r.request().url().includes(CODE) ? BISCUITS : undefined } })
  })
  await openScanner(page)
  await expect(page.getByRole('heading', { name: 'Frollini (Forno Test)' })).toBeVisible({ timeout: 15_000 })
  // The camera is off again.
  await expect(page.locator('video')).toHaveCount(0)
  await expect(page.getByLabel('How many biscuits?')).toHaveValue('1')
  await page.getByRole('button', { name: 'More' }).click()
  await page.getByRole('button', { name: 'More' }).click()
  await expect(page.getByText('3 biscuits is about 24 g.')).toBeVisible()
  await page.getByLabel(/How many biscuits are in a full pack/).fill('35')
  await expect(page.getByText('3 biscuits is 30 g.')).toBeVisible()
  await page.getByRole('button', { name: 'Add food', exact: true }).click()
  await expect(page.getByText('3 biscuits (30 g), 144 kcal, 2.1 g protein')).toBeVisible()

  // The second scan needs no connection, and keeps the weight of one biscuit.
  await openScanner(page)
  await expect(page.getByLabel('How many biscuits?')).toHaveValue('3', { timeout: 15_000 })
  await expect(page.getByText('3 biscuits is 30 g.')).toBeVisible()
  expect(asked).toBe(1)
})

test('says what to do when the camera is not allowed', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('no', 'NotAllowedError'))
  })
  await page.reload()
  await openScanner(page)
  await expect(page.getByText('GymBro may not use the camera.')).toBeVisible()
  await page.getByRole('button', { name: 'Type the number' }).click()
  await expect(page.getByLabel('Food name or barcode number')).toBeVisible()
})
