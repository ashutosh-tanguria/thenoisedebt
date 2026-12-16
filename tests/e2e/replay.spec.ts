import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'

const evidenceDir = process.env.NOISE_DEBT_EVIDENCE_DIR ?? 'tests/visual/p07'

test('opt-in game replay previews, saves, imports and produces a decodable silent vertical clip', async ({ page }, testInfo) => {
  test.setTimeout(65_000)
  page.setDefaultTimeout(7000)
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.clock.install()
  await page.goto('/?canvas')
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await expect(page.locator('#capture-replay')).not.toBeChecked()
  await page.locator('#capture-replay').check()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Field training' }).click()
  await page.getByRole('radio', { name: /Pure Hide/ }).check()
  await page.locator('#start').click()
  await page.clock.runFor(49_000)
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Bookmark this moment' }).click()
  await page.clock.runFor(9_500)
  await expect(page.getByRole('button', { name: 'Watch replay' })).toBeVisible()
  await page.getByRole('button', { name: 'Watch replay' }).click()
  await page.locator('#replay-highlight').selectOption({ label: 'Manual bookmark' })
  await page.locator('#replay-speed').selectOption('2')
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await page.clock.runFor(300)
  await page.getByRole('button', { name: 'Pause', exact: true }).click()
  await page.screenshot({ path: `${evidenceDir}/replay-viewer.png` })
  const replayDownload = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Save replay file' }).click()
  const replay = await replayDownload
  const replayPath = testInfo.outputPath('round.ndreplay')
  await replay.saveAs(replayPath)
  const data = JSON.parse(await readFile(replayPath, 'utf8'))
  expect(data.frames.length).toBeGreaterThan(80)
  expect(data.frames[0].own.id).toBe('self')
  expect(data.highlights).toHaveLength(1)

  await expect(page.getByRole('button', { name: 'Create vertical clip' })).toBeEnabled()
  await page.getByRole('button', { name: 'Create vertical clip' }).click()
  await expect(page.getByText('Clip ready.', { exact: false })).toBeVisible({ timeout: 20_000 })
  const video = page.locator('#clip-preview')
  await video.evaluate(element => (element as HTMLVideoElement).play())
  await expect.poll(() => video.evaluate(element => (element as HTMLVideoElement).currentTime), { timeout: 3000 }).toBeGreaterThan(.1)
  const metadata = await video.evaluate(async (element: HTMLVideoElement) => {
    if (element.readyState < 2) await new Promise<void>((resolve, reject) => {
      element.addEventListener('loadeddata', () => resolve(), { once: true })
      element.addEventListener('error', () => reject(new Error('Clip decode failed')), { once: true })
    })
    const canvas = document.createElement('canvas')
    canvas.width = 72
    canvas.height = 128
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(element, 0, 0, 72, 128)
    const data = ctx.getImageData(0, 0, 72, 128).data
    return { width: element.videoWidth, height: element.videoHeight, peaks: new Set(data).size }
  })
  expect(metadata.width).toBe(720)
  expect(metadata.height).toBe(1280)
  expect(metadata.peaks).toBeGreaterThan(25)
  await page.screenshot({ path: `${evidenceDir}/clip-preview.png` })
  const clipDownload = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download clip' }).click()
  const clip = await clipDownload
  expect(clip.suggestedFilename()).toMatch(/\.(webm|mp4)$/)
  await clip.saveAs(testInfo.outputPath(clip.suggestedFilename()))

  await page.getByRole('button', { name: 'Close replay' }).click()
  await page.getByRole('button', { name: 'Return to title' }).click()
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.locator('#replay-file').setInputFiles(replayPath)
  await expect(page.getByRole('dialog', { name: 'Midnight Library' })).toBeVisible()
  expect(errors).toEqual([])
})

test('playback preserves a useful file and receipt path when video export is unavailable', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(HTMLCanvasElement.prototype, 'captureStream', { value: undefined }))
  await page.clock.install()
  await page.goto('/?canvas')
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.locator('#capture-replay').check()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Field training' }).click()
  await page.getByRole('radio', { name: /Pure Hide/ }).check()
  await page.locator('#start').click()
  await page.clock.runFor(58_000)
  await expect(page.getByRole('button', { name: 'Save receipt' })).toBeVisible()
  await page.getByRole('button', { name: 'Watch replay' }).click()
  await expect(page.getByRole('button', { name: 'Save replay file' })).toBeEnabled()
  await expect(page.getByRole('button', { name: 'Create vertical clip' })).toBeDisabled()
})
