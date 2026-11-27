// Site header from Main.dc.html: three-ball logo, wordmark, "How it works" button.
export default function Header({ onHowItWorks, inert = false }) {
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
        background: 'var(--lc-blue-dark)',
        borderBottom: '6px solid var(--lc-yellow)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{ display: 'flex', gap: 4 }} aria-hidden="true">
          <div style={{ width: 18, height: 18, borderRadius: '50%', background: 'var(--lc-red)' }} />
          <div style={{ width: 18, height: 18, borderRadius: '50%', background: 'var(--lc-yellow)' }} />
          <div style={{ width: 18, height: 18, borderRadius: '50%', background: 'var(--lc-green)' }} />
        </div>
        <div style={{ fontFamily: 'var(--lc-font-display)', fontSize: 28, letterSpacing: 0.5 }}>
          Luck<span style={{ color: 'var(--lc-yellow)' }}>Check</span>
        </div>
      </div>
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
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14" />
          <path d="M12 17.5h.01" />
        </svg>
        How it works
      </button>
    </header>
  )
}
