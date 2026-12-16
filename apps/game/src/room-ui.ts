import { findMap } from '../../../packages/content/src/catalog.ts'
import { setupMapPicker } from './map-picker.ts'
import { parseProfile, roomCodePattern } from '../../../packages/shared/src/protocol.ts'
import type { LobbyState, ServerPacket, Series } from '../../../packages/shared/src/protocol.ts'
import { character } from './render/characters.ts'
import { debtors } from '../../../packages/content/src/cast.ts'
import { byId } from './ui.ts'
import type { RoomConnection } from './network.ts'

const messages: Record<string, string> = {
  unavailable: 'Room service unavailable. You can still play solo.',
  room_unavailable: 'That room is unavailable. Check the code or ask for a new invite.',
  room_locked: 'This room is locked.',
  room_full: 'This room already has eight players.',
  room_capacity: 'This server has reached its private-room limit.',
  expired: 'This room expired.',
  kicked: 'The host removed you from the room.',
  session_expired: 'Your seat expired. Join again with the room code.',
  invalid_handshake: 'The room server and this game build are incompatible. Reload the game.',
  invalid_message: 'The room server rejected a message. Reload to reconnect.',
  rate_limited: 'Too many requests. Try again in a moment.',
  host_only: 'Only the current host can do that.',
  need_ready: 'At least two connected players need to be ready.',
  round_active: 'That control is available in the lobby.',
}
const field = (id: string) => byId<HTMLInputElement>(id)
const select = (id: string) => byId<HTMLSelectElement>(id)
const button = (id: string) => byId<HTMLButtonElement>(id)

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
    byId('room-close').onclick = exit
    byId('room-leave').onclick = exit
    this.dialog.oncancel = event => { event.preventDefault(); exit() }
    byId<HTMLFormElement>('room-entry').onsubmit = event => {
      event.preventDefault()
      const profile = this.profile()
      const code = field('room-code').value.trim().toUpperCase()
      if (!profile) return
      if (!roomCodePattern.test(code)) { this.status.textContent = 'Enter the six-character room code.'; field('room-code').focus(); return }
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
    })
    for (const id of ['room-map', 'room-mode', 'room-series', 'room-transfer']) byId(id).onchange = rules
    byId('room-copy').onclick = async () => {
      const link = byId<HTMLAnchorElement>('room-link')
      try { await navigator.clipboard.writeText(link.href); this.status.textContent = 'Invite link copied.' }
      catch { link.focus(); this.status.textContent = 'Copy the link from Open invite, or share the room code.' }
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
  }

  selectChallenge(params: URLSearchParams) {
    const map = findMap(params.get('challenge') ?? '')
    const mode = params.get('mode')
    if (!map || (mode !== 'classic' && mode !== 'hide')) return false
    this.challenge = { map: map.id, mode, transfer: params.get('transfer') !== 'off' }
    const note = byId('challenge-note')
    note.textContent = `Challenge · ${map.name} · ${mode === 'classic' ? 'Classic Escape' : 'Pure Hide & Seek'}`
    note.hidden = false
    this.open()
    return true
  }

  open(code?: string) {
    if (code) field('room-code').value = code
    if (!this.dialog.open) this.dialog.showModal()
  }

  close() { this.dialog.close() }

  paintRoster(time: number) {
    if (!this.dialog.open) return
    for (const card of this.dialog.querySelectorAll<HTMLCanvasElement>('canvas[data-avatar]')) {
      const ctx = card.getContext('2d')!
      ctx.clearRect(0, 0, card.width, card.height)
      character(ctx, 29, 57, 'debtor', Number(card.dataset.avatar), .9, time, false, 0, 1.15)
    }
  }

  private profile() {
    const profile = parseProfile({ name: field('room-name').value, avatar: select('room-avatar').selectedIndex })
    if (!profile) { this.status.textContent = 'Use up to 24 letters, numbers, spaces or simple punctuation for your name.'; field('room-name').focus() }
    return profile
  }

  update(packet?: ServerPacket) {
    const { status, lobby, id, base } = this.connection
    const active = status === 'connected' && lobby
    byId('room-entry').hidden = !!active
    byId('room-lobby').hidden = !active
    byId('room-title').textContent = active ? 'Room lobby' : 'Private rooms'
    button('room-create').disabled = button('room-join').disabled = status !== 'idle'
    if (!active) {
      this.status.textContent = status === 'connecting' ? 'Connecting to the room server…' : status === 'reconnecting' ?
        'Reconnecting to your room…' : packet?.type === 'error' ? messages[packet.code] ?? 'Could not connect.' : ''
      return
    }
    byId('challenge-note').hidden = true
    byId('invite-code').textContent = this.streamer ? 'Invite hidden' : lobby.code
    for (const id of ['room-link', 'room-copy']) byId(id).hidden = this.streamer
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
    const own = lobby.players.find(player => player.id === id)
    button('room-start').hidden = !host || !inLobby
    button('room-start').disabled = !lobby.canStart
    button('room-ready').hidden = !inLobby && lobby.phase !== 'intermission'
    button('room-ready').textContent = own?.ready ? 'Unready' : 'Ready'
    button('room-ready').setAttribute('aria-pressed', String(!!own?.ready))
    button('room-rematch').hidden = !host || lobby.phase !== 'finished'
    for (const [key, value] of Object.entries({ map: lobby.map, mode: lobby.mode, series: lobby.series })) {
      select(`room-${key}`).value = value
      select(`room-${key}`).disabled = !host || !inLobby
    }
    this.displayMap(lobby.map)
    field('room-lock').checked = lobby.locked
    field('room-transfer').checked = lobby.transfer
    field('room-lock').disabled = field('room-transfer').disabled = !host || !inLobby
    const key = JSON.stringify([lobby.players, lobby.host, inLobby, this.streamer])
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
        state.textContent = !player.connected ? 'Away' : player.ready ? 'Ready' : 'Connected'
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
    if (packet?.type === 'error') this.status.textContent = messages[packet.code] ?? 'Room action unavailable.'
    else this.status.textContent = lobby.notice === 'collector_left' ? 'The Collector left. The round ended without a score.' :
      lobby.notice === 'too_few' ? 'Two connected players are needed for another round.' :
      lobby.phase === 'playing' ? 'Round in progress. You can join between rounds.' :
      lobby.phase === 'intermission' ? 'Round complete. Ready up to join the next round.' :
      lobby.phase === 'finished' ? 'Match complete. The host can open a rematch lobby.' :
      'Ready up when you want to play. Two ready players are needed to start.'
  }
}
