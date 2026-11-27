const display = 'var(--lc-font-display)'

// Balls jiggling inside the drum (Play.dc.html).
const DRUM_BALLS = [
  ['lc-j1', 38, 'var(--lc-red)', undefined],
  ['lc-j2', 34, 'var(--lc-yellow)', undefined],
  ['lc-j1', 30, 'var(--lc-green)', '-.4s'],
  ['lc-j2', 36, 'var(--lc-white)', '-.7s'],
  ['lc-j1', 28, 'var(--lc-yellow)', '-.8s'],
  ['lc-j2', 32, 'var(--lc-red)', '-.2s'],
]

// Drawing screen from Play.dc.html: spinning drum, "?" balls tumble, then drop in one by one.
export default function Drawing({ game }) {
  const { drawn, revealed, ticket } = game

  return (
    <main
      data-screen="Drawing"
      style={{
        maxWidth: 1000,
        margin: '0 auto',
        padding: '120px 5vw',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 36,
        textAlign: 'center',
      }}
    >
      <h1 tabIndex={-1} style={{ margin: 0, fontFamily: display, fontWeight: 400, fontSize: 'clamp(30px, 8vw, 44px)', color: 'var(--lc-yellow)' }}>
        Drawing your numbers...
      </h1>
      <div
        aria-hidden="true"
        style={{
          position: 'relative',
          width: 260,
          height: 260,
          borderRadius: '50%',
          background: 'var(--lc-blue-dark)',
          border: '8px solid var(--lc-yellow)',
          boxShadow: 'inset 0 0 0 6px var(--lc-blue-deep)',
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div className="lc-drum" style={{ position: 'absolute', inset: 18, borderRadius: '50%', border: '3px dashed #3d5fb8' }} />
        {DRUM_BALLS.map(([cls, size, bg, delay], i) => (
          <div
            key={i}
            className={cls}
            style={{ position: 'absolute', width: size, height: size, borderRadius: '50%', background: bg, animationDelay: delay }}
          />
        ))}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 18 }} aria-live="polite">
        {drawn.map((n, i) => {
          const shown = i < revealed
          const hit = ticket.includes(n)
          return (
            <div
              key={`${i}-${shown}`}
              className={shown ? 'lc-drop' : 'lc-tumble'}
              style={{
                width: 'clamp(72px, 24vw, 110px)',
                height: 'clamp(72px, 24vw, 110px)',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: display,
                fontSize: 'clamp(28px, 9vw, 40px)',
                background: !shown ? 'var(--lc-blue-dark)' : hit ? 'var(--lc-yellow)' : 'var(--lc-white)',
                color: !shown ? '#5d78c2' : 'var(--lc-blue)',
              }}
            >
              {shown ? n : '?'}
            </div>
          )
        })}
      </div>
      <div style={{ fontSize: 17, color: 'var(--lc-ink-soft)' }}>Your ticket: {ticket.join(' · ')}</div>
    </main>
  )
}
