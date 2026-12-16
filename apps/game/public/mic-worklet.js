class NoiseDebtLevelProcessor extends AudioWorkletProcessor {
  constructor() {
    super()
    this.sumSquares = 0
    this.count = 0
    this.windowSize = Math.max(256, Math.round(sampleRate * 0.02))
  }

  process(inputs) {
    const input = inputs[0]
    if (!input || !input.length) return true
    const channel = input[0]
    if (!channel || !channel.length) return true
    let sum = this.sumSquares
    for (let i = 0; i < channel.length; i++) {
      const s = channel[i]
      sum += s * s
    }
    this.sumSquares = sum
    this.count += channel.length
    if (this.count >= this.windowSize) {
      const rms = Math.sqrt(this.sumSquares / this.count)
      this.port.postMessage({ rms, samples: this.count })
      this.sumSquares = 0
      this.count = 0
    }
    return true
  }
}

registerProcessor('noise-debt-level', NoiseDebtLevelProcessor)
