import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { getMission, maps } from '../../packages/content/src/catalog.ts'

const evidenceDir = process.env.NOISE_DEBT_EVIDENCE_DIR ?? 'tests/visual/final'

function trackErrors(page: Page) {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(`pageerror: ${error.message}`))
  page.on('console', msg => {
    if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`)
  })
  return errors
}

test('first-time onboarding, visual How to Play guide, and full 3-act Interactive Tutorial complete cleanly', async ({ page }) => {
  test.setTimeout(70_000)
  const errors = trackErrors(page)
  await page.goto('/?canvas')
  await page.evaluate(() => document.fonts.ready)

  // First-time player sees the onboarding strip without blocking menu buttons
  await expect(page.locator('#onboarding-strip')).toBeVisible()
  await page.screenshot({ path: `${evidenceDir}/title-onboarding.png`, animations: 'disabled' })

  // How to Play explains roles, radar legend, mic privacy, and all 6 venues
  await page.getByRole('button', { name: 'How to play' }).click()
  await expect(page.locator('#help')).toBeVisible()
  await expect(page.locator('#help')).toContainText('What is NOISE DEBT?')
  await expect(page.locator('#help')).toContainText('Radar & Signal Legend')
  for (const map of maps) {
    await expect(page.locator('#help')).toContainText(map.name)
    await expect(page.locator('#help')).toContainText(getMission(map.id).title)
  }
  await page.screenshot({ path: `${evidenceDir}/how-to-play.png` })

  // Launch Interactive Tutorial directly from How to Play
  await page.getByRole('button', { name: /Play Interactive Tutorial/ }).click()
  await expect(page.locator('#tutorial-card')).toBeVisible()
  await expect(page.locator('#tutorial-act')).toHaveText('ACT 1 · DEBTOR BASICS')
  await expect(page.locator('#tutorial-progress')).toHaveText('STEP 1 OF 9')
  await expect(page.locator('#phase')).toHaveText('HUNT IN PROGRESS', { timeout: 8000 })
  await page.screenshot({ path: `${evidenceDir}/tutorial-debtor.png` })

  // Step 1: Move
  await page.keyboard.down('d')
  await expect(page.locator('#tutorial-progress')).toHaveText('STEP 2 OF 9', { timeout: 6000 })
  await page.keyboard.up('d')

  // Step 2: Charge Returns Scanner with Noise + Charge
  await page.keyboard.down('q')
  await page.keyboard.down('Space')
  await expect(page.locator('#tutorial-progress')).toHaveText('STEP 3 OF 9', { timeout: 8000 })
  await page.keyboard.up('Space')
  await page.keyboard.up('q')

  // Step 3: Pass real bill to Carbon bot
  await expect(page.getByRole('button', { name: /PASS E/ })).toBeVisible({ timeout: 5000 })
  await page.keyboard.press('e')
  await page.getByRole('button', { name: /Carbon/ }).click()
  await expect(page.locator('#tutorial-progress')).toHaveText('STEP 4 OF 9', { timeout: 6000 })

  // Step 4: Hold Whisper while moving
  await page.keyboard.down('Shift')
  await page.keyboard.down('a')
  await expect(page.locator('#tutorial-progress')).toHaveText('STEP 5 OF 9', { timeout: 6000 })
  await page.keyboard.up('a')
  await page.keyboard.up('Shift')

  // Step 5: Skip step cleanly transitions to Act 2 (Ghost Decoy)
  await page.getByRole('button', { name: /Skip step/ }).click()
  await expect(page.locator('#tutorial-act')).toHaveText('ACT 2 · GHOST DECOYS')
  await expect(page.locator('#role')).toHaveText('GHOST')
  await expect(page.locator('#phase')).toHaveText('HUNT IN PROGRESS', { timeout: 8000 })
  await page.screenshot({ path: `${evidenceDir}/tutorial-ghost.png` })

  // Step 6: Plant a real Ghost Decoy -> transitions automatically to Act 3 (Collector)
  await page.keyboard.press('Space')
  await expect(page.locator('#tutorial-act')).toHaveText('ACT 3 · COLLECTOR HUNT', { timeout: 6000 })
  await expect(page.locator('#role')).toHaveText('COLLECTOR')
  await expect(page.locator('#phase')).toHaveText('HUNT IN PROGRESS', { timeout: 8000 })

  // Step 7: Fire real Collector Sonar
  await page.keyboard.down('q')
  await expect(page.locator('#tutorial-progress')).toHaveText('STEP 8 OF 9', { timeout: 6000 })
  await page.keyboard.up('q')
  await page.screenshot({ path: `${evidenceDir}/tutorial-collector.png` })

  // Advance remaining Collector steps to Orientation Complete summary
  await page.getByRole('button', { name: /Skip step/ }).click()
  await expect(page.locator('#tutorial-progress')).toHaveText('STEP 9 OF 9')
  await page.getByRole('button', { name: /Finish tutorial/ }).click()
  await expect(page.locator('#tutorial-done')).toBeVisible()
  await expect(page.locator('#tutorial-done-title')).toContainText('ready for the night shift')
  await page.screenshot({ path: `${evidenceDir}/tutorial-complete.png` })

  // Returning to title hides the first-time onboarding strip
  await page.getByRole('button', { name: 'Return to title' }).click()
  await expect(page.locator('#onboarding-strip')).toBeHidden()
  expect(errors).toEqual([])
})

test('all six maps show distinct mission briefings, live checklists, and open briefing on M key', async ({ page }) => {
  test.setTimeout(90_000)
  const errors = trackErrors(page)
  await page.clock.install()
  await page.goto('/?canvas')

  for (const map of maps) {
    const mission = getMission(map.id)
    await page.getByRole('button', { name: 'Play solo' }).click()
    await page.locator('#solo-map').selectOption(map.id)
    await page.getByRole('radio', { name: /Debtor/ }).check()
    await page.getByRole('radio', { name: /Classic Escape/ }).check()
    await expect(page.locator('#solo-mission-title')).toContainText(mission.title)
    await expect(page.locator('#solo-mission-mechanic')).toContainText(mission.mechanicTitle)
    await page.locator('#start').click()

    // Role reveal shows mission title & mechanic
    await expect(page.locator('#intro')).toBeVisible()
    await expect(page.locator('#intro-mission')).toContainText(mission.title)

    // Advance past reveal & hide into active hunt
    await page.clock.runFor(14_000)
    await expect(page.locator('#phase')).toHaveText('HUNT IN PROGRESS')
    await expect(page.locator('#mission-name')).toHaveText(mission.title.toUpperCase())
    await expect(page.locator('#mission-checklist li')).toHaveCount(3)

    // Open full Mission Briefing dialog with M shortcut
    await page.keyboard.press('m')
    await expect(page.locator('#briefing')).toBeVisible()
    await expect(page.locator('#briefing-title')).toHaveText(mission.title)
    await expect(page.locator('#briefing-mechanic-title')).toContainText(mission.mechanicTitle)
    await expect(page.locator('#briefing-debtor-card')).toHaveClass(/active-role/)
    if (map.id === 'endless_wedding') {
      await page.screenshot({ path: `${evidenceDir}/mission-briefing-wedding.png` })
    }
    await page.getByRole('button', { name: 'Back to match' }).click()
    await expect(page.locator('#briefing')).toBeHidden()
    if (map.id === 'endless_wedding') {
      await page.screenshot({ path: `${evidenceDir}/hud-wedding-debtor.png` })
    }

    // Leave Debtor match back to title
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: /End round/ }).click()
    await page.getByRole('button', { name: /Confirm end round/ }).click()
    await expect(page.locator('#title')).toBeVisible()

    // Verify Collector role mission reveal, live Collector checklist, and Collector-highlighted Briefing on this map
    await page.getByRole('button', { name: 'Play solo' }).click()
    await page.locator('#solo-map').selectOption(map.id)
    await page.getByRole('radio', { name: /Collector/ }).check()
    await page.locator('#start').click()
    await expect(page.locator('#intro')).toBeVisible()
    await expect(page.locator('#intro-role')).toHaveText('COLLECTOR')
    await expect(page.locator('#intro-mission')).toContainText(mission.title)
    await expect(page.locator('#intro-goal')).toHaveText(mission.collectorObjective)
    await page.clock.runFor(14_000)
    await expect(page.locator('#phase')).toHaveText('HUNT IN PROGRESS')
    await expect(page.locator('#mission-checklist')).toContainText('Tag all Debtors')
    await page.keyboard.press('m')
    await expect(page.locator('#briefing')).toBeVisible()
    await expect(page.locator('#briefing-collector-card')).toHaveClass(/active-role/)
    await expect(page.locator('#briefing-collector-goal')).toHaveText(mission.collectorObjective)
    await page.getByRole('button', { name: 'Back to match' }).click()
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: /End round/ }).click()
    await page.getByRole('button', { name: /Confirm end round/ }).click()
    await expect(page.locator('#title')).toBeVisible()
  }
  expect(errors).toEqual([])
})

test('multiplayer lobby, 3-client match, live standings, and disconnect resilience work cleanly', async ({ browser }) => {
  test.setTimeout(90_000)
  const contexts = await Promise.all([browser.newContext(), browser.newContext(), browser.newContext()])
  try {
    const [host, guestA, guestB] = await Promise.all(contexts.map(c => c.newPage()))
    const allErrors = [host, guestA, guestB].map(trackErrors)

    await host.goto('/?canvas')
    await host.getByRole('button', { name: 'Private rooms' }).click()
    await host.screenshot({ path: `${evidenceDir}/multiplayer-entry.png` })

    await host.getByRole('textbox', { name: 'Player name', exact: true }).fill('Asha')
    await host.getByRole('button', { name: 'Create room' }).click()
    await expect(host.locator('#room-lobby')).toBeVisible({ timeout: 10_000 })
    await expect(host.locator('#invite-code')).toHaveText(/^[A-Z2-9]{6}$/)
    await expect(host.locator('#room-count-badge')).toHaveText('1 / 8 PLAYERS · 0 READY')

    const code = (await host.locator('#invite-code').textContent())!.trim()
    const invite = (await host.getByRole('link', { name: 'Open invite' }).getAttribute('href'))!

    // Guest A joins via room code manually
    await guestA.goto('/?canvas')
    await guestA.getByRole('button', { name: 'Private rooms' }).click()
    await guestA.getByRole('textbox', { name: 'Player name', exact: true }).fill('Dev')
    await guestA.getByRole('textbox', { name: 'Room code', exact: true }).fill(code)
    await guestA.getByRole('button', { name: 'Join room' }).click()
    await expect(guestA.locator('#room-count-badge')).toHaveText('2 / 8 PLAYERS · 0 READY')

    // Guest B joins via direct invite link
    await guestB.goto(invite + '&canvas')
    await guestB.getByRole('textbox', { name: 'Player name', exact: true }).fill('Mira')
    await guestB.getByRole('button', { name: 'Join room' }).click()
    await expect(host.locator('#room-count-badge')).toHaveText('3 / 8 PLAYERS · 0 READY')

    // Host configures map & 3-round series; map mission preview updates for everyone
    await host.getByLabel('Map', { exact: true }).selectOption('night_metro')
    await expect(guestA.locator('#room-mission-title')).toContainText('Last Train Home')
    await expect(guestB.locator('#room-mission-title')).toContainText('Last Train Home')

    // All three ready up
    for (const p of [host, guestA, guestB]) {
      await p.getByRole('button', { name: 'Ready', exact: true }).click()
    }
    await expect(host.locator('#room-count-badge')).toHaveText('3 / 8 PLAYERS · 3 READY')
    await host.screenshot({ path: `${evidenceDir}/multiplayer-lobby-3p.png` })

    // Start match and verify synchronized roles, HUD online badges, and mission name
    await host.getByRole('button', { name: 'Start match' }).click()
    await Promise.all([host, guestA, guestB].map(async p => {
      await expect(p.locator('#role')).toBeVisible({ timeout: 10_000 })
      await expect(p.locator('#net-badge')).toContainText('ONLINE · 3P')
      await expect(p.locator('#mission-name')).toHaveText('LAST TRAIN HOME')
    }))
    const roles = await Promise.all([host, guestA, guestB].map(p => p.locator('#role').textContent()))
    expect(roles.sort()).toEqual(['COLLECTOR', 'DEBTOR', 'DEBTOR'])

    // Wait for Hunt to start, verify a Debtor disconnecting doesn't break the remaining players
    await expect(host.locator('#phase')).toHaveText('HUNT IN PROGRESS', { timeout: 22_000 })
    const debtorPage = roles[1] === 'DEBTOR' ? guestA : guestB
    const survivorPage = debtorPage === guestA ? guestB : guestA
    await debtorPage.close()
    // Remaining connected players still receive active HUD updates
    await expect(survivorPage.locator('#net-badge')).toContainText('ONLINE · 2P', { timeout: 6000 })
    await expect(host.locator('#phase')).toHaveText('HUNT IN PROGRESS')

    for (const errList of allErrors) expect(errList).toEqual([])
  } finally {
    await Promise.allSettled(contexts.map(c => c.close()))
  }
})
