import { useEffect, useRef, useState } from 'react'
import Header from './Header.jsx'
import bench from '../data/benchmark.json'
import {
  COURSE,
  FALLBACK_CORES,
  KF_HIGH_WORKERS,
  KF_LOW_WORKERS,
  ODDS_MIN_SHOWN,
  DEFAULT_SIM_DRAWS,
  MAX_NUMBER,
  MAX_WORKERS,
  MIN_NUMBER,
  NEAR_IDEAL_EFFICIENCY,
  ODDS_THREE_PLUS,
  PICK,
  SIM_DRAW_CHOICES,
  SMALL_WIN_MIN,
  TEAM,
  TOTAL_COMBOS,
  WORKER_CHOICES,
  formatNumber,
  formatOdds,
  theoreticalOdds,
} from '../lib/lotto.js'
import { efficiency, karpFlatt, speedup } from '../lib/sim.js'
import { startRun } from '../lib/runSim.js'
import '../styles/how.css'

const display = 'var(--lc-font-display)'
const mono = 'var(--lc-font-mono)'
const ink = 'var(--lc-reality-ink)'
const muted = 'var(--lc-ink-muted)'
const body = '#3a4668'

const card = { background: 'var(--lc-white)', borderRadius: 20, boxShadow: '0 10px 30px rgba(0,30,90,.08)', display: 'flex', flexDirection: 'column' }
const h2 = (size) => ({ margin: 0, fontFamily: display, fontWeight: 400, fontSize: `clamp(22px, 6.5vw, ${size}px)`, color: 'var(--lc-blue)' })
// Card padding and chart gap: the mockup values on desktop, smaller on phones.
const PAD = 'clamp(20px, 5vw, 40px)'
const PAD_SM = 'clamp(20px, 5vw, 36px)'
const CHART_GAP = 'clamp(8px, 2.5vw, 28px)'
const selectStyle = { minHeight: 44, padding: '0 12px', borderRadius: 10, border: '2px solid var(--lc-line)', fontFamily: 'var(--lc-font-body)', fontSize: 15 }
const fieldLabel = { display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13, fontWeight: 600, color: muted }
const statCard = (bg) => ({ padding: 18, borderRadius: 14, background: bg })
const statLabel = { fontSize: 13, fontWeight: 600, color: muted }
const statValue = (color) => ({ fontFamily: display, fontSize: 'clamp(24px, 7.5vw, 36px)', color })

const PIPELINE = [
  ['Split', '#eef2fc', 'var(--lc-blue)', 'var(--lc-white)', 'The total draws are divided into one chunk per worker. Each chunk gets its own random seed. Leftover draws go to the last worker.'],
  ['Simulate', '#fdeef0', 'var(--lc-red)', 'var(--lc-white)', `Every worker draws ${PICK} unique numbers from ${MIN_NUMBER}–${MAX_NUMBER}, again and again, and counts how many match your ticket (0 to ${PICK}).`],
  ['Combine', '#fff8d6', 'var(--lc-yellow)', 'var(--lc-blue)', 'The main process adds up the match counts from every worker into one final result.'],
  ['Compare', '#e6f6ed', 'var(--lc-green-text)', 'var(--lc-white)', 'Simulated odds are checked against the real odds, and the sequential time against the parallel time.'],
]

// ---------------- Python benchmark (from data/benchmark.json) ----------------
const timingRows = bench.timing.rows
const maxTime = Math.max(...timingRows.map((r) => r.time))
const TIMING_COLORS = [ink, 'var(--lc-blue)', '#b8c2dc']
const parallelRow = timingRows.find((r) => r.method === 'Parallel')
const CHART_PX_PER_X = 15 // drawing scale only (not a shown number): 15 px per 1× of speedup, as in the mockup
const byWorkers = (w) => bench.scaling.find((r) => r.workers === w)
// Karp–Flatt note: low range vs high worker count (README); the worker counts live in lotto.js
const kfLow = KF_LOW_WORKERS.map((w) => karpFlatt(byWorkers(w).speedup, w))
const kfHigh = karpFlatt(byWorkers(KF_HIGH_WORKERS).speedup, KF_HIGH_WORKERS)
const ODDS_ROWS = Array.from({ length: PICK - ODDS_MIN_SHOWN + 1 }, (_, i) => ODDS_MIN_SHOWN + i).map((k) => ({ k, hits: bench.odds.hits[k] }))

/** The device's logical core count, or null when the browser doesn't say. */
function deviceCores() {
  return (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || null
}

// How it works page from HowItWorks.dc.html, with a real Web Worker live run.
export default function HowItWorks({ go, ticket }) {
  const cores = deviceCores()
  const cap = Math.min(cores ?? FALLBACK_CORES, MAX_WORKERS)
  const workerOptions = [...new Set([...WORKER_CHOICES.filter((n) => n <= cap), cap])].sort((a, b) => a - b)

  const [draws, setDraws] = useState(DEFAULT_SIM_DRAWS)
  const [workers, setWorkers] = useState(cap)
  const [phase, setPhase] = useState('idle') // idle | sequential | parallel | done | error
  const [progress, setProgress] = useState(() => new Array(cap + 1).fill(0))
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const run = useRef(null)
  const prog = useRef([])
  const frame = useRef(0)

  // Leaving the page stops the workers.
  useEffect(
    () => () => {
      run.current?.cancel()
      cancelAnimationFrame(frame.current)
    },
    [],
  )

  const running = phase === 'sequential' || phase === 'parallel'
  const barCount = (result?.workers ?? workers) + 1

  const pickWorkers = (n) => {
    setWorkers(n)
    setProgress(new Array(n + 1).fill(0))
    setResult(null)
    setPhase('idle')
  }
  const pickDraws = (n) => {
    setDraws(n)
    setProgress(new Array(workers + 1).fill(0))
    setResult(null)
    setPhase('idle')
  }

  const start = () => {
    if (running) return
    const n = workers
    const d = draws
    prog.current = new Array(n + 1).fill(0)
    setProgress([...prog.current])
    setResult(null)
    setError('')
    run.current = startRun({
      draws: d,
      workers: n,
      ticket,
      onPhase: setPhase,
      onProgress: (i, fraction) => {
        prog.current[i] = fraction
        // batch progress messages into one render per frame
        if (!frame.current)
          frame.current = requestAnimationFrame(() => {
            frame.current = 0
            setProgress([...prog.current])
          })
      },
    })
    run.current.done
      .then((r) => {
        cancelAnimationFrame(frame.current)
        frame.current = 0
        setProgress(new Array(n + 1).fill(1))
        setResult({ ...r, draws: d, workers: n, ticket })
        setPhase('done')
      })
      .catch((err) => {
        setError(err?.message || String(err))
        setPhase('error')
      })
  }

  const s = result && speedup(result.seq.ms, result.par.ms)
  let status = `Ready. Press Run to compare 1 worker against ${workers}.`
  if (phase === 'sequential') status = `Sequential: 1 worker doing all ${formatNumber(draws)} draws...`
  else if (phase === 'parallel') status = `Parallel: ${workers} workers, ${formatNumber(Math.floor(draws / workers))} draws each...`
  else if (phase === 'done')
    status = Number(s.toFixed(1)) >= 1 ? `Done. Parallel finished about ${s.toFixed(1)}× faster.` : `Done. On this device, parallel was not faster this time (${s.toFixed(2)}×).`
  else if (phase === 'error') status = `The live run failed: ${error}`

  const smallHits = result ? result.par.counts.slice(SMALL_WIN_MIN).reduce((a, b) => a + b, 0) : 0

  return (
    <div style={{ fontFamily: 'var(--lc-font-body)', color: ink, background: '#f4f6fb', minHeight: '100vh', overflowX: 'clip' }}>
      <Header play onBack={() => go('landing')} />

      <section style={{ background: 'var(--lc-blue)', color: 'var(--lc-white)', padding: '72px 5vw 88px' }}>
        <div style={{ maxWidth: 1120, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ fontWeight: 800, letterSpacing: 3, fontSize: 14, color: 'var(--lc-yellow)' }}>BEHIND THE BET · PARALLEL COMPUTING</div>
          <h1 tabIndex={-1} style={{ margin: 0, fontFamily: display, fontWeight: 400, fontSize: 'clamp(34px, 5vw, 68px)', lineHeight: 1.05 }}>
            How LuckCheck works
          </h1>
          <p style={{ margin: 0, maxWidth: 760, fontSize: 19, lineHeight: 1.6, color: '#dfe6fb' }}>
            To prove how bad your odds are, we simulate millions of {PICK}/{MAX_NUMBER} draws. One processor doing that alone is slow, so we split
            the work across many workers that run at the same time, then compare the two approaches.
          </p>
        </div>
      </section>

      <main
        data-screen="How it works"
        style={{ maxWidth: 1120, margin: '-48px auto 0', padding: '0 5vw 96px', display: 'flex', flexDirection: 'column', gap: 56 }}
      >
        {/* 1. Pipeline */}
        <section style={{ ...card, padding: PAD, gap: 28 }}>
          <h2 style={h2(30)}>1. The pipeline</h2>
          <div className="lc-cols-4" style={{ display: 'grid', gap: 20 }}>
            {PIPELINE.map(([title, bg, dot, dotInk, text], i) => (
              <div key={title} style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 22, borderRadius: 16, background: bg }}>
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: '50%',
                    background: dot,
                    color: dotInk,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: display,
                    fontSize: 20,
                  }}
                >
                  {i + 1}
                </div>
                <div style={{ fontWeight: 800, fontSize: 18 }}>{title}</div>
                <div style={{ fontSize: 14, lineHeight: 1.55, color: body }}>{text}</div>
              </div>
            ))}
          </div>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 24,
              alignItems: 'center',
              padding: '20px 24px',
              borderRadius: 14,
              background: ink,
              color: 'var(--lc-white)',
            }}
          >
            <div style={{ fontFamily: mono, fontSize: 17 }}>
              P(exactly k) = C({PICK},k) × C({MAX_NUMBER - PICK}, {PICK}−k) / C({MAX_NUMBER},{PICK})
            </div>
            <div style={{ fontSize: 14, color: 'var(--lc-ink-soft)' }}>
              C({MAX_NUMBER},{PICK}) = {formatNumber(TOTAL_COMBOS)} possible tickets
            </div>
          </div>
        </section>

        {/* 2. Live run */}
        <section style={{ ...card, padding: PAD, gap: 24 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16 }}>
            <div style={{ flex: '1 1 320px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <h2 style={h2(30)}>2. Watch it run</h2>
              <div style={{ fontSize: 15, color: muted }}>Runs in your browser with Web Workers, one per CPU core.</div>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-end' }}>
              <label style={fieldLabel}>
                Draws
                <select style={selectStyle} value={draws} disabled={running} onChange={(e) => pickDraws(Number(e.target.value))}>
                  {SIM_DRAW_CHOICES.map((n) => (
                    <option key={n} value={n}>
                      {formatNumber(n)}
                    </option>
                  ))}
                </select>
              </label>
              <label style={fieldLabel}>
                Workers{cores ? ` (your device: ${cores})` : ''}
                <select style={selectStyle} value={workers} disabled={running} onChange={(e) => pickWorkers(Number(e.target.value))}>
                  {workerOptions.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                onClick={start}
                disabled={running}
                style={{
                  minHeight: 48,
                  minWidth: 172, // fits "RUNNING..." so the controls keep their size while running
                  padding: '0 28px',
                  borderRadius: 999,
                  border: 'none',
                  background: 'var(--lc-red)',
                  color: 'var(--lc-white)',
                  fontFamily: display,
                  fontSize: 18,
                  cursor: running ? 'wait' : 'pointer',
                }}
              >
                {running ? 'RUNNING...' : 'RUN'}
              </button>
            </div>
          </div>
          <div style={{ fontWeight: 600, fontSize: 15 }} aria-live="polite">
            {status}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {Array.from({ length: barCount }, (_, i) => {
              const p = progress[i] ?? 0
              return (
                <div key={i} data-bar={i} style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div style={{ width: 100, fontSize: 14, fontWeight: 600 }}>{i === 0 ? 'Sequential' : `Worker ${i}`}</div>
                  <div
                    role="progressbar"
                    aria-label={i === 0 ? 'Sequential' : `Worker ${i}`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(p * 100)}
                    style={{ flex: 1, height: 16, borderRadius: 999, background: '#e4e9f5', overflow: 'hidden' }}
                  >
                    <div
                      style={{
                        height: '100%',
                        borderRadius: 999,
                        width: `${(p * 100).toFixed(1)}%`,
                        background: i === 0 ? ink : i % 2 ? 'var(--lc-blue)' : 'var(--lc-red)',
                      }}
                    />
                  </div>
                  <div style={{ width: 48, textAlign: 'right', fontFamily: mono, fontSize: 13 }}>{Math.round(p * 100)}%</div>
                </div>
              )
            })}
          </div>

          {result && (
            <div data-live-result style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="lc-cols-4" style={{ display: 'grid', gap: 14 }}>
                <div style={statCard('#eef2fc')}>
                  <div style={statLabel}>SEQUENTIAL (1)</div>
                  <div style={statValue(ink)}>{(result.seq.ms / 1000).toFixed(3)} s</div>
                </div>
                <div style={statCard('#eef2fc')}>
                  <div style={statLabel}>PARALLEL ({result.workers})</div>
                  <div style={statValue('var(--lc-blue)')}>{(result.par.ms / 1000).toFixed(3)} s</div>
                </div>
                <div style={statCard('#fff8d6')}>
                  <div style={statLabel}>SPEEDUP</div>
                  <div style={statValue('var(--lc-blue)')}>{s.toFixed(2)}×</div>
                </div>
                <div style={statCard('#e6f6ed')}>
                  <div style={statLabel}>EFFICIENCY</div>
                  <div style={statValue('var(--lc-green-text)')}>{Math.round(efficiency(s, result.workers) * 100)}%</div>
                </div>
              </div>
              <div style={{ fontSize: 13, lineHeight: 1.5, color: muted }}>
                Your device · {formatNumber(result.draws)} draws of ticket {result.ticket.join(' · ')}. Both runs counted every draw (
                {formatNumber(result.seq.counts.reduce((a, b) => a + b, 0))} and {formatNumber(result.par.counts.reduce((a, b) => a + b, 0))}).{' '}
                {SMALL_WIN_MIN}+ matches came up {formatNumber(smallHits)} times
                {smallHits ? ` (1 in ${formatNumber(Math.round(result.draws / smallHits))})` : ''}; the real odds are 1 in {ODDS_THREE_PLUS}.
              </div>
            </div>
          )}
        </section>

        {/* 3 + 4 */}
        <section className="lc-cols-2" style={{ display: 'grid', gap: 24 }}>
          <div style={{ ...card, padding: PAD_SM, gap: 22 }}>
            <h2 style={h2(26)}>3. Time comparison</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {timingRows.map((r, i) => (
                <div key={r.method} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, fontWeight: 600 }}>
                    <span>
                      {r.label} ({r.workers})
                    </span>
                    <span>{r.time.toFixed(2)} s</span>
                  </div>
                  <div style={{ height: 26, width: `${Math.round((r.time / maxTime) * 100)}%`, borderRadius: 8, background: TIMING_COLORS[i] }} />
                </div>
              ))}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 14 }}>
              <div style={statCard('#fff8d6')}>
                <div style={statLabel}>SPEEDUP</div>
                <div style={statValue('var(--lc-blue)')}>{parallelRow.speedup.toFixed(2)}×</div>
              </div>
              <div style={statCard('#e6f6ed')}>
                <div style={statLabel}>EFFICIENCY</div>
                <div style={statValue('var(--lc-green-text)')}>{parallelRow.efficiency}%</div>
              </div>
            </div>
            <div style={{ fontSize: 13, lineHeight: 1.5, color: muted }}>
              Speedup = sequential time ÷ parallel time. Efficiency = speedup ÷ workers. Threads don&apos;t help because Python&apos;s Global
              Interpreter Lock lets only one thread run Python code at a time.
            </div>
          </div>

          <div style={{ ...card, padding: PAD_SM, gap: 22 }}>
            <h2 style={h2(26)}>4. Odds: simulated vs real</h2>
            {/* scrolls sideways on narrow phones instead of being cut off */}
            <div style={{ overflowX: 'auto' }} tabIndex={0} role="region" aria-label="Odds table">
            <table className="lc-tbl" style={{ borderCollapse: 'collapse', width: '100%', fontSize: 15 }}>
              <thead>
                <tr>
                  <th scope="col">Matches</th>
                  <th scope="col">Times hit</th>
                  <th scope="col">Simulated</th>
                  <th scope="col">Real odds</th>
                </tr>
              </thead>
              <tbody>
                {ODDS_ROWS.map(({ k, hits }) => {
                  const jackpot = k === PICK
                  const hot = jackpot ? { fontWeight: 800, color: 'var(--lc-red)' } : undefined
                  return (
                    <tr key={k}>
                      <td style={{ fontWeight: 800, ...hot }}>{k}</td>
                      <td>{formatNumber(hits)}</td>
                      <td>{hits ? formatOdds(bench.odds.draws / hits) : 'never hit'}</td>
                      <td style={hot}>{formatOdds(theoreticalOdds(k))}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            </div>
            <div style={{ fontSize: 13, lineHeight: 1.5, color: muted }}>
              From {formatNumber(bench.odds.draws)} simulated draws of ticket {bench.odds.ticket.join(' · ')}. The more draws we run, the closer the
              simulated odds get to the real ones.
            </div>
          </div>
        </section>

        {/* 5. Scaling */}
        <section style={{ ...card, padding: PAD, gap: 28 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <h2 style={h2(30)}>5. Scaling: more workers, more speed?</h2>
            <div style={{ fontSize: 15, color: muted }}>
              Official benchmark from our Python code (multiprocessing), {formatNumber(bench.timing.draws)} draws, fastest of {bench.timing.repeats} runs.
            </div>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 40, alignItems: 'flex-end' }}>
            <div style={{ flex: '1 1 480px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div
                role="img"
                aria-label={`Speedup by workers: ${bench.scaling.map((r) => `${r.workers} workers ${r.speedup.toFixed(2)}×`).join(', ')}`}
                style={{ display: 'flex', alignItems: 'flex-end', gap: CHART_GAP, height: 260, padding: '0 12px', borderBottom: `2px solid ${ink}` }}
              >
                {bench.scaling.map((r) => (
                  <div key={r.workers} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                    <div style={{ fontFamily: mono, fontSize: 13 }}>{r.speedup.toFixed(2)}×</div>
                    <div style={{ position: 'relative', width: '100%', height: r.workers * CHART_PX_PER_X }}>
                      <div style={{ position: 'absolute', inset: 0, border: '2px dashed #b8c2dc', borderBottom: 'none', borderRadius: '6px 6px 0 0' }} />
                      <div
                        style={{
                          position: 'absolute',
                          left: 0,
                          right: 0,
                          bottom: 0,
                          height: Math.round(r.speedup * CHART_PX_PER_X),
                          background: r.efficiency / 100 >= NEAR_IDEAL_EFFICIENCY ? 'var(--lc-blue)' : 'var(--lc-red)',
                          borderRadius: '6px 6px 0 0',
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', gap: CHART_GAP, padding: '0 12px', fontSize: 14, fontWeight: 600, textAlign: 'center' }}>
                {bench.scaling.map((r) => (
                  <div key={r.workers} style={{ flex: 1 }}>
                    {r.workers}
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, fontSize: 13, color: muted }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ width: 14, height: 14, borderRadius: 3, background: 'var(--lc-blue)' }} />
                  Actual speedup (near ideal)
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ width: 14, height: 14, borderRadius: 3, background: 'var(--lc-red)' }} />
                  Actual speedup (falling behind)
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ width: 14, height: 14, borderRadius: 3, border: '2px dashed #b8c2dc' }} />
                  Ideal (= number of workers)
                </span>
              </div>
            </div>
            <div style={{ flex: '1 1 340px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ fontWeight: 800, fontSize: 17 }}>Why it stops scaling perfectly</div>
              {[
                ['var(--lc-red)', `Only ${bench.machine.performanceCores} fast cores. Past that, workers land on slower efficiency cores or share a core.`],
                ['var(--lc-yellow)', 'The laptop lowers its clock speed when every core is busy.'],
                ['var(--lc-green)', `Starting workers and combining results is a fixed cost in a ${Math.round(byWorkers(KF_HIGH_WORKERS).time)}-second run.`],
              ].map(([dot, text]) => (
                <div key={dot} style={{ display: 'flex', gap: 12, fontSize: 14, lineHeight: 1.55 }}>
                  <span style={{ flex: 'none', width: 10, height: 10, marginTop: 7, borderRadius: '50%', background: dot }} />
                  {text}
                </div>
              ))}
              <div style={{ padding: 16, borderRadius: 12, background: '#eef2fc', fontSize: 14, lineHeight: 1.55 }}>
                Karp–Flatt: the serial share rises from about {Math.floor(Math.min(...kfLow) * 100)}–{Math.ceil(Math.max(...kfLow) * 100)}% at {KF_LOW_WORKERS.join('–')} workers
                to about {Math.round(kfHigh * 100)}% at {KF_HIGH_WORKERS}, which points to hardware limits, not sequential code.
              </div>
            </div>
          </div>
        </section>

        <footer style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 16, fontSize: 13, lineHeight: 1.6, color: muted }}>
          <div>
            Tested on an {bench.machine.cpu} laptop, Python {bench.machine.python}.
            <br />
            Browser results vary by device. The Python numbers are the official measurement.
          </div>
          <div style={{ textAlign: 'right' }}>
            {COURSE}
            <br />
            {TEAM.join(' · ')}
          </div>
        </footer>
      </main>
    </div>
  )
}
