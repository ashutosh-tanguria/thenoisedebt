import type { Page } from '@playwright/test'

export async function frameTiming(page: Page) {
  const profiling = process.env.NOISE_DEBT_PROFILE === '1'
  const session = profiling ? await page.context().newCDPSession(page) : null
  if (session) {
    await session.send('Performance.enable')
    await session.send('Profiler.enable')
    await session.send('Profiler.start')
  }
  const sample = await page.evaluate(async (identifyAdapter) => {
    const world = document.getElementById('world')!
    const worldFrames: number[] = []
    const intervals: number[] = []
    const calls: Record<string, number> = {}
    const originalTransform = CanvasRenderingContext2D.prototype.setTransform
    const originalDraw = CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.setTransform = function (...args: unknown[]) {
      if (this.canvas.classList.contains('world-effects')) worldFrames.push(performance.now())
      Reflect.apply(originalTransform, this, args)
    }
    CanvasRenderingContext2D.prototype.drawImage = function (...args: unknown[]) {
      const layer = this.canvas.className
      if (layer) calls[layer] = (calls[layer] ?? 0) + 1
      Reflect.apply(originalDraw, this, args)
    }
    const windowMs = 4000
    try {
      await new Promise<void>(resolve => {
        let previous = 0
        const start = performance.now()
        const capture = (now: number) => {
          if (previous) intervals.push(now - previous)
          previous = now
          if (now - start < windowMs) requestAnimationFrame(capture)
          else resolve()
        }
        requestAnimationFrame(capture)
      })
    } finally {
      CanvasRenderingContext2D.prototype.setTransform = originalTransform
      CanvasRenderingContext2D.prototype.drawImage = originalDraw
    }
    function timing(samples: number[]) {
      samples.sort((a, b) => a - b)
      const percentile = (n: number) => Number(samples[Math.max(0, Math.ceil(samples.length * n) - 1)]?.toFixed(2))
      return { count: samples.length, p50Ms: percentile(.5), p95Ms: percentile(.95) }
    }
    const memory = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory
    const probe = identifyAdapter ? document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true }) : null
    const details = probe?.getExtension('WEBGL_debug_renderer_info')
    const adapter = details ? String(probe!.getParameter(details.UNMASKED_RENDERER_WEBGL)) : null
    probe?.getExtension('WEBGL_lose_context')?.loseContext()
    return {
      adapter, renderer: world.dataset.renderer, terrain: world.dataset.terrainRenderer, reason: world.dataset.rendererReason,
      visible: document.visibilityState, windowMs, browser: timing(intervals),
      paints: timing(worldFrames.slice(1).map((time, i) => time - worldFrames[i])), calls,
      heapMiB: memory ? Math.round(memory.usedJSHeapSize / 1024 ** 2) : null,
      renderCost: world.dataset.paintCost ? JSON.parse(world.dataset.paintCost) as number[] : null,
      terrainBuildMs: world.dataset.terrainBuildMs ? Number(world.dataset.terrainBuildMs) : null,
    }
  }, profiling)
  if (!session) return sample
  try {
    const { profile } = await session.send('Profiler.stop')
    const labels = new Map(profile.nodes.map(node => [node.id, node.callFrame.functionName]))
    const durations = new Map<string, number>()
    profile.samples?.forEach((id, i) => {
      const label = labels.get(id) || '(anonymous)'
      durations.set(label, (durations.get(label) ?? 0) + (profile.timeDeltas?.[i] ?? 0))
    })
    const { metrics } = await session.send('Performance.getMetrics')
    return { ...sample, profileTopMs: [...durations.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8)
      .map(([label, duration]) => [label, Math.round(duration / 1000)]),
    gcSampleMs: Math.round((durations.get('(garbage collector)') ?? 0) / 1000),
    lifetimeLayoutCount: metrics.find(metric => metric.name === 'LayoutCount')?.value }
  } finally {
    await session.detach()
  }
}
