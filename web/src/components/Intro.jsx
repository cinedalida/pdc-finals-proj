import { useEffect, useRef } from 'react'
import { INTRO_MS } from '../lib/lotto.js'
import { playIntro } from '../lib/sound.js'

const DOTS = [
  ['var(--lc-blue)', '0s'],
  ['var(--lc-red)', '.15s'],
  ['var(--lc-green-text)', '.3s'],
  ['var(--lc-white)', '.45s'],
]

// Intro from Main.dc.html: "Lotto tayo?" pops in and bursts out, "LuckCheck!" pops in,
// then the yellow curtain slides up (timings live in animations.css).
// Calls onDone(false) when it finishes, onDone(true) when the visitor skips it.
export default function Intro({ onDone }) {
  const doneRef = useRef(onDone)
  const overlayRef = useRef(null)

  useEffect(() => {
    doneRef.current = onDone
  })

  useEffect(() => {
    overlayRef.current?.focus()
    // The jingle stops with the intro, whether it ends or is skipped.
    const stopSound = playIntro()
    // The curtain's own animationend ends the intro; this timer is the fallback
    // (INTRO_MS = .lc-overlay delay 3.1 s + duration .7 s in animations.css).
    const timer = setTimeout(() => doneRef.current(false), INTRO_MS)
    return () => {
      clearTimeout(timer)
      stopSound()
    }
  }, [])

  const skip = () => doneRef.current(true)

  return (
    <div
      ref={overlayRef}
      className="lc-overlay"
      role="button"
      tabIndex={0}
      aria-label="Skip intro"
      onClick={skip}
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget && e.animationName === 'slideUp') doneRef.current(false)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
          e.preventDefault()
          skip()
        }
      }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10,
        background: 'var(--lc-yellow)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 32,
        cursor: 'pointer',
        outline: 'none',
      }}
    >
      <div style={{ display: 'flex', gap: 14 }} aria-hidden="true">
        {DOTS.map(([bg, delay]) => (
          <div
            key={delay}
            className="lc-intro-dot"
            style={{ width: 56, height: 56, borderRadius: '50%', background: bg, animationDelay: delay }}
          />
        ))}
      </div>
      <div
        style={{ position: 'relative', height: 150, width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
      >
        <div
          className="lc-q"
          style={{ position: 'absolute', fontFamily: 'var(--lc-font-display)', fontSize: 'clamp(36px, 12vw, 112px)', lineHeight: 1, color: 'var(--lc-blue)' }}
        >
          Lotto tayo?
        </div>
        <div
          className="lc-name"
          style={{ position: 'absolute', fontFamily: 'var(--lc-font-display)', fontSize: 'clamp(36px, 12vw, 128px)', lineHeight: 1, color: 'var(--lc-red)' }}
        >
          LuckCheck!
        </div>
      </div>
    </div>
  )
}
