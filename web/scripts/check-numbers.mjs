// Asserts web/src/lib/lotto.js against the PRD "Key numbers" table.
// Run: npm run check:numbers
import assert from 'node:assert/strict'
import * as L from '../src/lib/lotto.js'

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
