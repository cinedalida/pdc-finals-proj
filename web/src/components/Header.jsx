// Site header from the design canvas: three-ball logo, wordmark, "How it works" button.
// Landing (Main.dc.html) shows a help icon; the game pages (Play.dc.html) pass `play`,
// which drops the icon and lets the lose screen recolor the bar and add a badge.
export default function Header({
  onHowItWorks,
  onBack,
  inert = false,
  play = false,
  badge = false,
  bg = 'var(--lc-blue-dark)',
  line = 'var(--lc-yellow)',
}) {
  return (
    <header
      inert={inert}
      style={{
        position: 'relative',
        zIndex: 2,
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 16,
        padding: '20px 5vw',
        background: bg,
        borderBottom: `6px solid ${line}`,
        color: 'var(--lc-white)',
      }}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
        <div style={{ display: 'flex', gap: 4 }} aria-hidden="true">
          <div style={{ width: 18, height: 18, borderRadius: '50%', background: 'var(--lc-red)' }} />
          <div style={{ width: 18, height: 18, borderRadius: '50%', background: 'var(--lc-yellow)' }} />
          <div style={{ width: 18, height: 18, borderRadius: '50%', background: 'var(--lc-green)' }} />
        </div>
        <div style={{ fontFamily: 'var(--lc-font-display)', fontSize: 28, letterSpacing: play ? undefined : 0.5 }}>
          Luck<span style={{ color: 'var(--lc-yellow)' }}>Check</span>
        </div>
        {badge && (
          <div
            style={{
              marginLeft: 8,
              padding: '6px 14px',
              borderRadius: 999,
              background: 'var(--lc-red)',
              fontWeight: 800,
              fontSize: 13,
              letterSpacing: 2,
            }}
          >
            REALITY CHECK
          </div>
        )}
      </div>
      {onBack ? (
        // How it works page (HowItWorks.dc.html): yellow "Back to the game" pill
        <button
          type="button"
          onClick={onBack}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            minHeight: 44,
            padding: '0 20px',
            borderRadius: 999,
            border: 'none',
            background: 'var(--lc-yellow)',
            color: 'var(--lc-blue)',
            fontFamily: 'var(--lc-font-body)',
            fontSize: 15,
            fontWeight: 800,
            cursor: 'pointer',
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M19 12H5M11 6l-6 6 6 6" />
          </svg>
          Back to the game
        </button>
      ) : (
      <button
        type="button"
        onClick={onHowItWorks}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          minHeight: 44,
          padding: '0 20px',
          borderRadius: 999,
          border: '2px solid var(--lc-yellow)',
          background: 'transparent',
          color: 'var(--lc-yellow)',
          fontFamily: 'var(--lc-font-body)',
          fontSize: 15,
          fontWeight: 600,
          cursor: 'pointer',
        }}
      >
        {!play && (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14" />
            <path d="M12 17.5h.01" />
          </svg>
        )}
        How it works
      </button>
      )}
    </header>
  )
}
