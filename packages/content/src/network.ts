import { balance } from '../../shared/src/config.ts'
import { maps } from './catalog.ts'

function fingerprint(value: unknown) {
  let result = 2166136261
  for (const character of JSON.stringify(value)) result = Math.imul(result ^ character.charCodeAt(0), 16777619)
  return (result >>> 0).toString(16).padStart(8, '0')
}

export const roomBuild = `venues-01:${fingerprint(maps)}:${fingerprint(balance)}`
