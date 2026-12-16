import { test } from 'node:test'
import assert from 'node:assert/strict'
import { calibrate, Meter, rmsDb } from '../../apps/game/src/audio/levels.ts'

test('digital RMS stays finite at zero and represents only numeric intensity', () => {
  assert.equal(rmsDb(new Float32Array(2400)), -100)
  assert.equal(Math.round(rmsDb(new Float32Array(2400).fill(.1))), -20)
  assert.equal(rmsDb(new Float32Array(2400).fill(1)), 0)
})
test('calibration rejects clipping and insufficient range, and meter attacks/releases with hysteresis', () => {
  assert.equal(calibrate([-45, -45], [-42, -44]), null)
  assert.equal(calibrate([-45], [0]), null)
  const result = calibrate([-70, -65, -68], [-38, -39, -50])
  assert.deepEqual(result, { floor: -65, range: 27, reference: -38 })
  const meter = new Meter()
  assert.ok(meter.sample(-38, result!, 50) > 0)
  assert.ok(meter.sample(-70, result!, 50) > 0)
  for (let i = 0; i < 20; i++) meter.sample(-70, result!, 50)
  assert.equal(meter.sample(-70, result!, 50), 0)
})
