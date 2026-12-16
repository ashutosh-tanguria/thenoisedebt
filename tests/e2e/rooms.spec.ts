import { test, expect } from '@playwright/test'
import type { Page, WebSocketRoute } from '@playwright/test'
import { distance } from '../../packages/shared/src/core.ts'
import type { Point } from '../../packages/shared/src/core.ts'
import { libraryPath } from '../room-path.ts'
import type { ServerPacket } from '../../packages/shared/src/protocol.ts'
import type { View } from '../../packages/shared/src/round.ts'
import { frameTiming } from './render-timing.ts'

const evidenceDir = process.env.NOISE_DEBT_EVIDENCE_DIR ?? 'tests/visual/p04.1'

function watch(page: Page) {
  let view: View | null = null
  const received: ServerPacket[] = []
  let outbound = 0, inbound = 0
  page.on('websocket', socket => {
    if (!socket.url().endsWith('/ws')) return
    socket.on('framesent', ({ payload }) => { outbound += Buffer.byteLength(payload) })
    socket.on('framereceived', ({ payload }) => {
      inbound += Buffer.byteLength(payload)
      const packet = JSON.parse(payload.toString()) as ServerPacket
      received.push(packet)
      if (received.length > 512) received.shift()
      if (packet.type === 'snapshot') {
        if (packet.full) view = packet.delta
        else if (view) view = { ...view, ...packet.delta }
      }
    })
  })
  return { get view() { return view }, received, traffic: () => ({ outbound, inbound }) }
}

async function aim(page: Page, current: () => Point, goal: Point) {
  await page.bringToFront()
  for (const [axis, positive, negative] of [['x', 'd', 'a'], ['y', 's', 'w']] as const) {
    for (let attempt = 0; attempt < 5; attempt++) {
      const delta = goal[axis] - current()[axis]
      if (Math.abs(delta) < .23) break
      const key = delta > 0 ? positive : negative
      await page.keyboard.down(key)
      try {
        if (Math.abs(delta) < .8) await page.waitForTimeout(Math.max(23, Math.min(105, Math.abs(delta) * 180)))
        else await expect.poll(() => (goal[axis] - current()[axis]) * Math.sign(delta), {
          timeout: 9500, intervals: [18, 22, 30], message: `Reach ${axis} at ${JSON.stringify(goal)} from ${JSON.stringify(current())}`,
        }).toBeLessThan(.23)
      } finally { await page.keyboard.up(key) }
      await page.waitForTimeout(100)
    }
    expect(Math.abs(goal[axis] - current()[axis]), `At ${JSON.stringify(current())}, approaching ${JSON.stringify(goal)}`).toBeLessThan(.28)
  }
}

test('two independent browsers start, finish and rotate roles in a private match', async ({ browser }) => {
  test.setTimeout(80_000)
  const hostContext = await browser.newContext()
  const guestContext = await browser.newContext()
  const quality = process.env.NOISE_DEBT_BENCH_QUALITY ?? 'medium'
  for (const context of [hostContext, guestContext]) await context.addInitScript(quality => {
    localStorage.setItem('noise-debt.settings.1', JSON.stringify({ quality }))
  }, quality)
  try {
    const host = await hostContext.newPage()
    const guest = await guestContext.newPage()
    host.setDefaultTimeout(8000)
    guest.setDefaultTimeout(8000)
    const hostWire = watch(host), guestWire = watch(guest)
    await host.goto(process.env.NOISE_DEBT_FORCE_CANVAS ? '/?canvas&profile' : '/?profile')
    await host.getByRole('button', { name: 'Private rooms' }).click()
    await host.getByRole('textbox', { name: 'Player name', exact: true }).fill('Rowan')
    await host.getByRole('button', { name: 'Create room' }).click()
    const invite = await host.getByRole('link', { name: 'Open invite' }).getAttribute('href')
    expect(invite).toMatch(/\?room=[A-Z2-9]{6}$/)
    await guest.goto(invite! + (process.env.NOISE_DEBT_FORCE_CANVAS ? '&canvas&profile' : '&profile'))
    await guest.getByRole('textbox', { name: 'Player name', exact: true }).fill('Ari')
    await guest.getByLabel('Avatar', { exact: true }).selectOption('Mint')
    await guest.getByRole('button', { name: 'Join room' }).click()
    await expect(host.getByRole('list', { name: 'Players' })).toContainText('Ari')
    await host.getByLabel('Match', { exact: true }).selectOption('single')
    await host.getByLabel('Mode', { exact: true }).selectOption('hide')
    await host.getByRole('button', { name: 'Ready', exact: true }).click()
    await guest.getByRole('button', { name: 'Ready', exact: true }).click()
    await host.screenshot({ path: `${evidenceDir}/online-lobby.png` })
    await host.getByRole('button', { name: 'Start match' }).click()
    await expect.poll(() => [hostWire.view?.own.role, guestWire.view?.own.role].sort()).toEqual(['collector', 'debtor'])
    await expect(host.locator('#role')).toBeVisible()
    await expect(guest.locator('#role')).toBeVisible()
    const hostIsCollector = hostWire.view!.own.role === 'collector'
    const [hunter, hunterWire, debtor, debtorWire] = hostIsCollector ? [host, hostWire, guest, guestWire] : [guest, guestWire, host, hostWire]
    const hidden = debtorWire.view!.own.id
    await expect(hunter.locator('#phase')).toHaveText('HUNT IN PROGRESS', { timeout: 20_000 })
    expect(hunterWire.received.every(packet => !JSON.stringify(packet).includes(hidden))).toBeTruthy()
    await debtor.screenshot({ path: `${evidenceDir}/online-debtor.png` })
    await hunter.bringToFront()
    await expect.poll(() => hunter.evaluate(() => document.visibilityState)).toBe('visible')
    const target = debtorWire.view!.own
    for (const point of libraryPath(hunterWire.view!.own, target)) await aim(hunter, () => hunterWire.view!.own, point)
    expect(distance(hunterWire.view!.own, target)).toBeLessThan(.8)
    const simultaneous = await Promise.all([frameTiming(hunter), frameTiming(debtor)])
    // Sampling both pages can change which page owns keyboard focus.
    await hunter.bringToFront()
    await hunter.keyboard.down('q')
    await expect.poll(() => hunterWire.view?.events.some(event => event.kind === 'scan')).toBeTruthy()
    await hunter.screenshot({ path: `${evidenceDir}/online-collector.png` })
    await hunter.keyboard.up('q')
    await hunter.keyboard.press('Space')
    await expect(hunter.getByRole('heading', { name: 'Collector wins.' })).toBeVisible()
    await expect(debtor.locator('#result-copy')).toContainText('Your outcome · Tagged')
    await debtor.screenshot({ path: `${evidenceDir}/online-receipt.png` })
    await host.bringToFront()
    await expect(host.getByRole('button', { name: 'Open rematch lobby' })).toBeVisible({ timeout: 20_000 })
    await host.getByRole('button', { name: 'Open rematch lobby' }).click()
    await expect(host.getByRole('button', { name: 'Ready', exact: true })).toBeVisible({ timeout: 20_000 })
    await host.getByRole('button', { name: 'Ready', exact: true }).click()
    await guest.getByRole('button', { name: 'Ready', exact: true }).click()
    await host.getByRole('button', { name: 'Start match' }).click()
    await expect(host.locator('#role')).toHaveText(hostIsCollector ? 'DEBTOR' : 'COLLECTOR')
    await expect(guest.locator('#role')).toHaveText(hostIsCollector ? 'COLLECTOR' : 'DEBTOR')
    expect(simultaneous.every(sample => sample.browser.count > 1 && sample.paints.count > 1)).toBeTruthy()
    console.log(`Two-browser ${quality} frame cadence (Collector, Debtor)`, JSON.stringify(simultaneous))
    console.log('Two-browser app bytes', { host: hostWire.traffic(), guest: guestWire.traffic() })
  } finally {
    await Promise.allSettled([hostContext.close(), guestContext.close()])
  }
})

test('mobile Classic keeps touch input and recovers an active seat at 250 ms RTT', async ({ browser }) => {
  test.setTimeout(70_000)
  const desktop = await browser.newContext()
  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true,
    reducedMotion: 'reduce' })
  await mobile.addInitScript(() => {
    localStorage.setItem('noise-debt.settings.1', JSON.stringify({ low: true, contrast: true, reduced: true }))
    if (!navigator.mediaDevices) return
    Object.defineProperty(navigator.mediaDevices, 'getUserMedia', { value: async (request: MediaStreamConstraints) => {
      document.documentElement.dataset.testVideo = String(request.video)
      const audio = new AudioContext()
      await audio.resume()
      const dest = audio.createMediaStreamDestination()
      const oscillator = audio.createOscillator()
      const gain = audio.createGain()
      oscillator.connect(gain).connect(dest)
      gain.gain.setValueAtTime(.003, audio.currentTime)
      gain.gain.setValueAtTime(.12, audio.currentTime + 3.15)
      oscillator.start()
      const track = dest.stream.getAudioTracks()[0]
      const stop = track.stop.bind(track)
      track.stop = () => {
        stop()
        document.documentElement.dataset.testMic = track.readyState
        void audio.close()
      }
      return dest.stream
    } })
  })
  try {
    const host = await desktop.newPage()
    const phone = await mobile.newPage()
    host.setDefaultTimeout(8000)
    phone.setDefaultTimeout(8000)
    let routes: { browser: WebSocketRoute; server: WebSocketRoute } | undefined
    let blockUntil = 0
    let wireView: View | null = null
    let token = ''
    const sent: Record<string, unknown>[] = []
    await phone.routeWebSocket(/\/ws$/, browserSocket => {
      if (performance.now() < blockUntil) { browserSocket.close({ code: 1013 }); return }
      const serverSocket = browserSocket.connectToServer()
      routes = { browser: browserSocket, server: serverSocket }
      const timers = new Set<ReturnType<typeof setTimeout>>()
      const forwarding = (route: WebSocketRoute, message: string | Buffer) => {
        const timer = setTimeout(() => { timers.delete(timer); route.send(message) }, 125)
        timers.add(timer)
      }
      browserSocket.onMessage(message => {
        const val = JSON.parse(message.toString())
        if (val.type === 'input') { sent.push(val); if (sent.length > 400) sent.shift() }
        forwarding(serverSocket, message)
      })
      serverSocket.onMessage(message => {
        const packet = JSON.parse(message.toString()) as ServerPacket
        if (packet.type === 'welcome') token = packet.token
        if (packet.type === 'snapshot') {
          if (packet.full) wireView = packet.delta
          else if (wireView) wireView = { ...wireView, ...packet.delta }
        }
        forwarding(browserSocket, message)
      })
      browserSocket.onClose((code, reason) => {
        for (const timer of timers) clearTimeout(timer)
        serverSocket.close({ code, reason })
      })
      serverSocket.onClose((code, reason) => {
        for (const timer of timers) clearTimeout(timer)
        browserSocket.close({ code, reason })
      })
    })
    await host.goto('/?canvas')
    await host.getByRole('button', { name: 'Private rooms' }).click()
    await host.getByRole('textbox', { name: 'Player name', exact: true }).fill('Desktop reader')
    await host.getByRole('button', { name: 'Create room' }).click()
    const invite = await host.getByRole('link', { name: 'Open invite' }).getAttribute('href')
    await phone.goto(invite! + '&canvas')
    await phone.getByRole('textbox', { name: 'Player name', exact: true }).fill('Touch reader')
    await phone.getByRole('button', { name: 'Join room' }).tap()
    await expect(phone.getByRole('heading', { name: 'Room lobby' })).toBeVisible()
    await phone.screenshot({ path: `${evidenceDir}/online-mobile-lobby.png` })
    await expect(phone.locator('html')).not.toHaveAttribute('data-test-video', /.+/)
    await host.getByRole('button', { name: 'Ready', exact: true }).click()
    await phone.getByRole('button', { name: 'Ready', exact: true }).tap()
    await expect(phone.getByRole('button', { name: 'Unready', exact: true })).toBeVisible({ timeout: 10_000 })
    await expect(host.getByRole('button', { name: 'Start match' })).toBeEnabled({ timeout: 20_000 })
    await host.getByRole('button', { name: 'Start match' }).click()
    await expect(phone.locator('#phase')).toHaveText('HUNT IN PROGRESS', { timeout: 22_000 })
    const original = token
    const own = () => { if (!wireView) throw new Error('Missing touch player snapshot.'); return wireView.own }
    const { id, role, x } = own()
    const joystick = await phone.locator('#joystick').boundingBox()
    expect(joystick).toBeTruthy()
    const touch = await mobile.newCDPSession(phone)
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{
      x: joystick!.x + joystick!.width / 2 + 27, y: joystick!.y + joystick!.height / 2,
    }] })
    await expect.poll(() => own().x).toBeGreaterThan(x + .15)
    await touch.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] })
    await expect.poll(() => own().moving).toBe(false)
    await phone.locator('#noise').tap()
    await expect.poll(() => own().loud).toBe(.6)
    await phone.screenshot({ path: `${evidenceDir}/online-mobile-portrait.png` })
    await phone.locator('#noise').tap()
    await phone.getByRole('button', { name: 'Game settings' }).tap()
    await phone.getByRole('button', { name: 'Calibrate microphone' }).tap()
    await expect(phone.locator('#mic-status')).toContainText('Calibrated', { timeout: 10_000 })
    await phone.getByRole('button', { name: 'Use microphone', exact: true }).tap()
    await expect(phone.locator('#active-mic')).toBeVisible()
    await expect(phone.locator('html')).toHaveAttribute('data-test-video', 'false')
    await expect.poll(() => sent.some(input => typeof input.loud === 'number' && input.loud > 0 && input.loud !== 153)).toBe(true)
    expect(sent.every(input => Object.keys(input).sort().join() === 'charge,dx,dy,loud,round,seq,type,v,whisper' &&
      typeof input.loud === 'number' && Number.isInteger(input.loud) && input.loud >= 0 && input.loud <= 255)).toBeTruthy()
    blockUntil = performance.now() + 2000
    routes!.server.close({ code: 1012 })
    routes!.browser.close({ code: 1012 })
    await expect(phone.locator('#room-connection')).toContainText('Recovering')
    await expect(phone.locator('html')).not.toHaveAttribute('data-test-mic', 'ended')
    await expect(phone.locator('#room-connection')).toBeHidden({ timeout: 11_000 })
    expect(token).not.toBe(original)
    expect(own().id).toBe(id)
    expect(own().role).toBe(role)
    await expect.poll(() => own().loud).toBeGreaterThan(0)
    await expect(phone.locator('#active-mic')).toBeVisible()
    await expect(phone.locator('#noise')).toBeHidden()
    await phone.getByRole('button', { name: 'Game settings' }).tap()
    await phone.getByRole('button', { name: 'Use button input' }).tap()
    await expect(phone.locator('html')).toHaveAttribute('data-test-mic', 'ended')
    await phone.getByRole('button', { name: 'Close settings' }).tap()
    await phone.setViewportSize({ width: 844, height: 390 })
    await phone.locator('#noise').tap()
    await expect.poll(() => own().loud).toBe(.6)
    expect(await phone.evaluate(() => ({ width: innerWidth, scrollWidth: document.documentElement.scrollWidth })))
      .toEqual({ width: 844, scrollWidth: 844 })
    await phone.screenshot({ path: `${evidenceDir}/online-mobile-landscape.png` })
  } finally {
    await Promise.allSettled([desktop.close(), mobile.close()])
  }
})

test('three independent seats demonstrate wall cover, echoes, a distant bill and a Ghost decoy', async ({ browser }) => {
  test.setTimeout(100_000)
  const contexts = await Promise.all(Array.from({ length: 3 }, () => browser.newContext()))
  try {
    const pages = await Promise.all(contexts.map(context => context.newPage()))
    const wires = pages.map(watch)
    const [host, ...guests] = pages
    await host.goto('/?canvas')
    await host.getByRole('button', { name: 'Private rooms' }).click()
    await host.getByRole('textbox', { name: 'Player name', exact: true }).fill('Rowan')
    await host.getByRole('button', { name: 'Create room' }).click()
    const invite = (await host.getByRole('link', { name: 'Open invite' }).getAttribute('href'))!
    for (const [index, guest] of guests.entries()) {
      await guest.goto(invite + '&canvas')
      await guest.getByRole('textbox', { name: 'Player name', exact: true }).fill(['Ari', 'Nico'][index])
      await guest.getByRole('button', { name: 'Join room' }).click()
    }
    await host.getByLabel('Match', { exact: true }).selectOption('single')
    await host.getByLabel('Mode', { exact: true }).selectOption('hide')
    for (const page of pages) await page.getByRole('button', { name: 'Ready', exact: true }).click()
    await host.getByRole('button', { name: 'Start match' }).click()
    await expect.poll(() => wires.map(wire => wire.view?.own.role).sort()).toEqual(['collector', 'debtor', 'debtor'])
    await Promise.all(pages.map(page => expect(page.locator('#role')).toBeVisible()))
    const hunterIndex = wires.findIndex(wire => wire.view?.own.role === 'collector')
    expect(hunterIndex).toBeGreaterThanOrEqual(0)
    const hunter = pages[hunterIndex], hunterWire = wires[hunterIndex]
    const [nearIndex, farIndex] = pages.map((_, index) => index).filter(index => index !== hunterIndex)
    const near = pages[nearIndex], nearWire = wires[nearIndex]
    const far = pages[farIndex], farWire = wires[farIndex]
    await hunter.screenshot({ path: `${evidenceDir}/role-reveal.png` })
    await expect(hunter.locator('#phase')).toHaveText('HUNT IN PROGRESS', { timeout: 20_000 })
    await far.keyboard.down('q')
    await expect.poll(() => farWire.view?.own.debt ?? 0).toBeGreaterThan(0)
    await far.keyboard.up('q')
    expect(hunterWire.view?.contacts).toEqual([])
    expect(hunterWire.view?.actors).toEqual([])
    await far.screenshot({ path: `${evidenceDir}/midnight-library.png` })
    await expect(far.locator('#instrument-caption')).toContainText('BILL DUE', { timeout: 11_000 })
    await far.screenshot({ path: `${evidenceDir}/bill-warning.png` })
    await expect.poll(() => hunterWire.view?.contacts.some(contact => contact.kind === 'bill'), { timeout: 5000 }).toBe(true)
    await expect(hunter.locator('#instrument-caption')).toContainText('BILL')
    await hunter.screenshot({ path: `${evidenceDir}/distant-bill.png` })
    await expect.poll(() => hunterWire.view?.contacts.length).toBe(0)

    const go = async (page: Page, wire: ReturnType<typeof watch>, goal: Point) => {
      for (const point of libraryPath(wire.view!.own, goal)) await aim(page, () => wire.view!.own, point)
    }
    await go(hunter, hunterWire, { x: 20.5, y: 6.5 })
    await go(near, nearWire, { x: 17.5, y: 8.5 })
    await hunter.keyboard.down('q')
    await expect.poll(() => hunterWire.view?.sweep?.rim ?? 0).toBeGreaterThan(4.3)
    expect(hunterWire.view?.actors).toEqual([])
    expect(hunterWire.view?.contacts).toEqual([])
    await hunter.screenshot({ path: `${evidenceDir}/occluded-debtor.png` })
    await hunter.keyboard.up('q')
    await expect(hunter.locator('#instrument-value')).toHaveText('READY')

    await go(near, nearWire, { x: 18.5, y: 8.5 })
    await near.keyboard.down('q')
    await expect.poll(() => hunterWire.view?.contacts.some(c => c.kind === 'ambient')).toBe(true)
    await near.keyboard.up('q')
    await hunter.screenshot({ path: `${evidenceDir}/ambient-contact.png` })
    await expect.poll(() => hunterWire.view?.contacts.some(c => c.kind === 'ambient')).toBe(false)

    await hunter.keyboard.down('q')
    await expect.poll(() => hunterWire.view?.contacts.some(c => c.kind === 'echo'), { intervals: [20, 30, 50] }).toBe(true)
    const echo = hunterWire.view!.contacts.find(c => c.kind === 'echo')!
    await hunter.keyboard.up('q')
    await near.keyboard.down('a')
    await expect.poll(() => distance(nearWire.view!.own, echo.point), { intervals: [20, 30, 50] }).toBeGreaterThan(.35)
    await near.keyboard.up('a')
    expect(hunterWire.view!.contacts.find(c => c.id === echo.id)?.point).toEqual(echo.point)
    expect(hunterWire.view!.actors).toEqual([])
    await hunter.screenshot({ path: `${evidenceDir}/frozen-echo.png` })
    await expect.poll(() => hunterWire.view?.contacts.some(c => c.kind === 'echo')).toBe(false)

    await go(hunter, hunterWire, nearWire.view!.own)
    await hunter.keyboard.press('Space')
    await expect(near.locator('#role')).toHaveText('GHOST')
    await near.keyboard.press('Space')
    await expect.poll(() => hunterWire.view?.contacts.some(c => c.kind === 'ambient')).toBe(true)
    await expect(near.locator('#instrument-value')).toHaveText('1 / 2')
    await near.screenshot({ path: `${evidenceDir}/ghost-decoy.png` })
    expect(nearWire.view!.actors).toEqual([])
  } finally {
    await Promise.allSettled(contexts.map(context => context.close()))
  }
})

test('calibrated Web Audio produces authoritative sonar, ambient debt and machine charge in a Classic room', async ({ browser }) => {
  test.setTimeout(90_000)
  const contexts = await Promise.all([browser.newContext(), browser.newContext()])
  const capture = `${evidenceDir}/online-mic`
  try {
    for (const context of contexts) await context.addInitScript(() => {
      Object.defineProperty(navigator.mediaDevices, 'getUserMedia', { value: async () => {
        const audio = new AudioContext()
        await audio.resume()
        const stream = audio.createMediaStreamDestination()
        const oscillator = audio.createOscillator()
        const gain = audio.createGain()
        gain.gain.value = .003
        oscillator.connect(gain).connect(stream)
        oscillator.start()
        window.addEventListener('test:signal', event => { gain.gain.value = (event as CustomEvent<number>).detail })
        return stream.stream
      } })
    })
    const [host, guest] = await Promise.all(contexts.map(context => context.newPage()))
    const pages = [host, guest]
    const wires = pages.map(watch)
    const signal = (page: Page, value: number) => page.evaluate(level => {
      const start = performance.now()
      window.dispatchEvent(new CustomEvent('test:signal', { detail: level }))
      return start
    }, value)
    await host.goto('/?canvas')
    await host.getByRole('button', { name: 'Private rooms' }).click()
    await host.getByRole('textbox', { name: 'Player name' }).fill('Mic host')
    await host.getByRole('button', { name: 'Create room' }).click()
    await guest.goto((await host.getByRole('link', { name: 'Open invite' }).getAttribute('href'))!)
    await guest.getByRole('textbox', { name: 'Player name' }).fill('Mic guest')
    await guest.getByRole('button', { name: 'Join room' }).click()
    await Promise.all(pages.map(async page => {
      await page.getByRole('button', { name: 'Input and accessibility settings' }).click()
      await page.getByRole('button', { name: 'Calibrate microphone' }).click()
      await expect(page.locator('#mic-status')).toContainText('Comfortable sound')
      await signal(page, .09)
      await expect(page.locator('#mic-status')).toContainText('Calibrated')
      await signal(page, 0)
      await page.getByRole('button', { name: 'Use microphone', exact: true }).click()
      await page.getByRole('button', { name: 'Ready', exact: true }).click()
    }))
    await host.getByRole('button', { name: 'Start match' }).click()
    await expect(host.locator('#phase')).toHaveText('HUNT IN PROGRESS', { timeout: 22_000 })
    const hunterIndex = wires.findIndex(wire => wire.view?.own.role === 'collector')
    expect(hunterIndex).toBeGreaterThanOrEqual(0)
    const hunter = pages[hunterIndex], hunterWire = wires[hunterIndex]
    const debtor = pages[1 - hunterIndex], debtorWire = wires[1 - hunterIndex]
    await expect(hunter.locator('#desktop-noise')).toBeHidden()
    expect(debtorWire.view?.own.debt).toBe(0)
    await hunter.bringToFront()
    const started = await signal(hunter, .09)
    const meterAt = await hunter.waitForFunction(() => document.querySelector('.hud.input-active') ? performance.now() : false)
    const sonarAt = await hunter.waitForFunction(() => document.getElementById('tokens')?.textContent?.includes('tiles') ? performance.now() : false)
    console.log('Synthetic online attack latency, ms', {
      localMeter: Math.round(Number(await meterAt.jsonValue()) - started),
      serverSweepVisible: Math.round(Number(await sonarAt.jsonValue()) - started),
    })
    await expect.poll(() => hunterWire.view?.sweep?.radius ?? 0).toBeGreaterThan(2.8)
    await hunter.screenshot({ path: `${capture}-collector.png` })
    await signal(hunter, 0)
    await expect(hunter.locator('#instrument-value')).toHaveText('READY')
    const go = async (page: Page, wire: ReturnType<typeof watch>, goal: Point) => {
      for (const point of libraryPath(wire.view!.own, goal)) await aim(page, () => wire.view!.own, point)
    }
    const scanner = debtorWire.view!.goals.find(goal => goal.id === 'returns')!
    await go(hunter, hunterWire, { x: 19.5, y: 21.5 })
    await go(debtor, debtorWire, { x: 19.5, y: 23.5 })
    const goalProgress = () => debtorWire.view!.goals.find(goal => goal.id === scanner.id)!.progress
    const initialProgress = goalProgress()
    await debtor.bringToFront()
    await expect(debtor.locator('#desktop-action')).toBeHidden()
    // Speaking within valid range automatically charges the machine in Microphone Mode (no Space key!)
    await signal(debtor, .09)
    await expect.poll(() => debtorWire.view?.own.debt ?? 0).toBeGreaterThan(0)
    await expect.poll(() => hunterWire.view?.contacts.some(contact => contact.kind === 'ambient')).toBe(true)
    await expect.poll(goalProgress).toBeGreaterThan(initialProgress)
    await expect(debtor.locator('#interaction')).toContainText('Charging')
    await debtor.screenshot({ path: `${capture}-charge.png` })
    await signal(debtor, 0)
    await expect.poll(() => debtorWire.view?.own.loud).toBe(0)
    const settled = { progress: goalProgress(), debt: debtorWire.view?.own.debt }
    await debtor.waitForTimeout(400)
    expect({ progress: goalProgress(), debt: debtorWire.view?.own.debt }).toEqual(settled)
  } finally { await Promise.allSettled(contexts.map(context => context.close())) }
})
