import ScreenStub from './ScreenStub.jsx'
import { TOTAL_COMBOS, formatOdds } from '../lib/lotto.js'

// Phase 3: only on a real 6/6 match.
export default function Win({ go }) {
  return (
    <ScreenStub
      name="You win"
      note={`A ${formatOdds(TOTAL_COMBOS)} chance.`}
      actions={[
        ['Play again', () => go('picker')],
        ['How rare was that?', () => go('how')],
      ]}
    />
  )
}
