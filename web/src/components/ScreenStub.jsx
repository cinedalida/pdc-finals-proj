// Temporary placeholder used by the screens until their phase builds them.
export default function ScreenStub({ name, note, actions, reality = false }) {
  return (
    <main
      data-screen={name}
      style={{
        minHeight: '100vh',
        padding: '56px 5vw',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: 20,
        background: reality ? 'var(--lc-reality-bg)' : 'var(--lc-blue)',
        color: reality ? 'var(--lc-reality-ink)' : 'var(--lc-white)',
      }}
    >
      <div style={{ fontSize: 13, fontWeight: 800, letterSpacing: 2, textTransform: 'uppercase', opacity: 0.7 }}>
        Placeholder screen
      </div>
      <h1 style={{ margin: 0, fontFamily: 'var(--lc-font-display)', fontWeight: 400, fontSize: 48 }}>{name}</h1>
      {note && <p style={{ margin: 0, fontSize: 18, maxWidth: 640 }}>{note}</p>}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
        {actions.map(([label, onClick]) => (
          <button
            key={label}
            type="button"
            onClick={onClick}
            style={{
              minHeight: 48,
              padding: '0 24px',
              borderRadius: 999,
              border: 'none',
              background: 'var(--lc-yellow)',
              color: 'var(--lc-blue)',
              fontFamily: 'var(--lc-font-body)',
              fontWeight: 800,
              fontSize: 16,
              cursor: 'pointer',
            }}
          >
            {label}
          </button>
        ))}
      </div>
    </main>
  )
}
