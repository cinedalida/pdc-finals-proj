// LuckCheck numbers and lotto math.
// Every number shown in the UI comes from this file (see the PRD "Key numbers" table),
// so a price or jackpot change is a one-line edit here.

// ---------------- Game rules ----------------
export const MIN_NUMBER = 1
export const MAX_NUMBER = 58 // numbers go from 1 to 58
export const PICK = 6 // 6 numbers per ticket and per draw
export const TICKET_PRICE = 25 // ₱ per play (PCSO price since Feb 1, 2026)
export const JACKPOT_MIN = 75_000_000 // ₱ minimum 6/58 jackpot since Feb 1, 2026

export const MIN_AGE = 18 // "Must be 18+" line

/** Numbers on the floating balls on the landing page (Main.dc.html). */
export const HERO_BALL_NUMBERS = [7, 21, 42, 14, 58, 35]

// ---------------- Draw schedule ----------------
export const DRAWS_PER_WEEK = 3 // Tue, Fri, Sun
export const WEEKS_PER_YEAR = 52
export const DRAWS_PER_YEAR = DRAWS_PER_WEEK * WEEKS_PER_YEAR // 156
export const DAYS_PER_YEAR = 365

// ---------------- Game flow ----------------
export const BULK_TRIES = 1_000 // "Lose faster: try 1,000 times"
export const LATER_ROAST_TRIES = [20, 50, 100, 250, 500] // lose screen: harsher roast lines from these tries on
export const REVEAL_MS = 450 // delay between drawn balls
export const INTRO_MS = 3_800 // length of the intro sequence

// ---------------- Live parallel demo ----------------
export const DEFAULT_SIM_DRAWS = 5_000_000
export const SIM_DRAW_CHOICES = [5_000_000, 10_000_000] // "Draws" dropdown (HowItWorks.dc.html)
export const WORKER_CHOICES = [1, 2, 4, 8, 16] // "Workers" dropdown, capped at the device's cores
export const PROGRESS_EVERY = 50_000 // each worker posts progress after this many draws
export const MAX_WORKERS = 16
export const WARMUP_DRAWS = 10_000 // untimed warm-up per worker, like warm_up() in the Python app
export const DEFAULT_TICKET = [7, 14, 21, 28, 35, 42] // used when no ticket is picked
export const NEAR_IDEAL_EFFICIENCY = 0.9 // scaling chart: blue at or above, red below
export const FALLBACK_CORES = 4 // when the browser doesn't report navigator.hardwareConcurrency
export const KF_LOW_WORKERS = [2, 4] // Karp–Flatt note: "about 1–3% at 2–4 workers..."
export const KF_HIGH_WORKERS = 8 // "...to about 11% at 8"

// ---------------- About ----------------
export const COURSE = 'S-CSPE003 Parallel and Distributed Computing · BCS42'
export const TEAM = ['Dalida', 'Escander', 'Trance']

// ---------------- Math ----------------
/** Number of ways to choose k items from n (exact for the sizes used here). */
export function comb(n, k) {
  if (k < 0 || k > n) return 0
  k = Math.min(k, n - k)
  let result = 1
  for (let i = 1; i <= k; i++) result = (result * (n - k + i)) / i
  return Math.round(result)
}

/** All possible tickets: C(58, 6) = 40,475,358. */
export const TOTAL_COMBOS = comb(MAX_NUMBER, PICK)

/** Tickets that match exactly k of the 6 drawn numbers: C(6, k) × C(52, 6 − k). */
export function waysExactly(k) {
  return comb(PICK, k) * comb(MAX_NUMBER - PICK, PICK - k)
}

/** Probability of matching exactly k numbers. */
export function probExactly(k) {
  return waysExactly(k) / TOTAL_COMBOS
}

/** Real odds of matching exactly k numbers, as the X in "1 in X". */
export function theoreticalOdds(k) {
  return TOTAL_COMBOS / waysExactly(k)
}

/** Real odds of matching at least `min` numbers, as the X in "1 in X". */
export function oddsAtLeast(min) {
  let ways = 0
  for (let k = min; k <= PICK; k++) ways += waysExactly(k)
  return TOTAL_COMBOS / ways
}

/** Expected number of tries for one jackpot: 40,475,358. */
export const TRIES_PER_JACKPOT = TOTAL_COMBOS

/** Expected spend to win one jackpot: 40,475,358 × ₱25 = ₱1,011,883,950. */
export function expectedSpend(price = TICKET_PRICE) {
  return TRIES_PER_JACKPOT * price
}

/** Expected years to win, buying one ticket per draw, `ticketsPerYear` times a year. */
export function yearsToJackpot(ticketsPerYear) {
  return TRIES_PER_JACKPOT / ticketsPerYear
}

/**
 * The lose screen's "TRIES LEFT, ON AVERAGE" counter (Play.dc.html `leftText`):
 * 40,475,358 minus the tries made so far. Strictly, draws are independent, so the
 * expected wait never shrinks; the countdown is a design choice to show how little
 * a session dents the total.
 */
export function triesLeftOnAverage(tries) {
  return Math.max(0, TRIES_PER_JACKPOT - tries)
}

/** Round to the nearest multiple of `step` (e.g. 1,000). */
export function roundTo(n, step) {
  return Math.round(n / step) * step
}

// ---------------- Display values (Key numbers table) ----------------
// The rounding steps differ on purpose: each reproduces the PRD figure
// (259,457 → 259,000 to the nearest 1,000; 110,891 → 110,900 to the nearest 100).
export const EXPECTED_SPEND = expectedSpend() // ₱1,011,883,950
export const YEARS_EVERY_DRAW = roundTo(yearsToJackpot(DRAWS_PER_YEAR), 1_000) // ≈ 259,000
export const YEARS_EVERY_DAY = roundTo(yearsToJackpot(DAYS_PER_YEAR), 100) // ≈ 110,900
export const SMALL_WIN_MIN = 3 // "3+ matches" counter on the lose screen
export const ODDS_THREE_PLUS = Math.round(oddsAtLeast(SMALL_WIN_MIN)) // ≈ 1 in 88
export const ODDS_MIN_SHOWN = 3 // the odds table shows k = 3..6

// ---------------- Formatting ----------------
export function formatNumber(n) {
  return n.toLocaleString('en-US')
}

export function formatPeso(n) {
  return `₱${formatNumber(n)}`
}

/** ₱1,011,883,950 → "₱1.01 billion", ₱75,000,000 → "₱75 million". */
export function formatPesoWords(n) {
  const units = [
    [1e9, 'billion'],
    [1e6, 'million'],
  ]
  for (const [size, word] of units) {
    if (n >= size) {
      const x = n / size
      return `₱${Number.isInteger(x) ? x : x.toFixed(2)} ${word}`
    }
  }
  return formatPeso(n)
}

/** "1 in 40,475,358" style odds text. */
export function formatOdds(x) {
  return `1 in ${formatNumber(Math.round(x))}`
}

// ---------------- Game draws ----------------
/** Unbiased random integer in [0, max) from the browser's crypto RNG. */
function randomInt(max) {
  const limit = Math.floor(0x1_0000_0000 / max) * max // reject the biased tail
  const buf = new Uint32Array(1)
  let x
  do {
    globalThis.crypto.getRandomValues(buf)
    x = buf[0]
  } while (x >= limit)
  return x % max
}

/** A fair draw: 6 unique numbers from 1–58, sorted. */
export function drawSix() {
  const pool = Array.from({ length: MAX_NUMBER }, (_, i) => i + 1)
  for (let i = 0; i < PICK; i++) {
    const j = i + randomInt(MAX_NUMBER - i) // partial Fisher–Yates
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  return pool.slice(0, PICK).sort((a, b) => a - b)
}

/** How many numbers of the draw are on the ticket (0–6). */
export function countMatches(drawn, ticket) {
  return drawn.filter((n) => ticket.includes(n)).length
}
