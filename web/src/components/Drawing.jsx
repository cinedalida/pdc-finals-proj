import ScreenStub from './ScreenStub.jsx'
import { PICK, REVEAL_MS } from '../lib/lotto.js'

// Phase 3: spinning drum, six "?" balls revealed one by one.
export default function Drawing({ go }) {
  return (
    <ScreenStub
      name="Drawing"
      note={`${PICK} balls revealed one by one, ${REVEAL_MS} ms each.`}
      actions={[
        ['Show lose', () => go('lose')],
        ['Show win', () => go('win')],
      ]}
    />
  )
}
