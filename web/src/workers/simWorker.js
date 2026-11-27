// Web Worker: runs one chunk of the simulation off the main thread.
// In:  { type: 'run', draws, ticket, seed }
// Out: { type: 'progress', done } every PROGRESS_EVERY draws, then { type: 'done', counts }
import { simulateChunk } from '../lib/sim.js'

self.onmessage = (event) => {
  const { type, draws, ticket, seed } = event.data
  if (type !== 'run') return
  const counts = simulateChunk(draws, ticket, seed, (done) => self.postMessage({ type: 'progress', done }))
  self.postMessage({ type: 'done', counts })
}
