import { test } from 'node:test'
import assert from 'node:assert/strict'
import { autoCalibrate, bandText, calibrate, classifyBand, formatDbfs, Meter, presetFromGain, rmsDb, sensitivityGain } from '../../apps/game/src/audio/levels.ts'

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

test('meter tracks peak hold decay, signal bands, dBFS formatting and bounded adaptive floor', () => {
  const cal = calibrate([-70, -68, -66], [-36, -34, -38])!
  const meter = new Meter()
  meter.sample(-30, cal, 60)
  const highPeak = meter.peak
  assert.ok(highPeak > .4)
  // Peak holds briefly then decays when input drops
  meter.sample(-80, cal, 100)
  assert.equal(meter.peak, highPeak)
  for (let i = 0; i < 20; i++) meter.sample(-80, cal, 60)
  assert.ok(meter.peak < highPeak)

  // Signal bands & dBFS formatting
  assert.equal(classifyBand(0, false, -90), 'silent')
  assert.equal(classifyBand(.15, false, -58), 'quiet')
  assert.equal(classifyBand(.32, true, -44), 'low')
  assert.equal(classifyBand(.62, true, -30), 'medium')
  assert.equal(classifyBand(.9, true, -14), 'high')
  assert.equal(classifyBand(1, true, -1), 'clip')
  assert.equal(bandText('low'), 'SOUND DETECTED')
  assert.equal(formatDbfs(-90), '-∞ dBFS')
  assert.equal(formatDbfs(-28.4), '-28 dBFS')

  // Adaptive background floor stays tightly bounded during quiet drift
  for (let i = 0; i < 200; i++) meter.sample(-60, cal, 100)
  assert.ok(meter.floorOffset > 0 && meter.floorOffset <= 2.5)
})

test('autoCalibrate resists brief room bumps and sensitivity presets map cleanly', () => {
  const auto = autoCalibrate([-64, -63, -62, -62, -61, -28])
  assert.ok(auto.floor <= -60 && auto.floor >= -65, 'p65 floor should ignore a single brief spike')
  assert.ok(auto.range >= 14 && auto.range <= 30)
  assert.equal(presetFromGain(sensitivityGain('low')), 'low')
  assert.equal(presetFromGain(sensitivityGain('normal')), 'normal')
  assert.equal(presetFromGain(sensitivityGain('high')), 'high')
  assert.ok(sensitivityGain('high') > sensitivityGain('normal') && sensitivityGain('normal') > sensitivityGain('low'))
})
