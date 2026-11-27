// Asserts web/src/lib/lotto.js against the PRD "Key numbers" table.
// Run: npm run check:numbers
import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as L from '../src/lib/lotto.js'
import * as S from '../src/lib/sim.js'

const bench = JSON.parse(fs.readFileSync(new URL('../src/data/benchmark.json', import.meta.url), 'utf8'))

const checks = []
function check(name, fn) {
  checks.push([name, fn])
}

check('ticket price is ₱25', () => assert.equal(L.TICKET_PRICE, 25))
check('minimum jackpot is ₱75,000,000', () => assert.equal(L.JACKPOT_MIN, 75_000_000))
check('numbers 1..58, 6 per ticket, 18+', () => {
  assert.equal(L.MIN_NUMBER, 1)
  assert.equal(L.MAX_NUMBER, 58)
  assert.equal(L.PICK, 6)
  assert.equal(L.MIN_AGE, 18)
})
check('landing hero balls are valid lotto numbers', () => {
  assert.deepEqual(L.HERO_BALL_NUMBERS, [7, 21, 42, 14, 58, 35])
  assert.ok(L.HERO_BALL_NUMBERS.every((n) => n >= L.MIN_NUMBER && n <= L.MAX_NUMBER))
})
check('C(58,6) = 40,475,358', () => assert.equal(L.TOTAL_COMBOS, 40_475_358))
check('jackpot odds 1 in 40,475,358', () => assert.equal(Math.round(L.theoreticalOdds(6)), 40_475_358))
check('expected spend ₱1,011,883,950', () => {
  assert.equal(L.EXPECTED_SPEND, 1_011_883_950)
  assert.equal(L.formatPeso(L.EXPECTED_SPEND), '₱1,011,883,950')
  assert.equal(L.formatPesoWords(L.EXPECTED_SPEND), '₱1.01 billion')
  assert.equal(L.formatPesoWords(L.JACKPOT_MIN), '₱75 million')
})
check('156 draws a year (3 a week)', () => assert.equal(L.DRAWS_PER_YEAR, 156))
check('≈ 259,000 years, 1 ticket per draw', () => assert.equal(L.YEARS_EVERY_DRAW, 259_000))
check('≈ 110,900 years, 1 ticket a day', () => assert.equal(L.YEARS_EVERY_DAY, 110_900))
check('ways for 3..6 matches = 442,000 / 19,890 / 312 / 1', () => {
  assert.deepEqual([3, 4, 5, 6].map(L.waysExactly), [442_000, 19_890, 312, 1])
})
check('3+ matches ≈ 1 in 88', () => {
  assert.equal(L.SMALL_WIN_MIN, 3)
  assert.equal(L.ODDS_THREE_PLUS, 88)
})
check('game flow constants: 1,000 tries, 450 ms reveal, 3 draws a week', () => {
  assert.equal(L.BULK_TRIES, 1_000)
  assert.equal(L.REVEAL_MS, 450)
  assert.equal(L.DRAWS_PER_WEEK, 3)
  assert.equal(L.formatPeso(12 * L.TICKET_PRICE), '₱300')
})
check('odds table k=3..6 (1 in 92 / 2,035 / 129,729 / 40,475,358)', () => {
  assert.deepEqual(
    [3, 4, 5, 6].map((k) => L.formatOdds(L.theoreticalOdds(k))),
    ['1 in 92', '1 in 2,035', '1 in 129,729', '1 in 40,475,358'],
  )
})
check('probabilities for k=0..6 sum to 1', () => {
  const total = [0, 1, 2, 3, 4, 5, 6].reduce((s, k) => s + L.probExactly(k), 0)
  assert.ok(Math.abs(total - 1) < 1e-12, `sum = ${total}`)
})
check('tries left after 12 tries = 40,475,346', () => assert.equal(L.triesLeftOnAverage(12), 40_475_346))
check('drawSix gives 6 unique sorted numbers in 1..58 (10,000 draws)', () => {
  for (let i = 0; i < 10_000; i++) {
    const d = L.drawSix()
    assert.equal(d.length, 6)
    assert.equal(new Set(d).size, 6)
    d.forEach((n, j) => {
      assert.ok(Number.isInteger(n) && n >= 1 && n <= 58, `out of range: ${n}`)
      if (j) assert.ok(d[j - 1] < n, 'not sorted')
    })
  }
})
check('drawSix is roughly uniform (each number ≈ 6/58 of 58,000 draws)', () => {
  const draws = 58_000
  const seen = new Array(59).fill(0)
  for (let i = 0; i < draws; i++) for (const n of L.drawSix()) seen[n]++
  const expected = (draws * 6) / 58 // 6,000
  for (let n = 1; n <= 58; n++) assert.ok(Math.abs(seen[n] - expected) < 450, `number ${n}: ${seen[n]}`)
})
check('drawSix uses crypto.getRandomValues (not Math.random)', () => {
  const real = globalThis.crypto.getRandomValues.bind(globalThis.crypto)
  const realRandom = Math.random
  let cryptoCalls = 0
  let mathCalls = 0
  globalThis.crypto.getRandomValues = (buf) => (cryptoCalls++, real(buf))
  Math.random = () => (mathCalls++, realRandom())
  try {
    L.drawSix()
  } finally {
    globalThis.crypto.getRandomValues = real
    Math.random = realRandom
  }
  assert.ok(cryptoCalls >= 6, `crypto calls: ${cryptoCalls}`)
  assert.equal(mathCalls, 0)
})
check('countMatches', () => {
  assert.equal(L.countMatches([3, 14, 19, 40, 42, 55], [7, 14, 21, 28, 35, 42]), 2)
  assert.equal(L.countMatches([7, 14, 21, 28, 35, 42], [7, 14, 21, 28, 35, 42]), 6)
})

// ---------------- Python benchmark (benchmark.json vs README / scaling_results.csv) ----------------
check('benchmark: 4.56× at 8 workers (9.47 s → 2.08 s), 57% efficiency', () => {
  const [seq, par, thr] = bench.timing.rows
  assert.deepEqual([seq.time, par.time, thr.time], [9.47, 2.08, 9.55])
  assert.equal(par.workers, 8)
  assert.equal(par.speedup, 4.56)
  assert.equal(par.efficiency, 57)
  assert.equal(bench.timing.draws, 5_000_000)
  assert.equal(bench.timing.repeats, 3)
})
check('benchmark: scaling matches scaling_results.csv (5.36× at 16)', () => {
  const csv = fs.readFileSync(new URL('../../python-app/scaling_results.csv', import.meta.url), 'utf8').trim().split(/\r?\n/).slice(1)
  const rows = csv.map((l) => l.split(',').map(Number))
  assert.deepEqual(
    bench.scaling.map((r) => [r.workers, r.time, r.speedup, r.efficiency]),
    rows,
  )
  assert.equal(bench.scaling.at(-1).speedup, 5.36)
})
check('benchmark: 20,000,000-draw odds hits from README', () => {
  assert.equal(bench.odds.draws, 20_000_000)
  assert.deepEqual(bench.odds.hits, { 3: 218702, 4: 9919, 5: 162, 6: 1 })
  assert.deepEqual(
    [3, 4, 5, 6].map((k) => L.formatOdds(bench.odds.draws / bench.odds.hits[k])),
    ['1 in 91', '1 in 2,016', '1 in 123,457', '1 in 20,000,000'],
  )
})
check('Karp–Flatt: ~1.5% at 2, ~3.0% at 4, ~10.6% at 8 workers (shown as 1–3% and 11%)', () => {
  const kf = (w) => S.karpFlatt(bench.scaling.find((r) => r.workers === w).speedup, w)
  const low = L.KF_LOW_WORKERS.map(kf)
  assert.equal(Math.floor(Math.min(...low) * 100), 1)
  assert.equal(Math.ceil(Math.max(...low) * 100), 3)
  assert.equal(Math.round(kf(L.KF_HIGH_WORKERS) * 100), 11)
})

// ---------------- Simulation core (mirrors lotto_simulator.py) ----------------
check('makeTasks: equal chunks, seeds 1..N, last worker takes the leftover', () => {
  assert.deepEqual(
    S.makeTasks(10, [1, 2, 3, 4, 5, 6], 3).map((t) => [t.draws, t.seed]),
    [[3, 1], [3, 2], [4, 3]],
  )
  const tasks = S.makeTasks(5_000_000, L.DEFAULT_TICKET, 16)
  assert.equal(tasks.reduce((a, t) => a + t.draws, 0), 5_000_000)
})
check('combine adds counts element-wise', () => {
  assert.deepEqual(S.combine([[1, 2, 3, 0, 0, 0, 0], [4, 5, 6, 1, 0, 0, 0]]), [5, 7, 9, 1, 0, 0, 0])
})
check('mulberry32 is deterministic per seed and in [0, 1)', () => {
  const a = S.mulberry32(7), b = S.mulberry32(7), c = S.mulberry32(8)
  const xs = Array.from({ length: 1000 }, a)
  assert.deepEqual(xs.slice(0, 5), Array.from({ length: 5 }, b))
  assert.notEqual(xs[0], c())
  assert.ok(xs.every((x) => x >= 0 && x < 1))
})
check('simulateChunk: counts sum to draws, progress every 50,000, odds near theory (2,000,000 draws)', () => {
  const draws = 2_000_000
  const seen = []
  const counts = S.simulateChunk(draws, L.DEFAULT_TICKET, 1, (d) => seen.push(d))
  assert.equal(counts.reduce((a, b) => a + b, 0), draws)
  assert.equal(seen.length, draws / L.PROGRESS_EVERY)
  assert.equal(seen.at(-1), draws)
  for (const k of [0, 1, 2, 3]) {
    const expected = draws * L.probExactly(k)
    const sd = Math.sqrt(expected)
    assert.ok(Math.abs(counts[k] - expected) < 6 * sd + 5, `k=${k}: ${counts[k]} vs ${expected.toFixed(0)}`)
  }
})
check('parallel split gives the same total as sequential', () => {
  const tasks = S.makeTasks(300_000, L.DEFAULT_TICKET, 4)
  const par = S.combine(tasks.map((t) => S.simulateChunk(t.draws, t.ticket, t.seed)))
  assert.equal(par.reduce((a, b) => a + b, 0), 300_000)
})
check('lose-screen roast thresholds: harsher lines from 20, 50, 100, 250, 500 tries (below 1,000)', () => {
  assert.deepEqual(L.LATER_ROAST_TRIES, [20, 50, 100, 250, 500])
  assert.ok(L.LATER_ROAST_TRIES.every((t, i, a) => t > 12 && t < L.BULK_TRIES && (i === 0 || t > a[i - 1])))
})
check('live demo constants', () => {
  assert.equal(L.FALLBACK_CORES, 4)
  assert.deepEqual(L.KF_LOW_WORKERS, [2, 4])
  assert.equal(L.KF_HIGH_WORKERS, 8)
  assert.equal(L.ODDS_MIN_SHOWN, 3)
  assert.ok(L.SIM_DRAW_CHOICES.includes(L.DEFAULT_SIM_DRAWS))
  assert.deepEqual(L.WORKER_CHOICES, [1, 2, 4, 8, 16])
  assert.equal(L.MAX_WORKERS, 16)
  assert.equal(L.PROGRESS_EVERY, 50_000)
})

let failed = 0
for (const [name, fn] of checks) {
  try {
    fn()
    console.log(`  ok    ${name}`)
  } catch (err) {
    failed++
    console.log(`  FAIL  ${name}\n        ${err.message}`)
  }
}
console.log(`\n${checks.length - failed}/${checks.length} checks passed`)
process.exit(failed ? 1 : 0)
