import { useEffect, useRef, useState } from 'react'
import Header from './Header.jsx'
import { sfx } from '../lib/sound.js'
import Intro from './Intro.jsx'
import { HERO_BALL_NUMBERS, JACKPOT_MIN, MAX_NUMBER, MIN_AGE, MIN_NUMBER, PICK, TICKET_PRICE, formatPeso } from '../lib/lotto.js'
import { prefersReducedMotion } from '../lib/motion.js'

const display = 'var(--lc-font-display)'

// Floating balls from Main.dc.html, in the same order as HERO_BALL_NUMBERS.
const BALL_LAYOUT = [
  { r: '-12deg', delay: '0s', pos: { top: 70, left: '7%' }, size: 110, bg: 'var(--lc-red)', fg: 'var(--lc-white)', font: 40 },
  { r: '0deg', delay: '.6s', pos: { top: 300, left: '3%' }, size: 76, bg: 'var(--lc-yellow)', fg: 'var(--lc-blue)', font: 28 },
  { r: '10deg', delay: '1.2s', pos: { bottom: 90, left: '12%' }, size: 96, bg: 'var(--lc-white)', fg: 'var(--lc-blue)', font: 34 },
  { r: '14deg', delay: '.3s', pos: { top: 90, right: '8%' }, size: 92, bg: 'var(--lc-green)', fg: 'var(--lc-white)', font: 32 },
  { r: '-6deg', delay: '.9s', pos: { top: 330, right: '4%' }, size: 120, bg: 'var(--lc-yellow)', fg: 'var(--lc-red)', font: 44 },
  { r: '0deg', delay: '1.5s', pos: { bottom: 70, right: '14%' }, size: 70, bg: 'var(--lc-red)', fg: 'var(--lc-white)', font: 26 },
]

const STRIPE = ['var(--lc-red)', 'var(--lc-yellow)', 'var(--lc-green)', 'var(--lc-white)']

// Landing page from Main.dc.html. The intro overlay sits on top of it on first load.
export default function Landing({ go, introOn, setIntroOn }) {
  // The hero waits for the curtain (3.5 s delay) only when it mounts under the intro.
  const [hero, setHero] = useState({ run: 0, delayed: introOn })
  const [introRun, setIntroRun] = useState(0)
  const reducedMotion = prefersReducedMotion()

  const heading = useRef(null)
  // The curtain had focus; when it goes away, hand focus to the page heading.
  const introWasOn = useRef(introOn)
  useEffect(() => {
    if (introWasOn.current && !introOn) heading.current?.focus({ preventScroll: true })
    introWasOn.current = introOn
  }, [introOn])

  const endIntro = (skipped) => {
    setIntroOn(false)
    // First intro only: a skip rises the hero in now instead of at 3.5 s.
    if (hero.delayed) setHero((h) => ({ run: skipped ? h.run + 1 : h.run, delayed: false }))
  }

  // As in the mockup, Replay only remounts the overlay; the hero stays visible underneath.
  const replay = () => {
    setIntroRun((r) => r + 1)
    setIntroOn(true)
  }

  return (
    <div
      data-screen="Landing"
      style={{
        position: 'relative',
        minHeight: 900,
        overflow: 'hidden',
        fontFamily: 'var(--lc-font-body)',
        background: 'var(--lc-blue)',
        color: 'var(--lc-white)',
      }}
    >
      {introOn && <Intro key={introRun} onDone={endIntro} />}

      {/* inert while the curtain is up, so nothing hidden under it can take focus or clicks */}
      <Header inert={introOn} onHowItWorks={() => go('how')} />

      <section
        inert={introOn}
        style={{
          position: 'relative',
          zIndex: 1,
          minHeight: 760,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          padding: '64px 5vw 96px',
        }}
      >
        {BALL_LAYOUT.map((b, i) => (
          <div
            key={i}
            aria-hidden="true"
            className="lc-float lc-hero-ball"
            style={{
              '--r': b.r,
              animationDelay: b.delay,
              position: 'absolute',
              ...b.pos,
              // --lc-ball-scale is 1 on desktop (mockup sizes) and smaller on phones (layout.css)
              width: `calc(${b.size}px * var(--lc-ball-scale, 1))`,
              height: `calc(${b.size}px * var(--lc-ball-scale, 1))`,
              borderRadius: '50%',
              background: b.bg,
              color: b.fg,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: display,
              fontSize: `calc(${b.font}px * var(--lc-ball-scale, 1))`,
            }}
          >
            {String(HERO_BALL_NUMBERS[i]).padStart(2, '0')}
          </div>
        ))}

        <div
          key={hero.run}
          className="lc-hero-in"
          style={{
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 20,
            maxWidth: 980,
            ...(hero.delayed ? null : { animationDelay: '0s' }),
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              background: 'var(--lc-red)',
              padding: '10px 22px',
              borderRadius: 999,
              fontWeight: 800,
              fontSize: 16,
              letterSpacing: 2,
              textTransform: 'uppercase',
            }}
          >
            {PICK}/{MAX_NUMBER} Grand Jackpot · Rolling over!
          </div>
          <h1
            ref={heading}
            tabIndex={-1}
            style={{
              margin: 0,
              fontFamily: display,
              fontWeight: 400,
              fontSize: 'clamp(32px, 4.4vw, 60px)',
              lineHeight: 1.05,
              letterSpacing: 1,
            }}
          >
            GET A CHANCE TO WIN
          </h1>
          <div
            style={{
              fontFamily: display,
              fontSize: 'clamp(40px, 9vw, 136px)',
              lineHeight: 1,
              color: 'var(--lc-yellow)',
              textShadow: '0 6px 0 var(--lc-red), 0 12px 0 var(--lc-blue-deep)',
            }}
          >
            {formatPeso(JACKPOT_MIN)}
          </div>
          <p style={{ margin: '8px 0 0', fontSize: 20, lineHeight: 1.5, maxWidth: 640, color: '#e6ecff' }}>
            Pick {PICK} lucky numbers from {MIN_NUMBER} to {MAX_NUMBER}. One ticket is just {formatPeso(TICKET_PRICE)}. Tonight could be your
            night.
          </p>
          <button
            type="button"
            className="lc-cta"
            onClick={() => {
              sfx.click()
              go('picker')
            }}
            style={{
              marginTop: 28,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 14,
              background: 'var(--lc-yellow)',
              color: 'var(--lc-blue)',
              border: 'none',
              fontFamily: display,
              fontSize: 30,
              padding: '22px 56px',
              borderRadius: 999,
              cursor: 'pointer',
            }}
          >
            START NOW
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>
          <div style={{ marginTop: 14, fontSize: 13, color: '#b9c6ea' }}>
            Must be {MIN_AGE}+ · A school project. Not a real lottery.
          </div>
        </div>
      </section>

      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 14, display: 'flex' }} aria-hidden="true">
        {STRIPE.map((bg) => (
          <div key={bg} style={{ flex: 1, background: bg }} />
        ))}
      </div>

      {!reducedMotion && !introOn && (
        <button
          type="button"
          onClick={replay}
          style={{
            position: 'absolute',
            zIndex: 3,
            right: 20,
            bottom: 30,
            minHeight: 44,
            padding: '10px 18px',
            borderRadius: 999,
            border: '2px solid var(--lc-yellow)',
            background: 'var(--lc-blue-dark)',
            color: 'var(--lc-yellow)',
            fontFamily: 'var(--lc-font-body)',
            fontWeight: 600,
            fontSize: 14,
            cursor: 'pointer',
          }}
        >
          Replay intro
        </button>
      )}
    </div>
  )
}
