// Browser side of the live demo: sequential run in 1 worker, then the parallel run in N.
// Both happen in workers so the page never freezes and the comparison is fair (PRD).
import { WARMUP_DRAWS } from './lotto.js'
import { combine, makeTasks } from './sim.js'

const spawnWorker = () => new Worker(new URL('../workers/simWorker.js', import.meta.url), { type: 'module' })

/** Run one task on a worker. Resolves with its match counts. */
function runOn(worker, task, onProgress) {
  return new Promise((resolve, reject) => {
    worker.onmessage = ({ data }) => {
      if (data.type === 'progress') onProgress?.(data.done)
      else if (data.type === 'done') resolve(data.counts)
    }
    worker.onerror = (e) => reject(e.error || new Error(e.message || 'worker failed'))
    worker.onmessageerror = () => reject(new Error('worker message could not be read'))
    worker.postMessage({ type: 'run', ...task })
  })
}

const NEVER = new Promise(() => {}) // a cancelled run never settles, so nothing updates afterwards

/**
 * Start a run. onPhase('sequential' | 'parallel'); onProgress(barIndex, fraction), where
 * bar 0 is the sequential run and bars 1..N are the workers.
 * Returns { done: Promise<{ seq, par }>, cancel() }. Each result is { counts, ms }.
 * Every worker is terminated when the run finishes, fails or is cancelled.
 */
export function startRun({ draws, workers, ticket, onPhase, onProgress }) {
  const live = new Set()
  let cancelled = false

  const spawn = () => {
    const w = spawnWorker()
    live.add(w)
    return w
  }
  const stopAll = () => {
    live.forEach((w) => w.terminate())
    live.clear()
  }
  // After every await: if the run was cancelled meanwhile, stop here for good.
  const step = async (promise) => {
    const value = await promise
    if (cancelled) await NEVER
    return value
  }
  const progress = (bar, fraction) => {
    if (!cancelled) onProgress(bar, fraction)
  }
  const warmUp = (w) => runOn(w, { draws: WARMUP_DRAWS, ticket, seed: 0 }) // untimed, like warm_up()

  const done = (async () => {
    try {
      // 1. Sequential: one worker does every draw
      onPhase('sequential')
      const solo = spawn()
      await step(warmUp(solo))
      let start = performance.now()
      const seqCounts = await step(runOn(solo, { draws, ticket, seed: 0 }, (d) => progress(0, d / draws)))
      const seqMs = performance.now() - start
      stopAll()

      // 2. Parallel: one chunk per worker, then combine
      onPhase('parallel')
      const tasks = makeTasks(draws, ticket, workers)
      const pool = tasks.map(spawn)
      await step(Promise.all(pool.map(warmUp)))
      start = performance.now()
      const results = await step(Promise.all(pool.map((w, i) => runOn(w, tasks[i], (d) => progress(i + 1, d / tasks[i].draws)))))
      const parMs = performance.now() - start

      return { seq: { counts: seqCounts, ms: seqMs }, par: { counts: combine(results), ms: parMs } }
    } finally {
      stopAll() // also on errors: no worker is left running
    }
  })()

  const cancel = () => {
    cancelled = true
    stopAll()
  }
  return { done, cancel }
}
