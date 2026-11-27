import ScreenStub from './ScreenStub.jsx'
import { BULK_TRIES, TICKET_PRICE, formatNumber, formatPeso } from '../lib/lotto.js'

// Phase 3: reality-check restyle, roast, counters, cold facts.
export default function Lose({ go }) {
  return (
    <ScreenStub
      name="You lose"
      reality
      actions={[
        [`Try again · ${formatPeso(TICKET_PRICE)}`, () => go('drawing')],
        [`Try ${formatNumber(BULK_TRIES)} times`, () => go('lose')],
        ['Pick new numbers', () => go('picker')],
        ['See how we know', () => go('how')],
      ]}
    />
  )
}
