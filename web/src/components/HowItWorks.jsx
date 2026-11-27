import ScreenStub from './ScreenStub.jsx'
import { DEFAULT_SIM_DRAWS, formatNumber } from '../lib/lotto.js'

// Phase 4: pipeline, odds formula, live Web Worker run, Python benchmark.
export default function HowItWorks({ go }) {
  return (
    <ScreenStub
      name="How it works"
      note={`Live run default: ${formatNumber(DEFAULT_SIM_DRAWS)} draws.`}
      actions={[
        ['Back to start', () => go('landing')],
        ['Play', () => go('picker')],
      ]}
    />
  )
}
