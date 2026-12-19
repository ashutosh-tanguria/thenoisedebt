import { findMap } from '../../../packages/content/src/catalog.ts'
import { setupMapPicker } from './map-picker.ts'
import { parseProfile, roomCodePattern } from '../../../packages/shared/src/protocol.ts'
import type { LobbyState, RoundDuration, ServerPacket, Series } from '../../../packages/shared/src/protocol.ts'
import { character } from './render/characters.ts'
import { debtors } from '../../../packages/content/src/cast.ts'
import { byId } from './ui.ts'
import type { RoomConnection } from './network.ts'

const messages: Record<string, string> = {
  unavailable: 'Room service unavailable. Make sure the room server is running (npm run start:rooms), or play Solo.',
  room_unavailable: 'Room not found or expired. Double-check the 6-character code or ask the host for a new link.',
  room_locked: 'This room is locked by the host.',
  room_full: 'This room already has 8 players (maximum capacity).',
  room_capacity: 'This server has reached its private-room limit. Try again shortly.',
  expired: 'This room expired after inactivity.',
  kicked: 'The host removed you from the room.',
  session_expired: 'Your seat expired. Join again with the room code.',
  invalid_handshake: 'Your browser and room server versions do not match. Reload the page.',
  invalid_message: 'The room server rejected a message. Reload to reconnect.',
  rate_limited: 'Too many requests. Wait a moment and try again.',
  host_only: 'Only the current host can change that setting.',
  need_ready: 'At least 2 connected players must click Ready before starting.',
  round_active: 'That setting can only be changed between rounds in the lobby.',
}
const field = (id: string) => byId<HTMLInputElement>(id)
const select = (id: string) => byId<HTMLSelectElement>(id)
const button = (id: string) => byId<HTMLButtonElement>(id)
const nameStorageKey = 'noise-debt.room-name.1'

export class RoomUI {
  private readonly displayMap = setupMapPicker('room')
  readonly dialog = byId<HTMLDialogElement>('private-room')
  private status = byId('room-status')
  private rosterKey = ''
  private challenge: Pick<LobbyState, 'map' | 'mode' | 'transfer'> | null = null
  private applyChallenge = false
  streamer = false

  constructor(private readonly connection: RoomConnection, exit: () => void) {
    for (const debtor of debtors) select('room-avatar').add(new Option(`${debtor.name} · ${debtor.job}`, debtor.outfit))
    try {
      const savedName = localStorage.getItem(nameStorageKey)
      if (savedName) field('room-name').value = savedName
      const savedAvatar = Number(localStorage.getItem('noise-debt.avatar') ?? 0)
      if (Number.isInteger(savedAvatar) && savedAvatar >= 0 && savedAvatar < debtors.length) {
        select('room-avatar').selectedIndex = savedAvatar
      }
    } catch { /* Optional persistence. */ }
    select('room-avatar').onchange = () => this.paintSelfPreview(1)
    byId('room-close').onclick = exit
    byId('room-leave').onclick = exit
    this.dialog.oncancel = event => { event.preventDefault(); exit() }
    byId<HTMLFormElement>('room-entry').onsubmit = event => {
      event.preventDefault()
      const profile = this.profile()
      const code = field('room-code').value.trim().toUpperCase()
      if (!profile) return
      if (!roomCodePattern.test(code)) {
        this.status.textContent = 'Enter the 6-character room code from your friend (letters & digits 2–9).'
        field('room-code').focus()
        return
      }
      connection.join(code, profile)
    }
    byId('room-create').onclick = () => {
      const profile = this.profile()
      if (profile) { this.applyChallenge = !!this.challenge; void connection.create(profile) }
    }
    byId('room-ready').onclick = () => {
      const own = connection.lobby?.players.find(player => player.id === connection.id)
      if (own) connection.send({ type: 'ready', ready: !own.ready })
    }
    byId('room-start').onclick = () => connection.send({ type: 'start' })
    byId('room-rematch').onclick = () => connection.send({ type: 'rematch' })
    field('room-lock').onchange = () => connection.send({ type: 'lock', locked: field('room-lock').checked })
    const rules = () => connection.send({ type: 'rules', map: select('room-map').value,
      mode: select('room-mode').value === 'hide' ? 'hide' : 'classic',
      series: select('room-series').value as Series, transfer: field('room-transfer').checked,
      duration: select('room-duration').value as RoundDuration,
    })
    for (const id of ['room-map', 'room-mode', 'room-series', 'room-duration', 'room-transfer']) byId(id).onchange = rules
    byId('room-copy-code').onclick = async () => {
      const code = connection.lobby?.code
      if (!code) return
      try { await navigator.clipboard.writeText(code); this.status.textContent = `Room code ${code} copied! Share it with friends.` }
      catch { this.status.textContent = `Share room code ${code} with your friends.` }
    }
    byId('room-copy').onclick = async () => {
      const link = byId<HTMLAnchorElement>('room-link')
      try { await navigator.clipboard.writeText(link.href); this.status.textContent = 'Invite link copied! Friends can open it directly to join.' }
      catch { link.focus(); this.status.textContent = 'Copy the link from Open invite, or share the 6-character room code.' }
    }
    field('streamer-mode').onchange = () => { this.streamer = field('streamer-mode').checked; this.update() }
    button('room-share').hidden = typeof navigator.share !== 'function'
    button('room-share').onclick = async () => {
      try { await navigator.share({ title: 'NOISE DEBT private room', url: byId<HTMLAnchorElement>('room-link').href }) }
      catch { this.status.textContent = 'Use Copy invite link to share the room.' }
    }
    button('challenge-copy').onclick = async () => {
      const lobby = connection.lobby
      if (!lobby) return
      const challenge = new URL('/', connection.base)
      challenge.searchParams.set('challenge', lobby.map)
      challenge.searchParams.set('mode', lobby.mode)
      if (!lobby.transfer) challenge.searchParams.set('transfer', 'off')
      try { await navigator.clipboard.writeText(challenge.href); this.status.textContent = 'Challenge link copied.' }
      catch { byId<HTMLAnchorElement>('room-link').href = challenge.href; this.status.textContent = 'Open invite now contains the challenge link.' }
    }
    this.paintSelfPreview(1)
  }

  selectChallenge(params: URLSearchParams) {
    const map = findMap(params.get('challenge') ?? '')
    const mode = params.get('mode')
    if (!map || (mode !== 'classic' && mode !== 'hide')) return false
    this.challenge = { map: map.id, mode, transfer: params.get('transfer') !== 'off' }
    const note = byId('challenge-note')
    note.textContent = `Challenge preset · ${map.name} · ${mode === 'classic' ? 'Classic Escape' : 'Pure Hide & Seek'}`
    note.hidden = false
    this.open()
    return true
  }

  open(code?: string) {
    if (code) {
      field('room-code').value = code
      this.status.textContent = `Invite detected for room ${code}. Enter your player name and click Join room.`
    }
    this.paintSelfPreview(1)
    if (!this.dialog.open) this.dialog.showModal()
  }

  close() { this.dialog.close() }

  paintSelfPreview(time: number) {
    const canvas = document.getElementById('room-self-preview') as HTMLCanvasElement | null
    if (!canvas) return
    const ctx = canvas.getContext('2d')!
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    character(ctx, 32, 62, 'debtor', Math.max(0, select('room-avatar').selectedIndex), .95, time, false, 0, 1.18)
  }

  paintRoster(time: number) {
    if (!this.dialog.open) return
    if (!byId('room-entry').hidden) this.paintSelfPreview(time)
    for (const card of this.dialog.querySelectorAll<HTMLCanvasElement>('canvas[data-avatar]')) {
      const ctx = card.getContext('2d')!
      ctx.clearRect(0, 0, card.width, card.height)
      character(ctx, 29, 57, 'debtor', Number(card.dataset.avatar), .9, time, false, 0, 1.15)
    }
  }

  private profile() {
    const profile = parseProfile({ name: field('room-name').value, avatar: select('room-avatar').selectedIndex })
    if (!profile) {
      this.status.textContent = 'Enter a player name (1–24 letters, numbers, spaces, or simple punctuation).'
      field('room-name').focus()
      return null
    }
    try { localStorage.setItem(nameStorageKey, profile.name) } catch { /* Optional persistence. */ }
    return profile
  }

  update(packet?: ServerPacket) {
    const { status, lobby, id, base, rtt } = this.connection
    const active = status === 'connected' && lobby
    byId('room-entry').hidden = !!active
    byId('room-lobby').hidden = !active
    byId('room-title').textContent = active ? 'Room lobby' : 'Private rooms'
    button('room-create').disabled = button('room-join').disabled = status !== 'idle'
    if (!active) {
      this.status.textContent = status === 'connecting' ? 'Connecting to the room server…' : status === 'reconnecting' ?
        'Connection interrupted. Reconnecting to your room…' : packet?.type === 'error' ? messages[packet.code] ?? 'Could not connect.' : this.status.textContent
      return
    }
    byId('challenge-note').hidden = true
    byId('invite-code').textContent = this.streamer ? 'Invite hidden' : lobby.code
    for (const elemId of ['room-link', 'room-copy', 'room-copy-code']) byId(elemId).hidden = this.streamer
    button('room-share').hidden = this.streamer || typeof navigator.share !== 'function'
    const invite = new URL('/', base)
    invite.searchParams.set('room', lobby.code)
    byId<HTMLAnchorElement>('room-link').href = invite.href
    const host = lobby.host === id
    const inLobby = lobby.phase === 'lobby'
    if (this.applyChallenge && this.challenge && host && inLobby) {
      const { map, mode, transfer } = this.challenge
      this.applyChallenge = false
      this.challenge = null
      this.connection.send({ type: 'rules', map, mode, transfer, series: 'standard' })
    }
    const connectedCount = lobby.players.filter(p => p.connected).length
    const readyCount = lobby.players.filter(p => p.connected && p.ready).length
    byId('room-count-badge').textContent = `${connectedCount} / 8 PLAYERS · ${readyCount} READY`
    byId('room-net-pill').textContent = rtt > 0 ? `Connected · ${Math.round(rtt)} ms` : 'Connected'

    // Update 4-step lobby checklist progress
    const steps = byId('room-steps').querySelectorAll<HTMLElement>('li')
    const hasFriends = connectedCount >= 2
    const allReady = hasFriends && lobby.canStart
    steps.forEach((step, idx) => {
      const done = (idx === 0 && hasFriends) || (idx === 1 && hasFriends) || (idx === 2 && allReady) || (idx === 3 && lobby.phase === 'playing')
      const current = (!hasFriends && idx === 0) || (hasFriends && !allReady && idx === 2) || (allReady && inLobby && idx === 3)
      step.classList.toggle('done', done)
      step.classList.toggle('active', current && !done)
    })

    const own = lobby.players.find(player => player.id === id)
    button('room-start').hidden = !host || !inLobby
    button('room-start').disabled = !lobby.canStart
    button('room-ready').hidden = !inLobby && lobby.phase !== 'intermission'
    button('room-ready').textContent = own?.ready ? 'Unready' : 'Ready'
    button('room-ready').setAttribute('aria-pressed', String(!!own?.ready))
    button('room-rematch').hidden = !host || lobby.phase !== 'finished'
    for (const [key, value] of Object.entries({ map: lobby.map, mode: lobby.mode, series: lobby.series, duration: lobby.duration ?? 'standard' })) {
      select(`room-${key}`).value = value
      select(`room-${key}`).disabled = !host || !inLobby
    }
    this.displayMap(lobby.map)
    field('room-lock').checked = lobby.locked
    field('room-transfer').checked = lobby.transfer
    field('room-lock').disabled = field('room-transfer').disabled = !host || !inLobby

    const showScores = lobby.number > 0 || lobby.players.some(p => p.score > 0 || p.wins > 0)
    const key = JSON.stringify([lobby.players, lobby.host, inLobby, this.streamer, showScores])
    if (key !== this.rosterKey) {
      this.rosterKey = key
      byId('room-roster').replaceChildren(...lobby.players.map((player, index) => {
        const li = document.createElement('li')
        const mark = document.createElement('canvas')
        mark.width = 58; mark.height = 62
        mark.dataset.avatar = String(player.avatar)
        mark.setAttribute('aria-hidden', 'true')
        const name = document.createElement('strong')
        const alias = this.streamer ? `Player ${index + 1}` : player.name
        name.textContent = alias + (player.id === id ? ' (you)' : '') + (player.id === lobby.host ? ' · Host' : '')
        const state = document.createElement('span')
        state.className = !player.connected ? 'seat-state away' : player.ready ? 'seat-state ready' : 'seat-state idle'
        const scorePart = showScores ? ` · ${player.score} pts` : ''
        state.textContent = (!player.connected ? 'Reconnecting…' : player.ready ? 'Ready' : 'Not ready') + scorePart
        li.append(mark, name, state)
        if (inLobby && host && player.id !== id) {
          const kick = document.createElement('button')
          kick.className = 'text-button'
          kick.textContent = 'Remove'
          kick.setAttribute('aria-label', `Remove ${alias}`)
          kick.onclick = () => this.connection.send({ type: 'kick', target: player.id })
          li.append(kick)
        }
        return li
      }))
    }
    this.paintRoster(1)

    const hostName = lobby.players.find(p => p.id === lobby.host)?.name
    const displayHost = this.streamer ? 'the host' : (hostName ?? 'the host')
    if (packet?.type === 'error') {
      this.status.textContent = messages[packet.code] ?? 'Room action unavailable.'
    } else if (lobby.notice === 'collector_left') {
      this.status.textContent = 'The Collector disconnected—the round ended safely without a score. Ready up for a fresh round.'
    } else if (lobby.notice === 'too_few') {
      this.status.textContent = 'Fewer than 2 connected players remained. Invite another player to start a new match.'
    } else if (lobby.phase === 'playing') {
      this.status.textContent = 'A round is currently in progress. Click Ready to join automatically when the next round starts.'
    } else if (lobby.phase === 'intermission') {
      this.status.textContent = 'Round complete. Click Ready to join the next round immediately.'
    } else if (lobby.phase === 'finished') {
      this.status.textContent = host ? 'Match complete! Click Open rematch lobby to play again.' : `Match complete! Waiting for ${displayHost} to open a rematch lobby.`
    } else if (connectedCount < 2) {
      this.status.textContent = 'Share your room code or invite link—at least 2 players are needed to start.'
    } else if (!own?.ready) {
      this.status.textContent = 'Click Ready when you are set to play.'
    } else if (!lobby.canStart) {
      this.status.textContent = `Waiting for at least 2 players to click Ready (${readyCount}/${connectedCount} ready).`
    } else if (host) {
      this.status.textContent = `${readyCount} players ready! Click Start match to assign roles and begin.`
    } else {
      this.status.textContent = `You're Ready! Waiting for ${displayHost} to click Start match.`
    }
  }
}
