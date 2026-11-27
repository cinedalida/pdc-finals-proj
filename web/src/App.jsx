import { useState } from 'react'
import Landing from './components/Landing.jsx'
import Picker from './components/Picker.jsx'
import Drawing from './components/Drawing.jsx'
import Lose from './components/Lose.jsx'
import Win from './components/Win.jsx'
import HowItWorks from './components/HowItWorks.jsx'
import { prefersReducedMotion } from './lib/motion.js'

// Navigation is app state, not URLs (PRD: no rewrite rules needed on Vercel).
const SCREENS = {
  picker: Picker,
  drawing: Drawing,
  lose: Lose,
  win: Win,
  how: HowItWorks,
}

export default function App() {
  const [screen, setScreen] = useState('landing')
  // The intro plays once per page load, over the landing. Skipped for reduced motion.
  const [introOn, setIntroOn] = useState(() => !prefersReducedMotion())

  const go = (next) => {
    setScreen(next)
    window.scrollTo(0, 0)
  }

  if (screen === 'landing') return <Landing go={go} introOn={introOn} setIntroOn={setIntroOn} />
  const Screen = SCREENS[screen]
  return <Screen go={go} />
}
