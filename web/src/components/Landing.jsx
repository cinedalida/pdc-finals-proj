import ScreenStub from './ScreenStub.jsx'
import { JACKPOT_MIN, formatPeso } from '../lib/lotto.js'

// Phase 2: header, jackpot banner, floating balls, START NOW.
export default function Landing({ go }) {
  return (
    <ScreenStub
      name="Landing"
      note={`GET A CHANCE TO WIN ${formatPeso(JACKPOT_MIN)}`}
      actions={[
        ['Start now', () => go('picker')],
        ['How it works', () => go('how')],
      ]}
    />
  )
}
