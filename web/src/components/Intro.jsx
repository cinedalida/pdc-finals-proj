import ScreenStub from './ScreenStub.jsx'
import { INTRO_MS } from '../lib/lotto.js'

// Phase 2: "Lotto tayo?" → "LuckCheck!" → curtain, click to skip.
export default function Intro({ go }) {
  return (
    <ScreenStub
      name="Intro"
      note={`Plays once on load (${INTRO_MS / 1000} s), skippable on click.`}
      actions={[['Skip intro', () => go('landing')]]}
    />
  )
}
