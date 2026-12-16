import { expect, test } from '@playwright/test'
import { maps } from '../../packages/content/src/catalog.ts'
import { wedding } from '../../packages/content/src/venues.ts'
import { Round } from '../../packages/shared/src/round.ts'
import { libraryPath } from '../room-path.ts'

const evidenceDir = process.env.NOISE_DEBT_EVIDENCE_DIR ?? 'tests/visual/p05'

for (const map of maps) test(`${map.name}: authentic preview, Debtor play and Collector sonar`, async ({ page }) => {
  await page.clock.install()
  page.setDefaultTimeout(6000)
  const failures: string[] = []
  page.on('pageerror', error => failures.push(error.message))
  const open = async () => {
    await page.goto('/?canvas')
    await page.getByRole('button', { name: 'Play solo' }).click()
    await page.locator('#solo-map').selectOption(map.id)
    await expect(page.getByRole('img', { name: `${map.name} illustrated floor plan` })).toBeVisible()
  }
  await open()
  await page.screenshot({ path: `${evidenceDir}/${map.id}-preview.png` })
  await page.locator('#start').click()
  await page.clock.runFor(5100)
  await expect(page.locator('#role')).toHaveText('DEBTOR')
  await expect(page.locator('#intro')).toBeHidden()
  await page.screenshot({ path: `${evidenceDir}/${map.id}-debtor.png` })
  await open()
  await page.getByRole('radio', { name: /Collector/ }).check()
  await page.screenshot({ path: `${evidenceDir}/${map.id}-costume.png` })
  await page.getByRole('radio', { name: /Pure Hide/ }).check()
  await page.locator('#start').click()
  await page.clock.runFor(15100)
  await expect(page.locator('#phase')).toHaveText('HUNT IN PROGRESS')
  await page.keyboard.down('q')
  await page.clock.runFor(500)
  await expect(page.locator('#tokens')).toHaveText('4.4 tiles')
  await page.screenshot({ path: `${evidenceDir}/${map.id}-collector.png` })
  await page.keyboard.up('q')
  expect(failures).toEqual([])
})

test('a challenge creates a fresh room with validated rules and hides invite details in streamer mode', async ({ page }) => {
  await page.goto('/?challenge=night_metro&mode=hide&transfer=off')
  await expect(page.locator('#challenge-note')).toContainText('Night Metro')
  await page.getByRole('textbox', { name: 'Player name', exact: true }).fill('Private Alias')
  await page.getByRole('button', { name: 'Create room' }).click()
  await expect(page.locator('#room-map')).toHaveValue('night_metro')
  await expect(page.locator('#room-mode')).toHaveValue('hide')
  await expect(page.locator('#room-transfer')).not.toBeChecked()
  await expect(page.getByRole('link', { name: 'Open invite' })).toHaveAttribute('href', /\?room=[A-Z2-9]{6}$/)
  await page.locator('#streamer-mode').check()
  await expect(page.locator('#invite-code')).toHaveText('Invite hidden')
  await expect(page.getByRole('link', { name: 'Open invite' })).toBeHidden()
  await expect(page.getByRole('list', { name: 'Players' })).toContainText('Player 1')
  await expect(page.getByRole('list', { name: 'Players' })).not.toContainText('Private Alias')
})

test('venue warnings use game time and Metro artwork agrees with the authoritative short sweep', async ({ page }) => {
  await page.clock.install()
  await page.goto('/?canvas')
  await page.getByRole('button', { name: 'Play solo' }).click()
  await page.locator('#solo-map').selectOption('night_metro')
  await page.getByRole('radio', { name: /Collector/ }).check()
  await page.getByRole('radio', { name: /Pure Hide/ }).check()
  await page.locator('#start').click()
  await page.clock.runFor(47_500)
  await expect(page.locator('#venue-status')).toContainText('Train Window in')
  await page.clock.runFor(3000)
  await expect(page.locator('#venue-status')).toContainText('Train Window ·')
  await page.keyboard.down('q')
  await page.clock.runFor(610)
  await expect(page.locator('#tokens')).toHaveText('2.2 tiles')
  await page.screenshot({ path: `${evidenceDir}/night_metro-train-window.png` })
  await page.keyboard.up('q')
})

test('eight real Debtor portraits fit in the mobile selection and a named cosmetic can be chosen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/?canvas')
  await page.getByRole('button', { name: 'Play solo' }).click()
  await page.getByText('Meet the Debtors', { exact: true }).click()
  await expect(page.locator('#cast-gallery button')).toHaveCount(8)
  await page.getByRole('button', { name: /Choose Rook/ }).click()
  await expect(page.locator('#solo-avatar-job')).toHaveText('Midnight Wanderer')
  await expect(page.getByRole('button', { name: /Choose Rook/ })).toHaveAttribute('aria-pressed', 'true')
  await page.locator('#cast-gallery').scrollIntoViewIfNeeded()
  await page.screenshot({ path: `${evidenceDir}/mobile-cast.png` })
})

test('Wedding mandap and walking poses can be seen from the live Debtor route', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(crypto, 'getRandomValues', { value: (array: Uint32Array) => array.fill(1) }))
  await page.clock.install()
  await page.goto('/?canvas&profile')
  await page.getByRole('button', { name: 'Play solo' }).click()
  await page.locator('#solo-map').selectOption(wedding.id)
  await page.evaluate(async () => {
    const asset = new Image()
    asset.src = '/art/wedding-mandap.webp'
    await asset.decode()
  })
  const start = new Round(wedding, { collector: 1, mode: 'classic', seed: 1 }).actors[0]
  const path = libraryPath(start, { x: 34.5, y: 18.5 }, true, wedding)
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 1000))
  await page.locator('#start').click({ force: true })
  await page.clock.runFor(5200)
  for (let i = 1; i < path.length; i++) {
    const { x, y } = path[i], prior = path[i - 1]
    const key = x > prior.x ? 'd' : x < prior.x ? 'a' : y > prior.y ? 's' : 'w'
    await page.keyboard.down(key)
    const ms = (Math.abs(x - prior.x) + Math.abs(y - prior.y)) * 250
    if (i === path.length - 1) {
      await page.clock.runFor(ms - 170)
      await page.screenshot({ path: `${evidenceDir}/wedding-walk-1.png` })
      await page.clock.runFor(170)
      await page.screenshot({ path: `${evidenceDir}/wedding-walk-2.png` })
    } else await page.clock.runFor(ms)
    await page.keyboard.up(key)
  }
  await page.clock.runFor(200)
  await expect(page.locator('#role')).toHaveText('DEBTOR')
  await page.screenshot({ path: `${evidenceDir}/wedding-mandap.png` })
  console.log('Wedding terrain bake (ms)', await page.locator('#world').getAttribute('data-terrain-build-ms'))
})
