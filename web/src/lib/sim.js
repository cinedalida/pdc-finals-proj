// Simulation core for the live demo. Mirrors python-app/lotto_simulator.py:
// make_tasks → simulate_draws (one chunk per worker, own seed) → combine.
// Plain JS with no browser APIs, so the Web Worker and the Node checks share it.
import { MAX_NUMBER, PICK, PROGRESS_EVERY } from './lotto.js'

/** Seeded 32-bit PRNG (mulberry32). Same seed → same stream. Returns floats in [0, 1). */
export function mulberry32(seed) {
  let a = seed >>> 0
  return function next() {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Simulate `draws` lotto draws for one ticket and count how many matched 0..6 numbers.
 * Each draw is 6 unique numbers from 1..58 (partial Fisher–Yates over a reused pool).
 * Calls onProgress(drawsDone) every `every` draws and at the end.
 */
export function simulateChunk(draws, ticket, seed, onProgress, every = PROGRESS_EVERY) {
  const rand = mulberry32(seed)
  const pool = new Uint8Array(MAX_NUMBER)
  for (let i = 0; i < MAX_NUMBER; i++) pool[i] = i + 1
  const onTicket = new Uint8Array(MAX_NUMBER + 1)
  for (const n of ticket) onTicket[n] = 1
  const counts = new Array(PICK + 1).fill(0)

  for (let d = 1; d <= draws; d++) {
    let matches = 0
    for (let i = 0; i < PICK; i++) {
      const j = i + Math.floor(rand() * (MAX_NUMBER - i))
      const x = pool[j]
      pool[j] = pool[i]
      pool[i] = x
      matches += onTicket[x]
    }
    counts[matches]++
    if (onProgress && (d % every === 0 || d === draws)) onProgress(d)
  }
  return counts
}

/** Split the draws evenly into one task per worker, each with its own seed (1..N). */
export function makeTasks(totalDraws, ticket, workers) {
  const chunk = Math.floor(totalDraws / workers)
  return Array.from({ length: workers }, (_, i) => ({
    draws: chunk + (i === workers - 1 ? totalDraws % workers : 0), // last worker takes the leftover
    ticket,
    seed: i + 1,
  }))
}

/** Add up the match counts returned by all workers. */
export function combine(results) {
  return results[0].map((_, k) => results.reduce((sum, counts) => sum + counts[k], 0))
}

export const speedup = (sequentialTime, parallelTime) => sequentialTime / parallelTime
export const efficiency = (speedupValue, workers) => speedupValue / workers

/** Karp–Flatt metric: the experimentally estimated serial fraction e = (1/S − 1/p) / (1 − 1/p). */
export function karpFlatt(speedupValue, workers) {
  return (1 / speedupValue - 1 / workers) / (1 - 1 / workers)
}
