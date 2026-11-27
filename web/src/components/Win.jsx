import { EXPECTED_SPEND, JACKPOT_MIN, PICK, TICKET_PRICE, TOTAL_COMBOS, formatNumber, formatPeso, formatPesoWords } from '../lib/lotto.js'

const display = 'var(--lc-font-display)'

// Confetti balls rising from the bottom (Play.dc.html).
const CONFETTI = [
  ['4%', 60, 'var(--lc-red)', '0.0s'],
  ['16%', 40, 'var(--lc-green)', '1.6s'],
  ['28%', 70, 'var(--lc-white)', '0.8s'],
  ['40%', 46, 'var(--lc-yellow)', '2.4s'],
  ['58%', 56, 'var(--lc-red)', '0.4s'],
  ['70%', 74, 'var(--lc-yellow)', '2.0s'],
  ['82%', 42, 'var(--lc-green)', '1.2s'],
  ['93%', 64, 'var(--lc-white)', '2.8s'],
]

const statCard = { padding: 20, borderRadius: 18, background: 'var(--lc-blue-dark)', border: '2px solid var(--lc-yellow)' }
const statLabel = { fontSize: 12, fontWeight: 800, letterSpacing: 1.5, color: 'var(--lc-yellow)' }
const statValue = { fontFamily: display, fontSize: 30, color: 'var(--lc-white)' }

// Win screen from Play.dc.html. Only reached on a real 6/6 match.
export default function Win({ game, go }) {
  const { drawn, tries, newNumbers } = game

  return (
    <main
      data-screen="You win"
      style={{
        position: 'relative',
        overflow: 'hidden',
        maxWidth: 1180,
        margin: '0 auto',
        padding: '72px 5vw 96px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 28,
        textAlign: 'center',
      }}
    >
      {CONFETTI.map(([left, size, bg, delay]) => (
        <div
          key={left}
          aria-hidden="true"
          className="lc-rise"
          style={{ position: 'absolute', bottom: -90, left, width: size, height: size, borderRadius: '50%', background: bg, animationDelay: delay, pointerEvents: 'none' }}
        />
      ))}
      <div
        style={{
          position: 'relative',
          padding: '10px 22px',
          borderRadius: 999,
          background: 'var(--lc-yellow)',
          color: 'var(--lc-blue)',
          fontWeight: 800,
          letterSpacing: 2,
          fontSize: 15,
        }}
      >
        {PICK} OUT OF {PICK}
      </div>
      <h1
        tabIndex={-1}
        style={{
          position: 'relative',
          margin: 0,
          fontFamily: display,
          fontWeight: 400,
          fontSize: 'clamp(48px, 9vw, 130px)',
          lineHeight: 0.95,
          color: 'var(--lc-yellow)',
          textShadow: '0 8px 0 var(--lc-red)',
        }}
      >
        JACKPOT?!
      </h1>
      <div style={{ position: 'relative', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 14 }}>
        {drawn.map((n, i) => (
          <div
            key={i}
            className="lc-bounce"
            style={{
              animationDelay: `${(i * 0.12).toFixed(2)}s`,
              width: 96,
              height: 96,
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: display,
              fontSize: 36,
              background: 'var(--lc-yellow)',
              color: 'var(--lc-blue)',
              boxShadow: '0 6px 0 #b38f00',
            }}
          >
            {n}
          </div>
        ))}
      </div>
      <div style={{ position: 'relative', maxWidth: 720, fontSize: 22, lineHeight: 1.5, color: 'var(--lc-white)' }}>
        You hit a 1 in {formatNumber(TOTAL_COMBOS)} chance on try #{formatNumber(tries)}. Enjoy it, because statistically you will
        never see this screen again.
      </div>
      <div
        className="lc-cols-3"
        style={{
          position: 'relative',
          display: 'grid',
          gap: 16,
          width: '100%',
          maxWidth: 900,
        }}
      >
        <div style={statCard}>
          <div style={statLabel}>YOU SPENT</div>
          <div style={statValue}>{formatPeso(tries * TICKET_PRICE)}</div>
        </div>
        <div style={statCard}>
          <div style={statLabel}>EVERYONE ELSE SPENDS</div>
          <div style={statValue}>{formatPesoWords(EXPECTED_SPEND)}</div>
        </div>
        <div style={statCard}>
          <div style={statLabel}>TO WIN</div>
          <div style={statValue}>{formatPesoWords(JACKPOT_MIN)}</div>
        </div>
      </div>
      <div style={{ position: 'relative', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 14 }}>
        <button
          type="button"
          onClick={newNumbers}
          style={{
            minHeight: 60,
            padding: '0 36px',
            borderRadius: 999,
            border: 'none',
            background: 'var(--lc-yellow)',
            color: 'var(--lc-blue)',
            fontFamily: display,
            fontSize: 20,
            cursor: 'pointer',
            boxShadow: '0 6px 0 var(--lc-red-shadow)',
          }}
        >
          PLAY AGAIN
        </button>
        <button
          type="button"
          onClick={() => go('how')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            minHeight: 60,
            padding: '0 28px',
            borderRadius: 999,
            border: '3px solid var(--lc-white)',
            background: 'transparent',
            color: 'var(--lc-white)',
            fontFamily: 'var(--lc-font-body)',
            fontWeight: 800,
            fontSize: 17,
            cursor: 'pointer',
          }}
        >
          How rare was that?
        </button>
      </div>
    </main>
  )
}
