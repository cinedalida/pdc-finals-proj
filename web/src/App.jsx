import { useState } from 'react'
import Intro from './components/Intro.jsx'
import Landing from './components/Landing.jsx'
import Picker from './components/Picker.jsx'
import Drawing from './components/Drawing.jsx'
import Lose from './components/Lose.jsx'
import Win from './components/Win.jsx'
import HowItWorks from './components/HowItWorks.jsx'

// Navigation is app state, not URLs (PRD: no rewrite rules needed on Vercel).
const SCREENS = {
  intro: Intro,
  landing: Landing,
  picker: Picker,
  drawing: Drawing,
  lose: Lose,
  win: Win,
  how: HowItWorks,
}

export default function App() {
  const [screen, setScreen] = useState('intro')

  const go = (next) => {
    setScreen(next)
    window.scrollTo(0, 0)
  }

  const Screen = SCREENS[screen]
  return <Screen go={go} />
}
