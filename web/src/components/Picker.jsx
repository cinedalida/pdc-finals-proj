import { JACKPOT_MIN, MAX_NUMBER, MIN_NUMBER, PICK, TICKET_PRICE, formatPeso } from '../lib/lotto.js'

const display = 'var(--lc-font-display)'
const NUMBERS = Array.from({ length: MAX_NUMBER - MIN_NUMBER + 1 }, (_, i) => MIN_NUMBER + i)

// Number picker from Play.dc.html: 58-ball grid, ticket slots, Lucky Pick, Clear, BET.
export default function Picker({ game }) {
  const { ticket, full, togglePick, luckyPick, clear, play } = game
  const left = PICK - ticket.length

  return (
    <main
      data-screen="Pick numbers"
      style={{
        maxWidth: 1240,
        margin: '0 auto',
        padding: '56px 5vw 80px',
        display: 'flex',
        flexWrap: 'wrap',
        gap: 32,
        alignItems: 'flex-start',
      }}
    >
      <section
        style={{
          flex: '999 1 560px',
          minWidth: 0,
          background: 'var(--lc-white)',
          color: 'var(--lc-reality-ink)',
          borderRadius: 24,
          padding: 'clamp(18px, 5vw, 36px)',
          boxShadow: '0 16px 0 var(--lc-blue-deep)',
          display: 'flex',
          flexDirection: 'column',
          gap: 22,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <h1 tabIndex={-1} style={{ margin: 0, fontFamily: display, fontWeight: 400, fontSize: 'clamp(26px, 7vw, 36px)', color: 'var(--lc-blue)' }}>
            Pick your {PICK} lucky numbers
          </h1>
          <div style={{ fontSize: 16, color: 'var(--lc-ink-muted)' }}>
            Tap any {PICK} numbers from {MIN_NUMBER} to {MAX_NUMBER}, or let Lucky Pick choose for you.
          </div>
        </div>
        <div role="group" aria-label={`Numbers ${MIN_NUMBER} to ${MAX_NUMBER}`} className="lc-pick-grid" style={{ display: 'grid' }}>
          {NUMBERS.map((n) => {
            const on = ticket.includes(n)
            return (
              <button
                key={n}
                type="button"
                onClick={() => togglePick(n)}
                className={on ? 'lc-pop' : ''}
                aria-pressed={on}
                style={{
                  aspectRatio: 1,
                  minHeight: 44,
                  borderRadius: '50%',
                  border: `2px solid ${on ? 'var(--lc-red)' : 'var(--lc-line)'}`,
                  background: on ? 'var(--lc-yellow)' : 'var(--lc-white)',
                  color: on ? 'var(--lc-blue)' : 'var(--lc-reality-ink)',
                  fontFamily: display,
                  fontSize: 17,
                  cursor: 'pointer',
                  transition: 'transform .12s',
                }}
              >
                {n}
              </button>
            )
          })}
        </div>
      </section>

      <aside style={{ flex: '1 1 360px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div
          style={{
            background: 'var(--lc-blue-dark)',
            border: '3px solid var(--lc-yellow)',
            borderRadius: 24,
            padding: 'clamp(18px, 5vw, 28px)',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            textAlign: 'center',
            color: 'var(--lc-white)',
          }}
        >
          <div style={{ fontWeight: 800, letterSpacing: 2, fontSize: 13, color: 'var(--lc-yellow)' }}>TONIGHT&apos;S JACKPOT</div>
          <div style={{ fontFamily: display, fontSize: 'clamp(28px, 9vw, 44px)', lineHeight: 1, color: 'var(--lc-yellow)', textShadow: '0 4px 0 var(--lc-red)' }}>
            {formatPeso(JACKPOT_MIN)}
          </div>
          <div style={{ fontSize: 14, color: 'var(--lc-ink-soft)' }}>Could be yours with just one ticket.</div>
        </div>

        <div
          style={{
            background: 'var(--lc-white)',
            color: 'var(--lc-reality-ink)',
            borderRadius: 24,
            padding: 28,
            display: 'flex',
            flexDirection: 'column',
            gap: 18,
          }}
        >
          <div style={{ fontWeight: 800, fontSize: 17 }}>Your ticket</div>
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${PICK}, minmax(0, 1fr))`, gap: 8 }}>
            {Array.from({ length: PICK }, (_, i) => {
              const n = ticket[i]
              return (
                <div
                  key={n ? `n${n}` : `slot${i}`}
                  className={n ? 'lc-pop' : ''}
                  style={{
                    aspectRatio: 1,
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: display,
                    fontSize: 20,
                    background: n ? 'var(--lc-yellow)' : '#f4f6fb',
                    color: 'var(--lc-blue)',
                    border: `2px dashed ${n ? 'var(--lc-yellow)' : 'var(--lc-line)'}`,
                  }}
                >
                  {n || ''}
                </div>
              )
            })}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
            <button
              type="button"
              onClick={luckyPick}
              style={{
                minHeight: 48,
                borderRadius: 999,
                border: 'none',
                background: 'var(--lc-green)',
                color: 'var(--lc-white)',
                fontFamily: 'var(--lc-font-body)',
                fontWeight: 800,
                fontSize: 15,
                cursor: 'pointer',
              }}
            >
              Lucky Pick
            </button>
            <button
              type="button"
              onClick={clear}
              style={{
                minHeight: 48,
                borderRadius: 999,
                border: '2px solid var(--lc-line)',
                background: 'var(--lc-white)',
                color: 'var(--lc-reality-ink)',
                fontFamily: 'var(--lc-font-body)',
                fontWeight: 600,
                fontSize: 15,
                cursor: 'pointer',
              }}
            >
              Clear
            </button>
          </div>
          <button
            type="button"
            onClick={play}
            disabled={!full}
            style={{
              minHeight: 64,
              borderRadius: 999,
              border: 'none',
              background: full ? 'var(--lc-red)' : '#e3a0a8',
              color: 'var(--lc-white)',
              fontFamily: display,
              fontSize: 24,
              cursor: full ? 'pointer' : 'not-allowed',
              boxShadow: `0 6px 0 ${full ? 'var(--lc-red-dark)' : '#c88790'}`,
            }}
          >
            BET {formatPeso(TICKET_PRICE)}
          </button>
          <div style={{ fontSize: 13, textAlign: 'center', color: 'var(--lc-ink-muted)' }} aria-live="polite">
            {full ? 'Ready! Good luck.' : `Choose ${left} more ${left === 1 ? 'number' : 'numbers'}.`}
          </div>
        </div>
      </aside>
    </main>
  )
}
