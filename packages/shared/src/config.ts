import config from '../../../config/balance.v1.json' with { type: 'json' }

const schema = config
type Balance = typeof config

export function parseBalance(candidate: unknown): Balance {
  function verify(actual: unknown, exemplar: unknown, path: string): void {
    const fail = () => { throw new Error(`Invalid balance: ${path}`) }
    if (Array.isArray(exemplar)) {
      if (!Array.isArray(actual) || actual.length !== exemplar.length) return fail()
      actual.forEach((item, index) => verify(item, exemplar[index], `${path}[${index}]`))
    } else if (exemplar && typeof exemplar === 'object') {
      if (!actual || typeof actual !== 'object' || Array.isArray(actual)) return fail()
      if (Object.keys(actual).length !== Object.keys(exemplar).length) return fail()
      for (const [key, value] of Object.entries(exemplar)) {
        verify((actual as Record<string, unknown>)[key], value, `${path}.${key}`)
      }
    } else if (typeof exemplar === 'number') {
      if (typeof actual !== 'number' || !Number.isFinite(actual) || actual <= 0 || actual > 10_000) fail()
      if (typeof actual === 'number' && exemplar < 1 && actual > 1) fail()
    } else if (typeof actual !== typeof exemplar || actual === '') fail()
  }
  verify(candidate, schema, 'root')
  const b = candidate as Balance
  if (b.simulation.tickHz !== 20 || b.room.minPlayers !== 2 || b.room.maxPlayers !== 8 ||
      b.audio.inactiveThreshold >= b.audio.activeThreshold || b.audio.buttonLevel > b.audio.buttonMaxLevel ||
      b.audio.buttonMaxLevel > 1 || b.audio.rangeClampDb[0] >= b.audio.rangeClampDb[1] ||
      b.audio.comfortableLevel <= b.audio.activeThreshold || b.radar.baseRadiusTiles > b.radar.maxRadiusTiles ||
      b.radar.revealSec > .8 || b.radar.ambientMinReachTiles > b.radar.ambientMaxReachTiles ||
      b.radar.windupSec * 1000 >= b.simulation.staleInputMs || b.radar.cooldownSec <= b.radar.expandSec + b.radar.geometryHoldSec ||
      b.debt.warningSec >= b.debt.billDelaySec || b.debt.imminentRejectSec >= b.debt.transferDelaySec ||
      [...Object.values(b.release)].some(value => value === true)) {
    throw new Error('Invalid balance: fixed-step, input, timing or release constraints')
  }
  return b
}

export const balance = parseBalance(config)
export const hz = balance.simulation.tickHz
export const tickMs = 1000 / hz
export const ticks = (seconds: number) => Math.round(seconds * hz)
