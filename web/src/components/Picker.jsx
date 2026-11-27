import ScreenStub from './ScreenStub.jsx'
import { MAX_NUMBER, MIN_NUMBER, PICK, TICKET_PRICE, formatPeso } from '../lib/lotto.js'

// Phase 3: 58-ball grid, Lucky Pick, Clear, ticket slots, BET.
export default function Picker({ go }) {
  return (
    <ScreenStub
      name="Pick numbers"
      note={`Pick ${PICK} numbers from ${MIN_NUMBER} to ${MAX_NUMBER}.`}
      actions={[
        [`Bet ${formatPeso(TICKET_PRICE)}`, () => go('drawing')],
        ['How it works', () => go('how')],
      ]}
    />
  )
}
