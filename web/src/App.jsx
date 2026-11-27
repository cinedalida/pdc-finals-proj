import { useEffect, useRef, useState } from 'react'
import Landing from './components/Landing.jsx'
import Play from './components/Play.jsx'
import HowItWorks from './components/HowItWorks.jsx'
import { useGame } from './lib/useGame.js'
import { prefersReducedMotion } from './lib/motion.js'
import { DEFAULT_TICKET } from './lib/lotto.js'

// Screens of the game flow, which share the Play page shell.
const PLAY_SCREENS = ['picker', 'drawing', 'lose', 'win']

// Navigation is app state, not URLs (PRD: no rewrite rules needed on Vercel).
export default function App() {
  const [screen, setScreen] = useState('landing')
  // The intro plays once per page load, over the landing. Skipped for reduced motion.
  const [introOn, setIntroOn] = useState(() => !prefersReducedMotion())

  const go = (next) => {
    setScreen(next)
    window.scrollTo(0, 0)
  }

  // Session state: tries, spent, best and 3+ hits last until the page is reloaded.
  const game = useGame(screen, go)

  // On every screen change, move focus to the new page's heading so screen readers announce it.
  const prevScreen = useRef(screen)
  useEffect(() => {
    if (prevScreen.current === screen) return
    prevScreen.current = screen
    document.querySelector('h1[tabindex="-1"]')?.focus({ preventScroll: true })
  }, [screen])

  if (screen === 'landing') return <Landing go={go} introOn={introOn} setIntroOn={setIntroOn} />
  if (PLAY_SCREENS.includes(screen)) return <Play screen={screen} game={game} go={go} />
  // The live run uses the visitor's ticket when they have one.
  return <HowItWorks go={go} ticket={game.full ? game.ticket : DEFAULT_TICKET} />
}
