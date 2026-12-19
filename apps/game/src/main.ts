import '@fontsource/barlow-condensed/latin-800.css'
import '@fontsource/barlow-condensed/latin-900.css'
import '@fontsource-variable/space-grotesk/wght.css'
import './style.css'
import { collectors, debtors } from '../../../packages/content/src/cast.ts'
import { getMap, getMission } from '../../../packages/content/src/catalog.ts'
import { balance as b, hz } from '../../../packages/shared/src/config.ts'
import { advanceClock, distance, clamp } from '../../../packages/shared/src/core.ts'
import { lineOfSight } from '../../../packages/shared/src/map.ts'
import { PracticeBot } from '../../../packages/shared/src/bots.ts'
import { sonarRadius } from '../../../packages/shared/src/radar.ts'
import { SonarPreview } from './audio/sonar-preview.ts'
import { ND, project, receipt, Round } from '../../../packages/shared/src/round.ts'
import type { Action, EmoteKind, Intent } from '../../../packages/shared/src/input.ts'
import { roomCodePattern } from '../../../packages/shared/src/protocol.ts'
import type { Receipt, RoundDuration, ServerPacket } from '../../../packages/shared/src/protocol.ts'
import type { GameEvent, Mode, Submission, View } from '../../../packages/shared/src/round.ts'
import { presetFromGain, sensitivityGain } from './audio/levels.ts'
import type { SensitivityPreset } from './audio/levels.ts'
import { Microphone } from './audio/microphone.ts'
import { Synth } from './audio/synth.ts'
import { World } from './render/world.ts'
import type { Quality } from './render/world.ts'
import { character } from './render/characters.ts'
import { frontHeads } from './render/headArt.ts'
import { signalStyle } from './render/scope.ts'
import { byId, page, roleCopy } from './ui.ts'
import { RoomConnection } from './network.ts'
import { RoomUI } from './room-ui.ts'
import { setupMapPicker } from './map-picker.ts'
import { ReplayHistory } from './replay-data.ts'
import { ReplayPlayer, saveFile } from './replay-player.ts'
import { TutorialController } from './tutorial.ts'
import type { TutorialAct, TutorialTarget } from './tutorial.ts'

const shell = byId('game')
shell.innerHTML = page
shell.classList.add('menu')
const world = new World(byId('world'))
byId('radar-mount').append(world.radar)
const synth = new Synth()
const mic = new Microphone(updateMicrophone)
const sonarPreview = new SonarPreview(byId<HTMLCanvasElement>('cal-sweep'))
const micLab = byId<HTMLDetailsElement>('mic-lab')
let lastLabPaint = 0

const settings = byId<HTMLDialogElement>('settings')
const selection = byId<HTMLDialogElement>('selection')
const results = byId<HTMLDialogElement>('receipt')
const targetDialog = byId<HTMLDialogElement>('pass-select')
const briefingDialog = byId<HTMLDialogElement>('briefing')
const tutorialDoneDialog = byId<HTMLDialogElement>('tutorial-done')
const helpDialog = byId<HTMLDialogElement>('help')
const tutorial = new TutorialController()
let currentWaypoint: TutorialTarget | null = null
const hud = byId('hud')
const title = byId('title')
const online = new RoomConnection(updateRoom)
const roomUI = new RoomUI(online, exitRoom)
const displayPracticeMap = setupMapPicker('solo')
const practiceMap = byId<HTMLSelectElement>('solo-map')
const practiceAvatar = byId<HTMLSelectElement>('solo-avatar')
const collectorMapOrder = ['midnight_library', 'hostel_block_c', 'night_metro', 'endless_wedding', 'orbital_quiet', 'toy_room'] as const
const collectorCanvases: { mapId: (typeof collectorMapOrder)[number]; canvas: HTMLCanvasElement; button: HTMLButtonElement }[] = []
for (const mapId of collectorMapOrder) {
  const card = document.createElement('button')
  card.type = 'button'
  card.dataset.collectorMap = mapId
  card.setAttribute('aria-label', `Preview ${collectors[mapId]} on ${getMap(mapId).name}`)
  const portrait = document.createElement('canvas')
  portrait.width = 90; portrait.height = 88
  portrait.setAttribute('aria-hidden', 'true')
  const caption = document.createElement('span')
  caption.textContent = collectors[mapId]
  const venueSub = document.createElement('small')
  venueSub.textContent = getMap(mapId).name.replace('The ', '').replace(', 3 AM', '')
  card.append(portrait, caption, venueSub)
  card.onclick = () => {
    practiceMap.value = mapId
    practiceMap.dispatchEvent(new Event('change'))
  }
  byId('collector-gallery').append(card)
  collectorCanvases.push({ mapId, canvas: portrait, button: card })
}
const debtorCanvases: { index: number; canvas: HTMLCanvasElement }[] = []
for (const [index, debtor] of debtors.entries()) {
  practiceAvatar.add(new Option(debtor.name, String(index)))
  const card = document.createElement('button')
  card.type = 'button'
  card.dataset.debtor = String(index)
  card.setAttribute('aria-label', `Choose ${debtor.name}, ${debtor.job}`)
  const portrait = document.createElement('canvas')
  portrait.width = 90; portrait.height = 88
  portrait.setAttribute('aria-hidden', 'true')
  const paint = () => {
    const ctx = portrait.getContext('2d')!
    ctx.clearRect(0, 0, 90, 88)
    character(ctx, 45, 80, 'debtor', index, .9, 1, false, 0, 1.18)
  }
  paint()
  if (!frontHeads.complete) frontHeads.addEventListener('load', paint, { once: true })
  const caption = document.createElement('span')
  caption.textContent = debtor.name
  const jobSub = document.createElement('small')
  jobSub.textContent = debtor.job
  card.append(portrait, caption, jobSub)
  card.onclick = () => {
    practiceAvatar.value = String(index)
    practiceAvatar.dispatchEvent(new Event('change'))
  }
  byId('cast-gallery').append(card)
  debtorCanvases.push({ index, canvas: portrait })
}
try { practiceAvatar.value = String(clamp(Number(localStorage.getItem('noise-debt.avatar') ?? 0) || 0, 0, 7)) } catch { /* Play with the default avatar. */ }
practiceAvatar.onchange = () => {
  updateCast()
  try { localStorage.setItem('noise-debt.avatar', practiceAvatar.value) } catch { /* Play without persistence. */ }
}
practiceMap.onchange = () => {
  displayPracticeMap()
  updateCast()
  byId('start').textContent = practiceMap.value === 'midnight_library' ? 'ENTER LIBRARY' : 'START ROUND'
}
const settingsKey = 'noise-debt.settings.1'
const defaults = { up: 'KeyW', left: 'KeyA', down: 'KeyS', right: 'KeyD', noise: 'KeyQ', action: 'Space', whisper: 'ShiftLeft', pass: 'KeyE', dash: 'KeyC', ability: 'KeyF', emote: 'KeyT' }
type Bind = keyof typeof defaults
const preferredMotion = matchMedia('(prefers-reduced-motion: reduce)').matches
const preferences = { ...defaultsPreferences(), ...readPreferences() }
const replayHistory = new ReplayHistory(preferences.replay)
const replayPlayer = new ReplayPlayer()
let replayRound = 0
const held = new Set<string>()
let joystick = { x: 0, y: 0 }
let pointer: number | null = null
let touchCharge = false
let airlockTap = false
let touchNoise = false
let touchWhisper = false
let pending: Action | undefined
let nextAction = 1
let round: Round | null = null
let view: View | null = null
let options = { mode: 'classic' as Mode, collector: 1, drill: false, map: 'midnight_library', localAvatar: 0, duration: 'standard' as RoundDuration }
const emoteCycle: readonly EmoteKind[] = ['shh', 'panic', 'taunt', 'yay']
let emoteIndex = 0
let bots: PracticeBot[] = []
let wantsDrill = false
let trainingStep = 0
let trainingStart = { x: 0, y: 0 }
let sessionScore = 0
let lastFrame = performance.now()
let remainder = 0
let lastPaint = 0
let lastCastPaint = 0
let lastEvent = 0
let nextFootstep = 0
let nextAtmosphere = 0
let latestNotice: GameEvent | null = null
let rebind: Bind | null = null
let leaveConfirm = false
let inOnlineRound = false
let previousMicStage = mic.stage
let deviceRequest = 0
let knownDefaultInput = ''
let introArt = ''
const bearings = ['east', 'southeast', 'south', 'southwest', 'west', 'northwest', 'north', 'northeast']
const bearing = (x: number, y: number) => bearings[(Math.round(Math.atan2(y, x) / (Math.PI / 4)) + 8) % 8]

function text(element: HTMLElement, value: string) {
  if (element.textContent !== value) element.textContent = value
}

function attribute(element: HTMLElement, name: string, value: string) {
  if (element.getAttribute(name) !== value) element.setAttribute(name, value)
}

function portrait(id: string, role: View['own']['role'], palette: number, map = 'midnight_library', time = 1) {
  const canvas = byId<HTMLCanvasElement>(id)
  const ctx = canvas.getContext('2d')!
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  character(ctx, canvas.width / 2, canvas.height - 8, role, palette, 1.05, time, false, 0, role === 'collector' ? 1.32 : 1.44, map)
}

function updateCast(time = 1) {
  const map = wantsDrill ? 'midnight_library' : practiceMap.value
  const avatar = wantsDrill ? 0 : Number(practiceAvatar.value)
  text(byId('solo-avatar-job'), debtors[avatar].job)
  for (const card of byId('cast-gallery').children) attribute(card as HTMLElement, 'aria-pressed', String((card as HTMLElement).dataset.debtor === String(avatar)))
  for (const item of debtorCanvases) {
    const selected = item.index === avatar
    if (selected || time === 1) {
      const ctx = item.canvas.getContext('2d')!
      ctx.clearRect(0, 0, 90, 88)
      character(ctx, 45, 80, 'debtor', item.index, .9, time + item.index * .4, selected && !preferences.reduced, 0, 1.18)
    }
  }
  for (const item of collectorCanvases) {
    const active = item.mapId === map
    attribute(item.button, 'aria-pressed', String(active))
    if (active || time === 1) {
      const ctx = item.canvas.getContext('2d')!
      ctx.clearRect(0, 0, 90, 88)
      character(ctx, 45, 81, 'collector', 0, .9, time + collectorMapOrder.indexOf(item.mapId) * .5, active && !preferences.reduced, 0, 1.06, item.mapId)
    }
  }
  text(byId('collector-name'), collectors[map])
  portrait('debtor-card', 'debtor', avatar, map, time)
  portrait('collector-card', 'collector', 0, map, time)
}

function defaultsPreferences() {
  return { quality: 'medium' as Quality, reduced: preferredMotion, contrast: false, mute: false, replay: false, captions: true, largeRadar: false,
    volume: .55, musicVolume: .45, sfxVolume: .75, ambientVolume: .55, sensitivity: 1, keys: { ...defaults } }
}
function readPreferences() {
  const base = defaultsPreferences()
  try {
    const stored = JSON.parse(localStorage.getItem(settingsKey) ?? '{}')
    if (stored.quality === 'low' || stored.quality === 'medium' || stored.quality === 'high') base.quality = stored.quality
    else if (stored.low === true) base.quality = 'low'
    for (const key of ['reduced', 'contrast', 'mute', 'replay', 'captions', 'largeRadar'] as const) {
      if (typeof stored[key] === 'boolean') base[key] = stored[key]
    }
    for (const key of ['volume', 'musicVolume', 'sfxVolume', 'ambientVolume', 'sensitivity'] as const) {
      if (Number.isFinite(stored[key])) base[key] = key === 'sensitivity' ? clamp(stored[key], .5, 1.8) : clamp(stored[key], 0, 1)
    }
    const codes = Object.entries(defaults).map(([key, code]) => validBinding(stored.keys?.[key]) ? stored.keys[key] : code)
    if (new Set(codes).size === codes.length) (Object.keys(defaults) as Bind[]).forEach((key, i) => { base.keys[key] = codes[i] })
  } catch { /* Storage is optional. */ }
  return base
}
function validBinding(code: unknown): code is string {
  return typeof code === 'string' && /^(?:Key[A-Z]|Digit[0-9]|Space|ShiftLeft|ShiftRight)$/.test(code)
}
function savePreferences() {
  try { localStorage.setItem(settingsKey, JSON.stringify(preferences)) } catch { /* Storage is optional. */ }
  applyPreferences()
}
function applyPreferences() {
  world.quality = preferences.quality
  const quality = byId<HTMLSelectElement>('quality')
  quality.value = world.quality
  quality.onchange = () => { preferences.quality = quality.value as Quality; savePreferences() }
  world.reduced = preferences.reduced
  synth.mute = preferences.mute
  synth.volume = preferences.volume
  synth.musicVolume = preferences.musicVolume
  synth.sfxVolume = preferences.sfxVolume
  synth.ambientVolume = preferences.ambientVolume
  mic.sensitivity = preferences.sensitivity
  shell.classList.toggle('contrast', preferences.contrast)
  shell.classList.toggle('large-radar', preferences.largeRadar)
  shell.classList.toggle('reduce', preferences.reduced)
  const captureReplay = byId<HTMLInputElement>('capture-replay')
  captureReplay.checked = preferences.replay
  captureReplay.onchange = () => {
    preferences.replay = captureReplay.checked
    replayHistory.enable(preferences.replay)
    savePreferences()
    updateReplayControls()
  }
  const switches = { mute: 'mute', reduced: 'reduced', contrast: 'contrast', captions: 'captions', largeRadar: 'large-radar' } as const
  for (const [key, id] of Object.entries(switches) as [keyof typeof switches, string][]) {
    const element = byId<HTMLInputElement>(id)
    element.checked = preferences[key]
    element.onchange = () => { preferences[key] = element.checked; savePreferences() }
  }
  const sliders = [
    ['volume', 'volume'],
    ['musicVolume', 'volume-music'],
    ['sfxVolume', 'volume-sfx'],
    ['ambientVolume', 'volume-ambient'],
    ['sensitivity', 'sensitivity'],
  ] as const
  for (const [key, id] of sliders) {
    const element = byId<HTMLInputElement>(id)
    element.value = String(preferences[key])
    element.oninput = () => { preferences[key] = Number(element.value); savePreferences() }
  }
  renderBindings()
}
function keyLabel(code: string) { return code.replace(/^Key|^Digit/, '').replace(/^Shift(?:Left|Right)$/, 'SHIFT').toUpperCase() }
function renderBindings() {
  const mount = byId('bindings')
  mount.replaceChildren()
  for (const key of Object.keys(defaults) as Bind[]) {
    const label = document.createElement('span')
    label.append(key[0].toUpperCase() + key.slice(1))
    const button = document.createElement('button')
    button.textContent = rebind === key ? 'Press a key' : keyLabel(preferences.keys[key])
    button.setAttribute('aria-label', `Change ${key} key`)
    button.onclick = () => { rebind = key; renderBindings(); byId('bindings').querySelectorAll('button')[Object.keys(defaults).indexOf(key)].focus() }
    label.append(button)
    mount.append(label)
  }
  const keys = hud.querySelectorAll('.key-guide kbd, #pass kbd')
  const p = preferences.keys
  for (const [i, value] of [[p.up, p.left, p.down, p.right].map(keyLabel).join(' '), keyLabel(p.noise), keyLabel(p.action), keyLabel(p.whisper), keyLabel(p.pass)].entries()) {
    if (keys[i]) keys[i].textContent = value
  }
}

async function refreshMicrophones(checkDefault = false) {
  if (!navigator.mediaDevices?.enumerateDevices) return
  const request = ++deviceRequest
  try {
    const audio = (await navigator.mediaDevices.enumerateDevices()).filter(device => device.kind === 'audioinput')
    const devices = audio.filter(device => device.deviceId && device.deviceId !== 'default' && device.deviceId !== 'communications')
    if (request !== deviceRequest) return
    const select = byId<HTMLSelectElement>('mic-device')
    const chosen = select.value
    const defaultInput = audio.find(device => device.deviceId === 'default') ?? audio[0]
    const identity = defaultInput?.label ? `${defaultInput.label} ${defaultInput.groupId}` : ''
    if (checkDefault && !chosen && mic.captured && identity && knownDefaultInput && identity !== knownDefaultInput) mic.needNewDevice()
    knownDefaultInput = identity
    select.replaceChildren(new Option('System default', ''), ...devices.map((device, i) =>
      new Option(device.label || `Microphone ${i + 1}`, device.deviceId)))
    const preferred = chosen || mic.preferredDeviceId
    select.value = devices.some(device => device.deviceId === preferred) ? preferred : ''
    byId('mic-device-label').hidden = devices.length === 0
  } catch { /* The default capture action is still available. */ }
}

function updateMicrophone() {
  const previous = previousMicStage
  previousMicStage = mic.stage
  if (previous === 'live' && mic.stage !== 'live') {
    round?.clearInput('p0')
    online.release()
  }
  if (previous !== mic.stage && mic.stage === 'quiet') void refreshMicrophones()
  const choose = mic.stage === 'ready'
  const preview = choose || mic.stage === 'live'
  const micMode = mic.mode === 'microphone'
  const titleMicBtn = byId('title-microphone')
  titleMicBtn.classList.toggle('mic-ready', mic.stage === 'live' && mic.fresh)
  text(byId('title-mic-label'), mic.stage === 'live' && mic.fresh ? `Microphone live · ${mic.deviceLabel.slice(0, 22)}` :
    mic.stage === 'ready' ? 'Microphone calibrated · finish setup' : 'Set up microphone')
  text(byId('title-mic-hint'), mic.stage === 'live' && mic.fresh ? 'Ready · speak naturally in match' : 'Speak naturally · no push-to-talk')

  if (!preview || !settings.open) sonarPreview.reset()
  if (settings.open) {
    const status = micMode ? mic.problem || mic.message || 'Microphone Mode selected · calibrate to activate.' :
      'Button input · hold the noise key or tap Noise on touch.'
    text(byId('mic-status'), status)
    const steps = byId('mic-steps').querySelectorAll<HTMLElement>('li')
    const stageOrder: Record<typeof mic.stage, number> = { off: 0, error: 0, request: 1, quiet: 2, voice: 3, ready: 4, live: 5 }
    const rank = micMode ? stageOrder[mic.stage] : 0
    steps.forEach((step, idx) => {
      step.classList.toggle('done', rank > idx + 1 || (rank === 5 && idx === 3))
      step.classList.toggle('active', rank === idx + 1 || (rank === 4 && idx === 3))
    })
    byId('cal-fill').style.width = `${mic.meterLevel * 100}%`
    byId('cal-peak').style.left = `${mic.peakLevel * 100}%`
    byId('cal-peak').hidden = mic.peakLevel <= 0.02
    text(byId('cal-percent'), `${Math.round(mic.meterLevel * 100)}%`)
    text(byId('cal-dbfs'), mic.fresh ? mic.dbfsText : '-∞ dBFS')
    text(byId('cal-band'), mic.fresh ? mic.bandLabel : 'SILENT')
    attribute(byId('cal-fill').parentElement!, 'aria-valuenow', String(Math.round(mic.meterLevel * 255)))
    byId('mic-preview').hidden = !preview
    const now = performance.now()
    if (preview) text(byId('cal-range'), `Sonar preview · ${sonarPreview.update(now, mic.fresh ? mic.level / 255 : 0)}`)
    if (micLab.open && now - lastLabPaint >= 125) {
      lastLabPaint = now
      const state = view?.own
      const details = { ...mic.diagnostics,
        'Last transmitted intensity': online.lastLoudSent ?? '—',
        'Authoritative effective intensity': state ? state.loud.toFixed(3) : '—',
        'Gameplay noise': state?.loud ? state.whisper ? 'whispering' : 'active' : 'quiet',
        'Sonar cooldown': state?.role === 'collector' && view ? `${(Math.max(0, state.nextSonar - view.tick) / hz).toFixed(2)} s` : '—',
        'Last gameplay sonar': state?.nextSonar ? `tick ${state.nextSonar - b.radar.cooldownSec * hz}` : '—',
        'Last preview sonar (ms)': sonarPreview.lastActivation.toFixed(1),
        'Estimated radius': mic.level / 255 >= b.audio.activeThreshold ? `${(sonarRadius(mic.level / 255) * (view?.venue.exterior ? 0 : view?.venue.radarMultiplier ?? 1)).toFixed(2)} tiles` : '—',
      }
      text(byId('mic-details'), Object.entries(details).map(([name, value]) => `${name}  ${value}`).join('\n'))
    }
    byId('mic-use').hidden = !choose
    byId<HTMLButtonElement>('mic-use').disabled = !mic.fresh
    byId('mic-resume').hidden = !mic.problem || !mic.captured
    byId('mic-stop').hidden = mic.stage === 'off' || mic.stage === 'error'
    text(byId('mic-stop'), mic.stage === 'request' ? 'Cancel request' : 'Stop microphone')
  }
  byId('active-mic').hidden = !mic.captured || view?.own.role === 'ghost'
  updateInputHUD()
  synth.speakerSafe = Boolean(mic.captured)
}

function updateInputHUD() {
  if (!view || hud.hidden) return
  const micMode = mic.mode === 'microphone'
  const noise = view.own.role !== 'ghost'
  byId('noise').hidden = byId('desktop-noise').hidden = !noise || micMode
  byId('active-mic').hidden = !noise || !mic.captured
  hud.dataset.inputMode = mic.mode
  const micHud = byId('mic-hud')
  micHud.hidden = !noise
  if (!noise) return
  const active = micMode ? mic.inputLevel > 0 : view.own.loud > 0
  const level = micMode ? mic.meterLevel : view.own.loud
  const peak = micMode ? mic.peakLevel : view.own.loud
  const band = micMode ? (mic.problem ? 'ERROR' : mic.stage === 'live' ? mic.bandLabel : 'CALIBRATE') : (active ? 'BUTTON ACTIVE' : 'QUIET')
  const status = micMode ? (mic.problem ? 'MIC PAUSED' : mic.stage === 'live' ? 'MIC LIVE' : 'MIC SETUP') : 'BUTTON MODE'
  text(byId('input-status'), status)
  text(byId('input-reading'), `${Math.round(level * 100)}%`)
  text(byId('input-dbfs'), micMode ? (mic.fresh ? mic.dbfsText : '— dBFS') : (active ? 'KEY HELD' : 'STANDBY'))
  text(byId('mic-band'), band)
  byId('input-fill').style.width = `${level * 100}%`
  byId('input-peak').style.left = `${peak * 100}%`
  byId('input-peak').hidden = peak <= 0.02
  micHud.dataset.band = micMode ? mic.band : active ? 'medium' : 'silent'
  micHud.classList.toggle('mic-error', micMode && Boolean(mic.problem || mic.stage === 'error'))
  micHud.classList.toggle('mic-live', micMode && mic.stage === 'live' && mic.fresh)
  hud.classList.toggle('input-active', active)
  const sonarBar = byId('radar-sonar-bar')
  const showSonar = view.own.role === 'collector'
  sonarBar.hidden = !showSonar
  if (showSonar) {
    const cooldown = Math.max(0, view.own.nextSonar - view.tick) / hz
    const stateText = cooldown > 0 ? `COOLING ${cooldown.toFixed(1)}s` : view.own.sonarArmed ? 'READY' : 'QUIET TO REARM'
    text(byId('radar-sonar-state'), stateText)
    sonarBar.dataset.state = cooldown > 0 ? 'cooling' : view.own.sonarArmed ? 'ready' : 'rearm'
  }
}

function clearInput() {
  held.clear()
  joystick = { x: 0, y: 0 }
  pointer = null
  const knob = byId('joystick').firstElementChild as HTMLElement
  knob.style.transform = ''
  pending = undefined
  touchNoise = touchCharge = touchWhisper = airlockTap = false
  reflectTouch()
}
function reflectTouch() {
  byId('whisper').setAttribute('aria-pressed', String(touchWhisper))
  byId('noise').setAttribute('aria-pressed', String(touchNoise))
  byId('action').setAttribute('aria-pressed', String(touchCharge))
}
function openDialog(dialog: HTMLDialogElement) {
  synth.unlock()
  synth.play('click')
  clearInput()
  online.release()
  if (!dialog.open) dialog.showModal()
  if (dialog === settings) {
    updateReplayControls()
    updateMicrophone()
    void refreshMicrophones()
    void mic.checkPermission()
  }
}
function updateReplayControls() {
  byId('replay-import').hidden = !!view
  byId('replay-bookmark').hidden = !preferences.replay || view?.phase !== 'hunt'
}

byId('replay-bookmark').onclick = () => {
  if (view?.phase === 'hunt') replayHistory.mark(view.tick)
  settings.close()
}

function updateOnboarding() {
  byId('onboarding-strip').hidden = TutorialController.isFinished()
}

function populateBriefing(mapId: string, mode: Mode, role: View['own']['role']) {
  const map = getMap(mapId)
  const mission = getMission(mapId)
  text(byId('briefing-venue'), `${map.name.toUpperCase()} · ${mode === 'classic' ? 'CLASSIC ESCAPE' : 'PURE HIDE & SEEK'}`)
  text(byId('briefing-title'), mission.title)
  text(byId('briefing-story'), mission.story)
  text(byId('briefing-debtor-goal'), mode === 'classic' ? mission.debtorObjective : mission.debtorHideObjective)
  text(byId('briefing-collector-goal'), mission.collectorObjective)
  const debtorList = byId('briefing-debtor-steps')
  debtorList.replaceChildren(...(mode === 'classic' ? mission.debtorSteps : [
    'Use Hide Start to put walls and furniture between yourself and the Collector.',
    'Hold Shift (Whisper) if you make noise, or pass pending bills to teammates before they ping.',
    'Outlast the match clock—if at least one Debtor survives to 0:00, Debtors win.',
  ]).map(step => { const li = document.createElement('li'); li.textContent = step; return li }))
  const collectorList = byId('briefing-collector-steps')
  collectorList.replaceChildren(...mission.collectorSteps.map(step => { const li = document.createElement('li'); li.textContent = step; return li }))
  byId('briefing-debtor-card').classList.toggle('active-role', role !== 'collector')
  byId('briefing-collector-card').classList.toggle('active-role', role === 'collector')
  text(byId('briefing-mechanic-title'), `Venue Mechanic · ${mission.mechanicTitle}`)
  text(byId('briefing-mechanic-body'), mission.mechanicSummary)
  text(byId('briefing-tip'), `Tactical tip: ${mission.tacticalTip}`)
  text(byId('briefing-win-debtor'), mission.winDebtor)
  text(byId('briefing-win-collector'), mission.winCollector)
}

function startTutorialAct(act: TutorialAct) {
  const seed = crypto.getRandomValues(new Uint32Array(1))[0]
  options = {
    mode: act === 'collector' ? 'hide' : 'classic',
    collector: act === 'collector' ? 0 : 1,
    drill: true,
    map: 'midnight_library',
    localAvatar: Number(practiceAvatar.value) || 0,
    duration: 'standard',
  }
  clearInput()
  world.resetCamera()
  round = new Round(getMap('midnight_library'), { ...options, seed })
  if (act === 'ghost') round.forfeitDebtor('p0')
  bots = [1, 2].map(slot => new PracticeBot(round!.grid, slot, seed, true, round!.map))
  view = project(round, 'p0')
  tutorial.setActOrigin(view.own)
  lastEvent = 0
  latestNotice = null
  nextFootstep = 0
  nextAtmosphere = 0
  remainder = 0
  byId('pause').setAttribute('aria-label', 'Pause game')
  title.hidden = true
  hud.hidden = false
  shell.classList.remove('menu')
  byId('leave').hidden = false
  updateHUD(view)
}

function startTutorial() {
  synth.unlock()
  selection.close()
  helpDialog.close()
  settings.close()
  results.close()
  briefingDialog.close()
  tutorialDoneDialog.close()
  replayPlayer.dialog.close()
  replayHistory.clear()
  sessionScore = 0
  tutorial.start({ x: 0, y: 0 })
  startTutorialAct('debtor')
}

function finishTutorial() {
  tutorial.stop()
  TutorialController.markFinished()
  updateOnboarding()
  currentWaypoint = null
  byId('tutorial-card').hidden = true
  clearInput()
  synth.play('win')
  if (!tutorialDoneDialog.open) tutorialDoneDialog.showModal()
}

function setSelection(drill: boolean) {
  wantsDrill = drill
  byId('solo-venue').hidden = drill
  byId('start').textContent = drill || practiceMap.value === 'midnight_library' ? 'ENTER LIBRARY' : 'START ROUND'
  if (!drill) displayPracticeMap()
  updateCast()
  byId('selection-title').textContent = drill ? 'Learn the night shift.' : 'Work the night shift.'
  byId('selection-copy').textContent = drill ? 'A short drill with live prompts and marked bots. Try both roles.' :
    'One Collector. Two Debtors. Play offline with marked bots.'
  openDialog(selection)
}
function enter(rematch = false) {
  synth.unlock()
  tutorial.stop()
  currentWaypoint = null
  byId('tutorial-card').hidden = true
  if (!rematch) {
    const durationEl = document.getElementById('solo-duration') as HTMLSelectElement | null
    options = {
      mode: selection.querySelector<HTMLInputElement>('input[name=mode]:checked')?.value === 'hide' ? 'hide' : 'classic',
      collector: selection.querySelector<HTMLInputElement>('input[name=role]:checked')?.value === 'collector' ? 0 : 1,
      drill: wantsDrill,
      map: wantsDrill ? 'midnight_library' : practiceMap.value,
      localAvatar: wantsDrill ? 0 : Number(practiceAvatar.value),
      duration: (durationEl?.value as RoundDuration) || 'standard',
    }
    sessionScore = 0
  } else if (!options.drill) {
    options = { ...options, collector: [1, 0, 2][([1, 0, 2].indexOf(options.collector) + 1) % 3] }
  }
  selection.close()
  briefingDialog.close()
  tutorialDoneDialog.close()
  replayPlayer.dialog.close()
  replayHistory.clear()
  results.close()
  byId('show-replay').onclick = null
  byId<HTMLButtonElement>('rematch').disabled = false
  byId('rematch').textContent = 'PLAY AGAIN ↗'
  byId('pause').setAttribute('aria-label', 'Pause game')
  clearInput()
  world.resetCamera()
  const seed = crypto.getRandomValues(new Uint32Array(1))[0]
  round = new Round(getMap(options.map), { ...options, seed })
  bots = [1, 2].map(slot => new PracticeBot(round!.grid, slot, seed, options.drill, round!.map))
  view = project(round, 'p0')
  trainingStart = { x: view.own.x, y: view.own.y }
  trainingStep = 0
  lastEvent = 0
  latestNotice = null
  nextFootstep = 0
  nextAtmosphere = 0
  remainder = 0
  title.hidden = true
  hud.hidden = false
  shell.classList.remove('menu')
  byId('leave').hidden = false
  updateHUD(view)
}
function leave() {
  if (online.status !== 'idle') { exitRoom(); return }
  showTitle()
}
function showTitle(retainMicrophone = false) {
  tutorial.stop()
  currentWaypoint = null
  byId('tutorial-card').hidden = true
  briefingDialog.close()
  tutorialDoneDialog.close()
  replayPlayer.dialog.close()
  replayHistory.clear()
  replayRound = 0
  byId('show-replay').onclick = null
  round = view = null
  inOnlineRound = false
  clearInput()
  if (!retainMicrophone) mic.stop()
  settings.close()
  targetDialog.close()
  results.close()
  hud.hidden = true
  title.hidden = false
  shell.classList.add('menu')
  byId('leave').hidden = true
  byId('room-connection').hidden = true
  byId('net-badge').hidden = true
  updateOnboarding()
}
function exitRoom() {
  online.leave()
  roomUI.close()
  showTitle()
  const url = new URL(location.href)
  if (url.searchParams.has('room')) {
    url.searchParams.delete('room')
    history.replaceState(null, '', url)
  }
}
function updateRoom(packet?: ServerPacket) {
  if (packet?.type !== 'snapshot') roomUI.update(packet)
  if (online.status === 'idle') {
    if (inOnlineRound) showTitle()
    if (packet?.type === 'error') roomUI.open()
    return
  }
  if (online.status === 'reconnecting') {
    clearInput()
    if (inOnlineRound) {
      show(byId('room-connection'), 'Connection lost. Recovering your seat…')
      show(byId('net-badge'), 'RECONNECTING…')
      if (view) view = { ...view, actors: [], contacts: [], legalTargets: [], npc: null, sweep: null }
      byId('pass').hidden = true
    }
    else roomUI.open()
    return
  }
  if (packet?.type === 'snapshot' && online.view) {
    if (packet.full) {
      if (replayRound !== packet.round) {
        replayPlayer.dialog.close()
        replayHistory.clear()
        replayRound = packet.round
        byId('show-replay').onclick = null
      }
      tutorial.stop()
      currentWaypoint = null
      byId('tutorial-card').hidden = true
      inOnlineRound = true
      world.resetCamera()
      clearInput()
      lastEvent = nextFootstep = nextAtmosphere = 0
      latestNotice = null
      results.close()
      briefingDialog.close()
      targetDialog.close()
      settings.close()
      roomUI.close()
      title.hidden = true
      hud.hidden = false
      shell.classList.remove('menu')
      byId('leave').hidden = false
      byId('leave').textContent = 'Leave private room'
      byId('pause').setAttribute('aria-label', 'Game settings')
      show(byId('room-connection'), null)
    }
    view = online.view
    updateHUD(view)
  } else if (packet?.type === 'lobby') {
    if (online.lobby?.phase === 'lobby') { if (inOnlineRound) showTitle(true); roomUI.open() }
    updateReceiptControl()
  } else if (packet?.type === 'result') {
    summary(packet.record, packet.score, packet.wins)
    updateReceiptControl()
  }
}
function updateReceiptControl() {
  const lobby = online.lobby
  if (!lobby) {
    byId('receipt-standings').hidden = true
    return
  }
  const next = byId<HTMLButtonElement>('rematch')
  const done = lobby.phase === 'finished'
  const continued = lobby.players.find(player => player.id === online.id)?.continued
  next.disabled = done ? lobby.host !== online.id : !!continued
  next.textContent = done ? lobby.host === online.id ? 'OPEN REMATCH LOBBY' : 'WAITING FOR HOST' :
    continued ? 'READY FOR NEXT ROUND' : 'READY FOR NEXT ROUND ↗'

  // Update multiplayer match standings table inside receipt dialog
  const standings = byId('receipt-standings')
  standings.hidden = !inOnlineRound
  if (inOnlineRound) {
    const list = byId('receipt-standings-list')
    const sorted = [...lobby.players].sort((a, d) => d.score - a.score || d.wins - a.wins)
    list.replaceChildren(...sorted.map((player, idx) => {
      const li = document.createElement('li')
      const alias = roomUI.streamer ? `Player ${idx + 1}` : player.name
      const tags = `${player.id === online.id ? ' (you)' : ''}${player.id === lobby.host ? ' · Host' : ''}`
      const readyTag = done ? '' : !player.connected ? ' · Away' : player.continued ? ' · Ready ✓' : ' · Viewing'
      const left = document.createElement('span')
      left.textContent = `${idx + 1}. ${alias}${tags}`
      const right = document.createElement('strong')
      right.textContent = `${player.score} pts · ${player.wins}W${readyTag}`
      li.append(left, right)
      return li
    }))
    const connected = lobby.players.filter(p => p.connected)
    const readyForNext = connected.filter(p => p.continued).length
    const leftSec = lobby.receiptUntil ? Math.max(0, Math.ceil((lobby.receiptUntil - online.serverTime) / 1000)) : 0
    text(byId('receipt-next-note'), done
      ? (lobby.host === online.id ? 'Match complete! Open the rematch lobby when ready.' : 'Match complete! Waiting for host to open a rematch lobby.')
      : `Round ${lobby.number} of ${lobby.total} complete · Next round in ${leftSec}s (${readyForNext}/${connected.length} ready)`)
  }
}
function phaseName(v: View) {
  return v.phase === 'receipt' ? 'ROUND OVER' : v.phase === 'reveal' ? 'GET READY' : v.phase === 'hide' ? 'HIDE START' :
    v.endsAt - v.tick <= 15 * hz ? 'LAST CALL' : 'HUNT IN PROGRESS'
}
const timeText = (amount: number) => {
  const seconds = Math.ceil(Math.max(0, amount) / hz)
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}
const show = (element: HTMLElement, content: string | null) => {
  element.hidden = !content
  if (content && element.textContent !== content) element.textContent = content
}
function training(v: View): [string, string] {
  if (v.own.role === 'collector') {
    if (v.sweep || v.contacts.some(c => c.kind === 'echo')) trainingStep = Math.max(1, trainingStep)
    if (v.events.some(e => e.kind === 'tag')) trainingStep = 2
    if (!trainingStep) return ['Send your first sweep.', 'Make a gentle sound or use the noise button.']
    if (trainingStep === 1) return ['Follow the echo. Tag close.', 'Your scan marks a position. Find the moving bot yourself.']
    return ['Track the last Debtor.', 'A sweep shows the reachable floor and a frozen echo.']
  }
  if (v.own.role === 'ghost') return ['Plant a decoy.', 'Move behind cover and use the primary action.']
  if (distance(v.own, trainingStart) > .35 || v.own.loud > .2) trainingStep = Math.max(trainingStep, 1)
  if (v.own.debt > 0) trainingStep = Math.max(trainingStep, 2)
  if (v.events.some(e => e.kind === 'pass' && e.to)) trainingStep = 3
  if (!trainingStep) return ['Take a few steps.', 'Use the movement keys or the left stick.']
  if (trainingStep === 1) return ['Make controlled noise.', v.mode === 'classic' ? 'Hold Charge near the scanner while making noise.' : 'Use the noise button or a comfortable sound.']
  if (trainingStep === 2) {
    const nearby = v.legalTargets[0]
    if (v.mode === 'classic' && (v.exit?.available || (!nearby && v.goals.some(goal => goal.progress >= 1)))) return objectiveCopy(v)
    return [nearby ? `Pass a real bill to ${nearby.name}.` : 'Get within reach to pass a bill.',
      nearby ? 'Open Pass and select the marked bot.' : 'Approach a marked Debtor bot.']
  }
  if (v.mode === 'hide') return ['Stay out of sight.', 'Whisper reduces the reach of your noise. Survive the clock.']
  return v.exit?.available ? ['Charge the service exit.', 'Hold Charge with noise, then step into the open door.'] : ['Charge both machines.', 'The photocopier is west of the atrium.']
}

function relevantGoal(v: View) {
  const grid = round?.grid ?? (inOnlineRound ? online.grid : null)
  if (!grid || v.own.role !== 'debtor' || v.phase !== 'hunt') return null
  const station = v.goals.find(goal => goal.progress < 1 && distance(v.own, goal) <= b.objectives.interactionRadiusTiles && lineOfSight(grid, v.own, goal))
  if (station) return station.name
  if (v.exit?.available && distance(v.own, v.exit.point) <= b.objectives.interactionRadiusTiles && lineOfSight(grid, v.own, v.exit.point)) return getMap(v.mapId).exitName ?? 'Service exit'
  return null
}
function objectiveCopy(v: View): [string, string] {
  if (v.own.role !== 'debtor') return roleCopy[v.own.role]
  if (v.mode === 'hide') return ['Stay out of sight.', 'Survive until closing.']
  if (v.phase === 'reveal') return roleCopy.debtor
  const heading = (point: { x: number; y: number }) => {
    const dx = point.x - v.own.x, dy = point.y - v.own.y
    if (Math.hypot(dx, dy) < b.objectives.interactionRadiusTiles) return 'Within reach'
    return `Head ${bearing(dx, dy)}`
  }
  const exitName = getMap(v.mapId).exitName ?? 'service exit'
  if (v.exit?.available) return [v.exit.progress === 1 ? `Get through the ${exitName}.` : `Power the ${exitName}.`, heading(v.exit.point)]
  const station = v.goals.filter(goal => goal.progress < 1).sort((a, d) => distance(v.own, a) - distance(v.own, d))[0]
  return station ? [`Charge the ${station.name.toLowerCase()}.`, `${heading(station)} · ${Math.floor(station.progress * 100)}% charged`] : roleCopy.debtor
}

let lastChecklistKey = ''

function updateHUD(v: View) {
  replayHistory.sample(v)
  if (v.phase !== 'receipt' && !document.hidden && v.tick >= nextAtmosphere) {
    synth.atmosphere(v.mapId)
    nextAtmosphere = v.tick + hz * 13
  }
  const { own, tick } = v
  const map = getMap(v.mapId)
  const mission = getMission(v.mapId)
  if (touchCharge && v.venue.lockUntil > tick) { touchCharge = false; reflectTouch() }
  if (hud.dataset.role !== own.role) hud.dataset.role = own.role
  text(byId('role'), own.role.toUpperCase())
  text(byId('mode'), `${inOnlineRound ? 'ROOM' : tutorial.active ? 'TUTORIAL' : options.drill ? 'TRAINING' : 'SOLO'} · ${v.mode === 'classic' ? 'CLASSIC ESCAPE' : 'PURE HIDE & SEEK'}`)
  if (inOnlineRound && online.lobby) {
    const onlinePlayers = online.lobby.players.filter(p => p.connected).length
    const pingPart = online.rtt > 0 ? ` · ${Math.round(online.rtt)} ms` : ''
    show(byId('net-badge'), `ONLINE · ${onlinePlayers}P${pingPart}`)
  } else {
    show(byId('net-badge'), null)
  }
  text(byId('phase'), phaseName(v))
  const clockTick = tick + (inOnlineRound && v.phase !== 'receipt' ? online.elapsedSnapshotTicks : 0)
  text(byId('time'), timeText((v.phase === 'hunt' ? v.endsAt : v.huntAt) - clockTick))
  const objectiveMount = byId('objectives')
  if (own.role === 'ghost') {
    text(objectiveMount, 'DECOY SUPPORT')
    attribute(objectiveMount, 'aria-label', 'Decoy support')
  } else if (own.role === 'collector') {
    text(objectiveMount, `${v.remaining} DEBTOR${v.remaining === 1 ? '' : 'S'} LEFT`)
    attribute(objectiveMount, 'aria-label', objectiveMount.textContent)
  } else if (v.mode === 'classic') {
    const ready = v.goals.filter(goal => goal.progress >= 1).length
    const label = v.exit?.progress === 1 ? 'Exit open' : v.exit?.available ? 'Power the exit' : `${ready} of ${v.goals.length} machines charged`
    if (objectiveMount.getAttribute('aria-label') !== label) {
      objectiveMount.setAttribute('aria-label', label)
      objectiveMount.innerHTML = v.exit?.available ? label : v.goals.map(goal => `<i class="${goal.progress >= 1 ? 'done' : ''}" aria-hidden="true"></i>`).join('')
    }
  } else {
    text(objectiveMount, 'SURVIVE UNTIL CLOSING')
    attribute(objectiveMount, 'aria-label', 'Survive until closing')
  }

  const interaction = venueInteraction(v)
  const micMode = mic.mode === 'microphone'
  const chargeInput = micMode ? 'speak to charge' : 'Charge + noise'
  const action = interaction === 'airlock' ? 'Cycle' : own.role === 'collector' ? 'Tag' : own.role === 'ghost' ? 'Decoy' : 'Charge'
  text(byId('action'), action)
  text(byId('action-key'), action)
  const hiddenAction = (own.role === 'debtor' && v.mode === 'hide' && !interaction) ||
    (micMode && own.role === 'debtor' && interaction !== 'airlock')
  byId('action').hidden = hiddenAction
  byId('desktop-action').hidden = hiddenAction
  byId('whisper').hidden = own.role !== 'debtor'
  byId('desktop-whisper').hidden = own.role !== 'debtor'
  byId('pass').hidden = !v.legalTargets.length
  const goal = relevantGoal(v)
  const tagTarget = own.role === 'collector' && v.phase === 'hunt'
    ? v.actors.find(a => a.role === 'debtor' && distance(own, a) <= b.movement.tagRadiusTiles)
    : null
  byId<HTMLButtonElement>('action').disabled = v.phase !== 'hunt' || v.venue.lockUntil > tick || (!interaction &&
    (own.role === 'ghost' ? own.decoys === 0 || tick < own.nextDecoy : own.role === 'collector' ? tick < own.nextTag : !goal))
  if (touchCharge && !goal && !interaction) { touchCharge = false; reflectTouch() }
  const zone = own.quiet && own.role === 'debtor'
  const hideHint = v.phase === 'hide'
    ? (own.role === 'collector'
      ? 'Hide Start · Debtors are spreading out. Prepare sonar!'
      : 'Hide Start · Move into position. Collector unlocks when timer hits 0.')
    : null
  show(byId('interaction'), v.venue.lockUntil > tick ? `Airlock cycling · ${Math.ceil((v.venue.lockUntil - tick) / hz)}s` :
    interaction === 'airlock' ? `Airlock · press ${keyLabel(preferences.keys.action)} to cycle (12s silent catwalk)` : interaction === 'console' ?
      (own.debt > (b.debt.capND - 15) * ND ? 'DJ console · need 15 ND debt headroom' : `DJ console · ${chargeInput} · ${(v.venue.consoleHold / hz).toFixed(1)} / 3s`) :
      goal ? `${goal} · ${v.exit?.available && v.exit.progress >= 1 && goal === (map.exitName ?? 'Service exit') ? 'Open · step inside to escape!' : own.charging && own.loud ? 'Charging' : micMode ? 'Speak to charge' : 'Charge + noise'}` :
      tagTarget ? `${tagTarget.name} in tag range · Press ${keyLabel(preferences.keys.action)} to Tag!` :
      own.slowed ? v.mapId === 'midnight_library' ? 'Librarian shush · briefly slowed' : 'Procession · briefly slowed' :
        zone ? 'QUIET ZONE · DOUBLE DEBT & 2× CHARGE' : hideHint)
  if (own.charging && own.loud > 0 && own.role === 'debtor') {
    const activeGoal = v.goals.find(g => g.active)
    synth.chargeHum(activeGoal ? activeGoal.progress : (v.exit?.progress ?? 0), performance.now())
  }
  const environment = v.venue.scheduled
  show(byId('venue-status'), v.venue.exterior ? `OXYGEN · ${Math.max(0, Math.ceil((v.venue.outsideUntil - tick) / hz))}s` :
    environment ? `${environment.title} ${environment.warning ? 'in ' : '· '}${Math.ceil(environment.remaining / hz)}s` :
      v.venue.djUntil > tick ? `RADAR DAMPENED · ${Math.ceil((v.venue.djUntil - tick) / hz)}s` : null)

  const instrument = byId('instrument')
  if (instrument.dataset.role !== own.role) instrument.dataset.role = own.role
  instrument.classList.toggle('warn', own.warned)
  const due = (Math.max(0, own.due - clockTick) / hz).toFixed(1)
  const cooldown = Math.max(0, own.nextSonar - tick) / hz
  const ghostCooldown = Math.max(0, own.nextDecoy - tick) / hz
  const signals = v.contacts
  const signal = signals.findLast(contact => contact.kind === 'bill') ?? signals.at(-1)
  const signalDirection = signal ? (distance(own, signal.point) < .5 ? 'nearby' :
    bearing(signal.point.x - own.x, signal.point.y - own.y)) : ''
  const signalHint = signal ? `${signalStyle[signal.kind].label} · ${signalDirection}` : ''
  attribute(byId('radar-mount'), 'aria-label', signalHint ? `Acoustic radar, ${signalHint}` : 'Acoustic radar')
  text(byId('instrument-label'), own.role === 'collector' ? 'SONAR' : own.role === 'ghost' ? 'DECOY KIT' : 'PENDING NOISE DEBT')
  text(byId('instrument-value'), own.role === 'collector' ? (cooldown > 0 ? `${cooldown.toFixed(1)}s` : own.sonarArmed ? 'READY' : 'RESET') :
    own.role === 'ghost' ? `${own.decoys} / ${b.ghost.decoyCharges}` : `${(own.debt / ND).toFixed(1)} ND`)
  text(byId('instrument-caption'), own.role === 'collector' ? cooldown > 0 ? 'Sonar recharging' : !own.sonarArmed ? 'Waiting for silence' : signalHint || (micMode ? 'Speak to scan' : 'Use Noise to scan') :
    own.role === 'ghost' ? ghostCooldown > 0 ? `Cooldown ${ghostCooldown.toFixed(1)}s` : 'False acoustic contact' :
    own.debt ? `${own.warned ? 'BILL DUE' : 'Bills in'} ${due}s` : own.whisper ? 'WHISPER ON' : 'No bill pending')
  text(byId('tokens'), own.role === 'collector' && v.sweep ? `${v.sweep.radius.toFixed(1)} tiles` :
    own.role === 'debtor' && v.transferEnabled ? `${own.tokens} PASS${own.tokens === 1 ? '' : 'ES'}` : '')
  const fill = own.role === 'collector' ? 1 - cooldown / b.radar.cooldownSec : own.role === 'ghost' ? own.decoys / b.ghost.decoyCharges :
    own.debt / (b.debt.capND * ND)
  byId('debt-fill').style.width = `${fill * 100}%`

  // Update party ability pills (Dash, Role Ability, Emote)
  const dashBtn = byId<HTMLButtonElement>('dash-btn')
  const abilityBtn = byId<HTMLButtonElement>('ability-btn')
  const emoteBtn = byId<HTMLButtonElement>('emote-btn')
  const dashCd = Math.max(0, own.nextDash - tick) / hz
  const abilityCd = Math.max(0, own.nextAbility - tick) / hz
  const dashName = own.role === 'collector' ? 'Lunge' : own.role === 'ghost' ? 'Zip' : 'Dash'
  dashBtn.disabled = v.phase === 'reveal' || v.phase === 'receipt' || dashCd > 0 || (v.phase === 'hide' && own.role === 'collector')
  text(dashBtn, dashCd > 0 ? `${dashName} ${dashCd.toFixed(1)}s` : `${dashName} [${keyLabel(preferences.keys.dash)}]`)
  abilityBtn.hidden = own.role === 'ghost'
  if (own.role === 'collector') {
    const activeSense = own.senseUntil > tick ? (own.senseUntil - tick) / hz : 0
    abilityBtn.disabled = v.phase !== 'hunt' || abilityCd > 0
    text(abilityBtn, activeSense > 0 ? `Sense ${activeSense.toFixed(1)}s` : abilityCd > 0 ? `Sense ${abilityCd.toFixed(1)}s` : `Sense [${keyLabel(preferences.keys.ability)}]`)
  } else if (own.role === 'debtor') {
    abilityBtn.disabled = v.phase !== 'hunt' || abilityCd > 0 || own.abilityCharges <= 0
    text(abilityBtn, abilityCd > 0 ? `Distract ${abilityCd.toFixed(1)}s` : `Distract (${own.abilityCharges}) [${keyLabel(preferences.keys.ability)}]`)
  }
  emoteBtn.disabled = v.phase === 'reveal' || v.phase === 'receipt'
  updateInputHUD()

  // Live Interactive Tutorial card vs Live Mission Objective Tracker
  const task = byId('role-task')
  const tutorialCard = byId('tutorial-card')
  if (tutorial.active) {
    task.hidden = true
    tutorialCard.hidden = false
    const p = preferences.keys
    const step = tutorial.describe(v, micMode, {
      move: [p.up, p.left, p.down, p.right].map(keyLabel).join('/'),
      noise: keyLabel(p.noise),
      action: keyLabel(p.action),
      whisper: keyLabel(p.whisper),
      pass: keyLabel(p.pass),
    }, performance.now())
    if (step) {
      currentWaypoint = step.target
      text(byId('tutorial-act'), step.actLabel)
      text(byId('tutorial-progress'), `STEP ${step.index + 1} OF ${step.total}`)
      byId('tutorial-fill').style.width = `${((step.index + 1) / step.total) * 100}%`
      text(byId('tutorial-title'), step.title)
      text(byId('tutorial-instruction'), step.instruction)
      text(byId('tutorial-why'), step.why)
      show(byId('tutorial-toast'), step.celebration)
      text(byId('tutorial-next'), step.canAdvanceAct ? 'Skip step ›' : 'Finish tutorial ›')
    }
  } else {
    tutorialCard.hidden = true
    task.hidden = false
    currentWaypoint = null
    text(byId('mission-name'), `${mission.title.toUpperCase()}`)
    const [taskHead, taskBody] = !inOnlineRound && options.drill ? training(v) : objectiveCopy(v)
    text(task.querySelector('strong')!, taskHead)
    text(task.querySelector<HTMLElement>(':scope > span')!, taskBody)

    // Build live auto-updating mission checklist
    const checklist = byId('mission-checklist')
    const items: { done: boolean; active: boolean; text: string }[] = []
    if (own.role === 'debtor' && v.mode === 'classic') {
      for (const g of v.goals) {
        const pct = Math.min(100, Math.floor(g.progress * 100))
        items.push({ done: g.progress >= 1, active: g.active, text: `${g.name} · ${g.progress >= 1 ? 'Ready ✓' : `${pct}%`}` })
      }
      const exitLabel = map.exitName ?? 'Service Exit'
      items.push({
        done: Boolean(v.exit?.progress === 1),
        active: Boolean(v.exit?.available && v.exit.progress < 1),
        text: v.exit?.progress === 1
          ? `${exitLabel} · OPEN — Step inside!`
          : v.exit?.available
            ? `Power ${exitLabel} · ${Math.floor(v.exit.progress * 100)}%`
            : `Unlock ${exitLabel} (charge all machines)`,
      })
    } else if (own.role === 'debtor' && v.mode === 'hide') {
      items.push({ done: false, active: true, text: 'Stay out of Collector sight until 0:00' })
    } else if (own.role === 'collector') {
      items.push({ done: v.remaining === 0, active: v.remaining > 0, text: `Tag all Debtors (${v.remaining} remaining)` })
      items.push({ done: false, active: Boolean(signal), text: signalHint ? `Latest signal: ${signalHint}` : (micMode ? 'Speak to fire Sonar sweep' : `Press ${keyLabel(preferences.keys.noise)} to sweep Sonar`) })
    } else {
      items.push({ done: own.decoys === 0, active: own.decoys > 0, text: `Plant Ghost Decoys (${own.decoys}/${b.ghost.decoyCharges} left)` })
    }
    const checklistKey = JSON.stringify(items)
    if (checklistKey !== lastChecklistKey) {
      lastChecklistKey = checklistKey
      checklist.replaceChildren(...items.map(item => {
        const li = document.createElement('li')
        li.className = item.done ? 'done' : item.active ? 'active' : ''
        li.textContent = item.text
        return li
      }))
    }
    show(byId('mission-mechanic'), `${mission.mechanicTitle}`)
  }

  const intro = byId('intro')
  intro.hidden = v.phase !== 'reveal'
  if (!intro.hidden) {
    text(byId('intro-eyebrow'), `${map.name.toUpperCase()} · ${v.mode === 'classic' ? 'CLASSIC ESCAPE' : 'PURE HIDE & SEEK'}`)
    text(byId('intro-role'), own.role.toUpperCase())
    text(byId('intro-mission'), `MISSION: ${mission.title}`)
    const goalLine = own.role === 'collector'
      ? mission.collectorObjective
      : v.mode === 'classic' ? mission.debtorObjective : mission.debtorHideObjective
    text(byId('intro-goal'), goalLine)
    text(byId('intro-mechanic'), own.role === 'collector'
      ? `${mission.mechanicTitle}: ${mission.collectorSteps[0]}`
      : `${mission.mechanicTitle}: ${mission.tacticalTip}`)
    const art = `${v.mapId}-${own.role}-${own.palette}`
    if (introArt !== art) { introArt = art; portrait('intro-art', own.role, own.palette, v.mapId) }
  }
  for (const event of v.events) {
    if (event.id <= lastEvent) continue
    lastEvent = event.id
    if (tick - event.tick > (inOnlineRound ? 8 : 4)) continue
    if (event.kind !== 'reject' && event.kind !== 'zone') synth.play(event.kind)
    latestNotice = event
  }
  if (own.moving && tick >= nextFootstep) {
    synth.play('step')
    nextFootstep = tick + (own.whisper ? 11 : 7)
  }
  const shortNotice = latestNotice && ['scan', 'ambient', 'bill', 'decoy'].includes(latestNotice.kind)
  const signalDuration = latestNotice?.kind === 'bill' ? b.debt.billContactSec :
    latestNotice?.kind === 'scan' ? b.radar.revealSec : b.radar.ambientContactSec
  const visible = latestNotice && tick - latestNotice.tick < hz * (shortNotice ? signalDuration : 3) && preferences.captions
  const notice = byId('game-notice')
  if (visible && latestNotice) notice.dataset.kind = latestNotice.kind
  show(notice, visible && latestNotice ? latestNotice.message : null)
}

function openPass() {
  if (!view?.legalTargets.length || view.phase !== 'hunt' || targetDialog.open) return
  const targets = byId('pass-targets')
  targets.replaceChildren()
  for (const target of view.legalTargets) {
    const button = document.createElement('button')
    button.className = 'primary'
    button.textContent = (roomUI.streamer && inOnlineRound ? `Debtor ${targets.children.length + 1}` : target.name) + (target.bot ? ' · BOT' : '')
    button.onclick = () => {
      targetDialog.close()
      pending = { kind: 'pass', id: nextAction++, target: target.id }
    }
    targets.append(button)
  }
  openDialog(targetDialog)
}
function venueInteraction(v: View) {
  if (v.own.role === 'ghost' || v.phase !== 'hunt') return null
  const rule = getMap(v.mapId).rule
  const grid = round?.grid ?? online.grid
  const near = (point: { x: number; y: number }, radius: number) =>
    distance(point, v.own) <= radius && lineOfSight(grid, v.own, point)
  if (rule?.kind === 'orbital' && rule.airlocks.some(lock => near(v.venue.exterior ? lock.outside : lock.inside, 1.2))) return 'airlock'
  if (rule?.kind === 'wedding' && !v.venue.djUntil && v.own.role === 'debtor' && near(rule.console, 1.5)) return 'console'
  return null
}

function primaryAction(touch = false) {
  if (view?.phase !== 'hunt') return
  const { own } = view
  const interaction = venueInteraction(view)
  if (interaction === 'airlock') {
    if (touch) { touchCharge = !touchCharge; reflectTouch() }
    else airlockTap = true
    return
  }
  if (own.role === 'collector') pending = { kind: 'tag', id: nextAction++ }
  else if (own.role === 'ghost') {
    const grid = round?.grid ?? online.grid
    const aim = { x: own.x + Math.cos(own.angle) * 2, y: own.y + Math.sin(own.angle) * 2 }
    const point = lineOfSight(grid, own, aim) ? aim : own
    pending = { kind: 'decoy', id: nextAction++, x: point.x, y: point.y }
  } else if (touch && (relevantGoal(view) || interaction)) {
    touchCharge = !touchCharge
    reflectTouch()
  }
}
function readIntent(): Intent {
  const p = preferences.keys
  const pDown = (key: Bind, fallback = '') => held.has(p[key]) || held.has(fallback)
  const available = !targetDialog.open && !settings.open && !results.open && !briefingDialog.open && !helpDialog.open && !tutorialDoneDialog.open && !document.hidden
  const micMode = mic.mode === 'microphone'
  const loud = !available || view?.own.role === 'ghost' ? 0 : micMode ? mic.inputLevel :
    (touchNoise || pDown('noise')) ? Math.round(b.audio.buttonLevel * 255) : 0
  const interaction = view ? venueInteraction(view) : null
  const autoCharge = micMode && view?.own.role === 'debtor' && view.phase === 'hunt' && loud > 0 &&
    (Boolean(relevantGoal(view)) || interaction === 'console')
  const manualCharge = !micMode ? (pDown('action') || touchCharge || airlockTap) : (interaction === 'airlock' && (pDown('action') || touchCharge || airlockTap))
  return {
    x: available ? clamp(joystick.x + +pDown('right', 'ArrowRight') - +pDown('left', 'ArrowLeft'), -1, 1) : 0,
    y: available ? clamp(joystick.y + +pDown('down', 'ArrowDown') - +pDown('up', 'ArrowUp'), -1, 1) : 0,
    loud,
    charge: available && (autoCharge || manualCharge),
    whisper: available && (pDown('whisper', p.whisper === 'ShiftLeft' ? 'ShiftRight' : '') || touchWhisper),
  }
}

function summary(record: Receipt | null = round ? receipt(round, 'p0') : null, matchScore?: number, wins?: number) {
  if (!record) return
  targetDialog.close()
  briefingDialog.close()
  clearInput()
  sessionScore = matchScore ?? sessionScore + record.score
  world.roundPose = record.individual === 'Escaped' ? 'escape' : ['Collection complete', 'Survived'].includes(record.individual) ? 'win' : 'lose'
  synth.play(world.roundPose === 'lose' ? 'lose' : 'win')
  const badge = byId('result-badge')
  const won = world.roundPose !== 'lose'
  badge.hidden = false
  badge.dataset.outcome = won ? 'win' : 'lose'
  badge.textContent = `${won ? 'VICTORY' : 'DEFEAT'} · ${record.individual.toUpperCase()}`
  byId('receipt-standings').hidden = !inOnlineRound
  const headline = record.winner === 'collector' ? 'Collector wins.' : 'Debtors win.'
  byId('result-title').textContent = headline
  byId('result-copy').textContent = `${record.outcome}. Your outcome · ${record.individual}.`
  const values: [string, string][] = [
    ['Noise generated', nd(record.generated)], ['Received', nd(record.received)], ['Passed', nd(record.sent)],
    ['Billed', nd(record.billed)], ['Settled at tag or end', nd(record.settled)], ['Outstanding', nd(record.outstanding)],
    ['Cap-rejected noise', nd(record.rejected)], ['Biggest bill', nd(record.biggest)], ['Machine charge', (record.charge / ND).toFixed(2)],
    ['Passes / tags / decoys', `${record.passes} / ${record.tags} / ${record.decoys}`],
    ['Round score', String(record.score)], [inOnlineRound ? 'Match score' : 'Session score', String(sessionScore)],
  ]
  if (record.award) values.push(['Award', record.award])
  if (wins !== undefined) values.push(['Round wins', String(wins)])
  const dl = byId('ledger')
  dl.replaceChildren()
  for (const [key, value] of values) {
    const term = document.createElement('dt'), data = document.createElement('dd')
    term.textContent = key; data.textContent = value
    dl.append(term, data)
  }
  const share = byId('share-receipt')
  share.hidden = !navigator.canShare?.({ files: [new File([], 'noise-debt-receipt.png', { type: 'image/png' })] })
  share.onclick = () => saveReceipt(headline, record.outcome, values, true)
  byId('save-receipt').onclick = () => saveReceipt(headline, record.outcome, values)
  const replay = replayHistory.finish(record)
  const watchReplay = byId('show-replay')
  watchReplay.hidden = !replay
  watchReplay.onclick = replay ? () => replayPlayer.open(replay) : null
  const venue = getMap(view?.mapId ?? options.map).name.toUpperCase()
  byId('receipt-stage').textContent = inOnlineRound && online.lobby
    ? `${venue} · ROUND ${online.lobby.number} OF ${online.lobby.total}` : `QUIETUS & CO. / ${venue}`
  if (!results.open) results.showModal()
}
const nd = (amount: number) => `${(amount / ND).toFixed(2)} ND`

function saveReceipt(headline: string, outcome: string, values: [string, string][], share = false) {
  const art = document.createElement('canvas')
  art.width = 640
  art.height = 275 + values.length * 33
  const ctx = art.getContext('2d')!
  ctx.fillStyle = '#f4e7cc'; ctx.fillRect(0, 0, art.width, art.height)
  ctx.fillStyle = '#302237'; ctx.font = '700 16px monospace'; ctx.fillText(`QUIETUS & CO. / ${getMap(view?.mapId ?? options.map).name.toUpperCase()}`, 36, 56)
  ctx.font = '900 65px Barlow Condensed'; ctx.fillText('NOISE DEBT.', 36, 121)
  ctx.font = '700 23px monospace'; ctx.fillText(headline, 36, 163)
  ctx.font = '16px monospace'; ctx.fillText(outcome, 36, 191)
  ctx.font = '700 17px monospace'
  values.forEach(([key, value], i) => {
    ctx.textAlign = 'left'; ctx.fillText(key, 36, 237 + i * 33)
    ctx.textAlign = 'right'; ctx.fillText(value, 604, 237 + i * 33)
  })
  art.toBlob(async blob => {
    if (!blob) return
    const file = new File([blob], 'noise-debt-receipt.png', { type: 'image/png' })
    if (share && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return }
      catch (error) { if (error instanceof DOMException && error.name === 'AbortError') return }
    }
    saveFile(file, file.name)
  })
}

let lastReceiptRefresh = 0
function frame(now: number) {
  const elapsed = now - lastFrame
  lastFrame = now
  const pausedByModal = settings.open || briefingDialog.open || helpDialog.open || tutorialDoneDialog.open
  if (round && view && round.phase !== 'receipt' && !pausedByModal && !document.hidden) {
    const clock = advanceClock(remainder, elapsed)
    remainder = clock.remainder
    for (let i = 0; i < clock.steps; i++) {
      const commands = new Map<string, Submission>()
      commands.set('p0', { intent: readIntent(), action: pending })
      airlockTap = false
      pending = undefined
      for (const [index, bot] of bots.entries()) {
        const id = `p${index + 1}`
        commands.set(id, bot.play(project(round, id)))
      }
      round.step(commands)
      if (round.result) break
    }
    if (clock.steps) {
      view = project(round, 'p0')
      if (tutorial.active) {
        const transition = tutorial.evaluate(view, now)
        if (transition === 'done') {
          finishTutorial()
        } else if (transition) {
          synth.play('ready')
          startTutorialAct(transition)
        } else if (view.phase === 'receipt') {
          // If tutorial round timed out or ended unexpectedly before final step, restart current act cleanly
          startTutorialAct(tutorial.currentAct)
        } else {
          updateHUD(view)
        }
      } else {
        updateHUD(view)
        if (view.phase === 'receipt') summary()
      }
    }
  } else remainder = 0
  const intent = inOnlineRound ? readIntent() : null
  if (intent && online.status === 'connected') {
    online.control(intent, now, pending, airlockTap)
    airlockTap = false
    pending = undefined
  }
  if (inOnlineRound && results.open && now - lastReceiptRefresh >= 500) {
    lastReceiptRefresh = now
    updateReceiptControl()
  }
  if (!view && !document.hidden) synth.menuAmbience(now)
  if (!view && !preferences.reduced && now - lastCastPaint >= 80) {
    if (selection.open) updateCast(now / 1000)
    roomUI.paintRoster(now / 1000)
    lastCastPaint = now
  }
  const paintInterval = world.low || !view ? 31 : 0
  if (!document.hidden && now - lastPaint >= paintInterval) {
    const source = intent && online.view ? online.display(now, intent) : view
    const display = roomUI.streamer && inOnlineRound && source ? { ...source,
      actors: source.actors.map(actor => ({ ...actor, name: actor.role === 'collector' ? 'Collector' : 'Debtor' })),
    } : source
    const liveLevel = mic.mode === 'microphone' ? mic.meterLevel : (display?.own.loud ?? 0)
    world.render(display, now, now - lastPaint,
      intent ? online.displayTick(now) : display?.tick, liveLevel, currentWaypoint)
    lastPaint = now
  }
  requestAnimationFrame(frame)
}

byId('play').onclick = () => setSelection(false)
byId('online').onclick = () => { openDialog(roomUI.dialog); roomUI.update() }
byId('practice').onclick = () => setSelection(true)
byId('tutorial-btn').onclick = () => startTutorial()
byId('onboarding-start').onclick = () => startTutorial()
byId('onboarding-skip').onclick = () => { TutorialController.markFinished(); updateOnboarding() }
byId('open-briefing').onclick = () => {
  if (!view) return
  populateBriefing(view.mapId, view.mode, view.own.role)
  openDialog(briefingDialog)
}
byId('briefing-help').onclick = () => { briefingDialog.close(); openDialog(helpDialog) }
byId('help-start-tutorial').onclick = () => startTutorial()
byId('settings-help').onclick = () => { settings.close(); openDialog(helpDialog) }
byId('settings-tutorial').onclick = () => startTutorial()
byId('tutorial-next').onclick = () => {
  if (!tutorial.active || !view) return
  const transition = tutorial.advance(performance.now(), view.own, true)
  if (transition === 'done') finishTutorial()
  else if (transition) { synth.play('ready'); startTutorialAct(transition) }
  else updateHUD(view)
}
byId('tutorial-help').onclick = () => openDialog(helpDialog)
byId('tutorial-exit').onclick = () => { TutorialController.markFinished(); showTitle(true) }
byId('tutorial-to-rooms').onclick = () => { tutorialDoneDialog.close(); showTitle(true); openDialog(roomUI.dialog); roomUI.update() }
byId('tutorial-to-solo').onclick = () => { tutorialDoneDialog.close(); showTitle(true); setSelection(false) }
byId('tutorial-replay').onclick = () => startTutorial()
byId('tutorial-home').onclick = () => { tutorialDoneDialog.close(); showTitle(true) }
byId('start').onclick = () => enter()
byId('rematch').onclick = () => {
  if (inOnlineRound) online.send({ type: online.lobby?.phase === 'finished' ? 'rematch' : 'continue' })
  else enter(true)
}
byId('home').onclick = leave
byId('leave').onclick = () => {
  if (leaveConfirm) leave()
  else { leaveConfirm = true; byId('leave').textContent = inOnlineRound ? 'Confirm leave room' : 'Confirm end round' }
}
byId('pause').onclick = () => openDialog(settings)
byId('title-microphone').onclick = () => {
  openDialog(settings)
  byId('calibrate').focus()
}
byId('selection-mic').onclick = () => {
  selection.close()
  openDialog(settings)
  byId('calibrate').focus()
}
// Auto-resume AudioContext on any explicit user gesture (critical for mobile & tab recovery).
for (const evt of ['pointerdown', 'keydown'] as const) {
  window.addEventListener(evt, () => {
    synth.unlock()
    if (mic.captured && mic.stage === 'live') mic.resume()
  }, { passive: true })
}
// Subtle title-screen parallax (respects reduced motion).
const titleArtEl = document.querySelector<HTMLElement>('.title-art')
window.addEventListener('pointermove', event => {
  if (!titleArtEl || title.hidden || preferences.reduced || event.pointerType !== 'mouse') return
  const nx = (event.clientX / Math.max(1, innerWidth) - .5) * 14
  const ny = (event.clientY / Math.max(1, innerHeight) - .5) * 10
  titleArtEl.style.setProperty('--px', `${(-nx).toFixed(1)}px`)
  titleArtEl.style.setProperty('--py', `${(-ny).toFixed(1)}px`)
}, { passive: true })
frontHeads.addEventListener('load', () => { if (selection.open) updateCast() }, { once: true })
byId('pass').onclick = openPass
byId('dash-btn').onclick = () => { if (view && view.phase !== 'reveal' && view.phase !== 'receipt') pending = { kind: 'dash', id: nextAction++ } }
byId('ability-btn').onclick = () => { if (view?.phase === 'hunt') pending = { kind: 'ability', id: nextAction++ } }
byId('emote-btn').onclick = () => {
  if (!view || view.phase === 'reveal' || view.phase === 'receipt') return
  const emote = emoteCycle[emoteIndex++ % emoteCycle.length]
  pending = { kind: 'emote', id: nextAction++, emote }
}
byId('action').onclick = () => primaryAction(true)
byId('noise').onclick = () => { if (mic.mode !== 'button') return; touchNoise = !touchNoise; reflectTouch() }
byId('whisper').onclick = () => { touchWhisper = !touchWhisper; reflectTouch() }
const deviceSelect = byId<HTMLSelectElement>('mic-device')
byId('mic-quick').onclick = () => { synth.unlock(); void mic.quickStart(deviceSelect.value) }
byId('calibrate').onclick = () => { synth.unlock(); void mic.start(deviceSelect.value) }
byId('mic-test').onclick = () => { synth.unlock(); void mic.test(deviceSelect.value) }
function syncSensitivityPresets() {
  const active = presetFromGain(preferences.sensitivity)
  for (const btn of document.querySelectorAll<HTMLButtonElement>('[data-sens]')) {
    btn.classList.toggle('active', btn.dataset.sens === active)
    btn.setAttribute('aria-pressed', String(btn.dataset.sens === active))
  }
}
for (const btn of document.querySelectorAll<HTMLButtonElement>('[data-sens]')) {
  btn.onclick = () => {
    const preset = btn.dataset.sens as SensitivityPreset
    preferences.sensitivity = sensitivityGain(preset)
    byId<HTMLInputElement>('sensitivity').value = String(preferences.sensitivity)
    savePreferences()
    syncSensitivityPresets()
  }
}
byId<HTMLInputElement>('sensitivity').addEventListener('input', syncSensitivityPresets)
syncSensitivityPresets()
deviceSelect.onchange = () => {
  if (mic.captured || mic.stage === 'request') void mic.start(deviceSelect.value)
}
navigator.mediaDevices?.addEventListener('devicechange', () => { if (settings.open || mic.captured) void refreshMicrophones(true) })
byId('button-input').onclick = () => { clearInput(); mic.useButton() }
byId('mic-resume').onclick = () => mic.resume()
micLab.ontoggle = () => { lastLabPaint = -Infinity; updateMicrophone() }
byId('mic-stop').onclick = () => {
  if (mic.stage === 'request') mic.useButton()
  else mic.stop()
}
byId('stop-game-mic').onclick = () => mic.stop()
byId('mic-use').onclick = () => { if (mic.useForRound()) settings.close() }
byId('reset-controls').onclick = () => { preferences.keys = { ...defaults }; rebind = null; savePreferences() }
for (const button of document.querySelectorAll<HTMLButtonElement>('[data-panel]')) {
  button.onclick = () => openDialog(byId<HTMLDialogElement>(button.dataset.panel!))
}
for (const button of document.querySelectorAll<HTMLButtonElement>('[data-close]')) {
  button.onclick = () => button.closest('dialog')?.close()
}
settings.onclose = () => {
  if (['request', 'quiet', 'voice'].includes(mic.stage)) mic.stop()
  if (mic.stage === 'live') mic.resume()
  leaveConfirm = false
  rebind = null
  byId('leave').textContent = inOnlineRound ? 'Leave private room' : 'End round and return to title'
  applyPreferences()
}
results.oncancel = event => event.preventDefault()

window.addEventListener('keydown', event => {
  if (rebind && settings.open) {
    if (event.code === 'Escape') { event.preventDefault(); rebind = null; renderBindings() }
    else if (validBinding(event.code)) {
      event.preventDefault()
      const conflict = (Object.keys(defaults) as Bind[]).find(key => key !== rebind && preferences.keys[key] === event.code)
      if (conflict) preferences.keys[conflict] = preferences.keys[rebind]
      preferences.keys[rebind] = event.code
      rebind = null
      savePreferences()
    }
    return
  }
  if ((!round && !inOnlineRound) || settings.open || targetDialog.open || results.open || briefingDialog.open || helpDialog.open || tutorialDoneDialog.open || event.ctrlKey || event.metaKey || event.altKey) return
  if (event.code === 'Escape') { event.preventDefault(); if (!event.repeat) openDialog(settings); return }
  if (event.code === 'KeyM' && !event.repeat && view && !tutorial.active) {
    event.preventDefault()
    populateBriefing(view.mapId, view.mode, view.own.role)
    openDialog(briefingDialog)
    return
  }
  if (event.code === 'Tab' || ![...Object.values(preferences.keys), 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'ShiftRight'].includes(event.code)) return
  if (event.target instanceof HTMLButtonElement && event.code === 'Space' && event.target.matches(':focus-visible')) return
  event.preventDefault()
  held.add(event.code)
  if (event.repeat) return
  if (event.code === preferences.keys.action) primaryAction()
  if (event.code === preferences.keys.pass) openPass()
  if (event.code === preferences.keys.dash && view && view.phase !== 'reveal' && view.phase !== 'receipt') pending = { kind: 'dash', id: nextAction++ }
  if (event.code === preferences.keys.ability && view?.phase === 'hunt') pending = { kind: 'ability', id: nextAction++ }
  if (event.code === preferences.keys.emote && view && view.phase !== 'reveal' && view.phase !== 'receipt') {
    pending = { kind: 'emote', id: nextAction++, emote: emoteCycle[emoteIndex++ % emoteCycle.length] }
  }
})
window.addEventListener('keyup', event => held.delete(event.code))
window.addEventListener('blur', () => { clearInput(); online.release() })
window.addEventListener('offline', () => online.interrupt())
window.addEventListener('pagehide', () => { clearInput(); online.release(); mic.stop() })
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { clearInput(); online.release() }
  if (mic.captured) mic.setForeground(!document.hidden)
})

const stick = byId('joystick')
function moveStick(event: PointerEvent) {
  if (pointer !== event.pointerId) return
  const rect = stick.getBoundingClientRect()
  const x = (event.clientX - rect.left - rect.width / 2) / 35
  const y = (event.clientY - rect.top - rect.height / 2) / 35
  const magnitude = Math.max(1, Math.hypot(x, y))
  joystick = { x: x / magnitude, y: y / magnitude }
  ;(stick.firstElementChild as HTMLElement).style.transform = `translate(${joystick.x * 28}px,${joystick.y * 28}px)`
}
stick.onpointerdown = event => {
  if (pointer !== null) return
  pointer = event.pointerId
  stick.setPointerCapture(pointer)
  moveStick(event)
}
stick.onpointermove = moveStick
stick.onpointerup = stick.onpointercancel = stick.onlostpointercapture = event => {
  if (pointer !== event.pointerId) return
  pointer = null; joystick = { x: 0, y: 0 }
  ;(stick.firstElementChild as HTMLElement).style.transform = ''
}

portrait('debtor-card', 'debtor', 0)
portrait('collector-card', 'collector', 3)
applyPreferences()
updateMicrophone()
updateOnboarding()
const incoming = new URLSearchParams(location.search)
const inviteCode = incoming.get('room')?.toUpperCase()
if (!roomUI.selectChallenge(incoming) && !online.restore(inviteCode ?? null) && inviteCode && roomCodePattern.test(inviteCode)) roomUI.open(inviteCode)
requestAnimationFrame(frame)
