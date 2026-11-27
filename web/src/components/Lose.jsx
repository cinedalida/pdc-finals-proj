import {
  BULK_TRIES,
  LATER_ROAST_TRIES,
  DRAWS_PER_WEEK,
  EXPECTED_SPEND,
  JACKPOT_MIN,
  ODDS_THREE_PLUS,
  PICK,
  SMALL_WIN_MIN,
  TICKET_PRICE,
  TOTAL_COMBOS,
  YEARS_EVERY_DRAW,
  countMatches,
  formatNumber,
  formatPeso,
  triesLeftOnAverage,
} from '../lib/lotto.js'

const display = 'var(--lc-font-display)'

// Roast lines escalate with tries (Play.dc.html). They mock the odds, never the visitor.
const ROASTS = [
  `Congrats, you just donated ${formatPeso(TICKET_PRICE)}.`,
  'Still nothing. The odds did not change.',
  'Sayang! Your wallet felt that one.',
  'The lotto machine thanks you for your service.',
  'At this rate, your great-great-grandkids might win.',
]
const BULK_ROAST = 'A thousand tries later... still no jackpot. Shocking, right?'
// Phase 5 copy pass: keep escalating after the mockup's five lines (try 12 still shows line 5,
// as in TryAgain.dc.html). Thresholds are LATER_ROAST_TRIES in lotto.js.
const LATER_LINES = [
  'Same odds as your first try. The lotto is very consistent like that.',
  `Still 1 in ${formatNumber(TOTAL_COMBOS)}. Every. Single. Try.`,
  'You are exactly as close to the jackpot as you were on your first try.',
  'At this point the lotto should send you a thank-you card.',
  'This is now a very expensive hobby. Sayang talaga.',
]
const LATER_ROASTS = LATER_ROAST_TRIES.map((from, i) => [from, LATER_LINES[i]])

function roastFor(tries) {
  if (tries >= BULK_TRIES) return BULK_ROAST
  const later = LATER_ROASTS.filter(([from]) => tries >= from).at(-1)
  if (later) return later[1]
  return ROASTS[Math.min(tries, ROASTS.length) - 1] || ROASTS[0]
}

const label = { fontSize: 13, fontWeight: 800, letterSpacing: 1.5, color: 'var(--lc-ink-muted)' }
const ballBase = {
  aspectRatio: 1,
  borderRadius: '50%',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontFamily: display,
  fontSize: 'clamp(14px, 4.5vw, 22px)',
}
// containerType lets the value text size itself to the card (cqi units below)
const card = { padding: 22, borderRadius: 18, containerType: 'inline-size' }
const cardLabel = { fontSize: 12, fontWeight: 800, letterSpacing: 1.5 }
// Counter values: up to 34px, but shrink so a 10-digit value like 40,475,356 keeps clear of the card edge
const cardValue = { fontFamily: display, fontSize: 'clamp(20px, 13.5cqi, 34px)', whiteSpace: 'nowrap' }
// Cold facts: 34px as in the mockup; layout.css lowers --lc-fact-size where 3 columns get narrow
const factValue = { fontFamily: display, fontSize: 'var(--lc-fact-size, 34px)' }
const factText = { fontSize: 15, lineHeight: 1.5, color: '#3a4668' }
const fact = { display: 'flex', flexDirection: 'column', gap: 6 }

// Lose / try-again screen from Play.dc.html (the page shell restyles to "Reality check").
export default function Lose({ game, go }) {
  const { drawn, ticket, tries, best, small, bulkRun, play, bulk, newNumbers } = game
  const triesText = formatNumber(tries)

  return (
    <main
      data-screen="You lose"
      style={{ maxWidth: 1180, margin: '0 auto', padding: '56px 5vw 80px', display: 'flex', flexDirection: 'column', gap: 36 }}
    >
      <section style={{ display: 'flex', flexWrap: 'wrap', gap: 32, alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ flex: '1 1 520px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* bulkRun keys restart the slam and ball animations after "Lose faster",
              without remounting the buttons (keeps keyboard focus) */}
          <div
            key={`stamp-${bulkRun}`}
            className="lc-slam"
            style={{
              animationDelay: '.5s',
              alignSelf: 'flex-start',
              padding: '8px 18px',
              border: '4px solid var(--lc-red)',
              borderRadius: 10,
              color: 'var(--lc-red)',
              fontFamily: display,
              fontSize: 22,
              transform: 'rotate(-4deg)',
            }}
          >
            TRY #{triesText}
          </div>
          <h1
            key={`h1-${bulkRun}`}
            tabIndex={-1}
            className="lc-slam"
            style={{ margin: 0, fontFamily: display, fontWeight: 400, fontSize: 'clamp(44px, 7vw, 96px)', lineHeight: 0.95, color: 'var(--lc-red)' }}
          >
            YOU LOST.
          </h1>
          <div style={{ fontSize: 26, fontWeight: 800, lineHeight: 1.3 }} aria-live="polite">
            {roastFor(tries)}
          </div>
          <div style={{ fontSize: 17, color: 'var(--lc-ink-muted)' }}>
            You matched {countMatches(drawn, ticket)} of {PICK}. Matching all {PICK} is 1 in {formatNumber(TOTAL_COMBOS)}.
          </div>
        </div>

        <div
          style={{
            flex: '1 1 420px',
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
            padding: 24,
            borderRadius: 20,
            background: 'var(--lc-white)',
            border: '2px solid #e4e7ef',
          }}
        >
          <div style={label}>THE DRAW</div>
          <div key={`draw-${bulkRun}`} style={{ display: 'grid', gridTemplateColumns: `repeat(${PICK}, minmax(0, 1fr))`, gap: 8 }}>
            {drawn.map((n, i) => {
              const hit = ticket.includes(n)
              return (
                <div
                  key={i}
                  className={hit ? 'lc-glow' : 'lc-rollin'}
                  style={{
                    ...ballBase,
                    animationDelay: `${(i * 0.12).toFixed(2)}s`,
                    background: hit ? 'var(--lc-yellow)' : '#d9dde6',
                    color: 'var(--lc-blue)',
                  }}
                >
                  {n}
                  {hit && <span className="lc-sr-only"> (match)</span>}
                </div>
              )
            })}
          </div>
          <div style={label}>YOUR TICKET</div>
          <div key={`ticket-${bulkRun}`} style={{ display: 'grid', gridTemplateColumns: `repeat(${PICK}, minmax(0, 1fr))`, gap: 8 }}>
            {ticket.map((n, i) => (
              <div
                key={i}
                className="lc-rollin"
                style={{
                  ...ballBase,
                  animationDelay: `${(0.8 + i * 0.12).toFixed(2)}s`,
                  border: `3px solid ${drawn.includes(n) ? 'var(--lc-yellow)' : '#c9cfdd'}`,
                  color: 'var(--lc-reality-ink)',
                }}
              >
                {n}
                {drawn.includes(n) && <span className="lc-sr-only"> (match)</span>}
              </div>
            ))}
          </div>
          <div style={{ fontSize: 13, color: 'var(--lc-ink-muted)' }}>Yellow = a match.</div>
        </div>
      </section>

      <section className="lc-cols-4" style={{ display: 'grid', gap: 16 }}>
        <div style={{ ...card, background: 'var(--lc-reality-ink)', color: 'var(--lc-white)' }}>
          <div style={{ ...cardLabel, color: 'var(--lc-ink-soft)' }}>TRIES</div>
          <div style={cardValue}>{triesText}</div>
        </div>
        <div style={{ ...card, background: 'var(--lc-red)', color: 'var(--lc-white)' }}>
          <div style={{ ...cardLabel, color: '#ffe1e5' }}>MONEY SPENT</div>
          <div style={cardValue}>{formatPeso(tries * TICKET_PRICE)}</div>
        </div>
        <div style={{ ...card, background: 'var(--lc-yellow)', color: 'var(--lc-reality-ink)' }}>
          <div style={cardLabel}>BEST MATCH</div>
          <div style={cardValue}>
            {best} of {PICK}
          </div>
        </div>
        <div style={{ ...card, background: 'var(--lc-green-text)', color: 'var(--lc-white)' }}>
          <div style={{ ...cardLabel, color: '#d4f5e2' }}>TRIES LEFT, ON AVERAGE</div>
          <div style={cardValue}>{formatNumber(triesLeftOnAverage(tries))}</div>
        </div>
      </section>

      <section style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>
        <button
          type="button"
          onClick={play}
          style={{
            minHeight: 60,
            padding: '0 36px',
            borderRadius: 999,
            border: 'none',
            background: 'var(--lc-red)',
            color: 'var(--lc-white)',
            fontFamily: display,
            fontSize: 22,
            cursor: 'pointer',
            boxShadow: '0 6px 0 var(--lc-red-dark)',
          }}
        >
          TRY AGAIN · {formatPeso(TICKET_PRICE)}
        </button>
        <button
          type="button"
          onClick={bulk}
          style={{
            minHeight: 60,
            padding: '0 28px',
            borderRadius: 999,
            border: '3px solid var(--lc-reality-ink)',
            background: 'var(--lc-white)',
            color: 'var(--lc-reality-ink)',
            fontFamily: 'var(--lc-font-body)',
            fontWeight: 800,
            fontSize: 17,
            cursor: 'pointer',
          }}
        >
          Lose faster: try {formatNumber(BULK_TRIES)} times
        </button>
        <button
          type="button"
          onClick={newNumbers}
          style={{
            minHeight: 60,
            padding: '0 28px',
            borderRadius: 999,
            border: 'none',
            background: 'transparent',
            color: 'var(--lc-blue)',
            fontFamily: 'var(--lc-font-body)',
            fontWeight: 800,
            fontSize: 17,
            cursor: 'pointer',
            textDecoration: 'underline',
          }}
        >
          Pick new numbers
        </button>
      </section>

      <section
        className="lc-cols-3"
        style={{
          display: 'grid',
          gap: 18,
          paddingTop: 12,
          borderTop: '2px dashed #c9cfdd',
        }}
      >
        <div style={fact}>
          <div style={{ ...factValue, color: 'var(--lc-red)' }}>{formatPeso(EXPECTED_SPEND)}</div>
          <div style={factText}>
            What you&apos;d spend, on average, to win one jackpot that starts at {formatPeso(JACKPOT_MIN)}.
          </div>
        </div>
        <div style={fact}>
          <div style={{ ...factValue, color: 'var(--lc-blue)' }}>{formatNumber(YEARS_EVERY_DRAW)} years</div>
          <div style={factText}>How long it takes, on average, betting once every draw, {DRAWS_PER_WEEK} draws a week.</div>
        </div>
        <div style={fact}>
          <div style={{ ...factValue, color: 'var(--lc-green-text)' }}>
            {SMALL_WIN_MIN}+ matches: {formatNumber(small)}
          </div>
          <div style={factText}>
            Times you matched {SMALL_WIN_MIN} or more so far. Even that is only about 1 in {ODDS_THREE_PLUS}.
          </div>
        </div>
      </section>

      <button
        type="button"
        onClick={() => go('how')}
        style={{
          alignSelf: 'flex-start',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 10,
          minHeight: 48,
          padding: '0 24px',
          borderRadius: 999,
          border: 'none',
          background: 'var(--lc-reality-ink)',
          color: 'var(--lc-yellow)',
          fontFamily: 'var(--lc-font-body)',
          fontWeight: 800,
          fontSize: 16,
          cursor: 'pointer',
        }}
      >
        Don&apos;t believe us? See how we know
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </button>
    </main>
  )
}
