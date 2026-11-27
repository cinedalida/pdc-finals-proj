import Header from './Header.jsx'
import Picker from './Picker.jsx'
import Drawing from './Drawing.jsx'
import Lose from './Lose.jsx'
import Win from './Win.jsx'

const BODY = { picker: Picker, drawing: Drawing, lose: Lose, win: Win }

// Page shell from Play.dc.html. It stays mounted across picker → drawing → lose → win,
// so the background can fade into the "reality check" colors on a loss.
export default function Play({ screen, game, go }) {
  const lose = screen === 'lose'
  const result = lose || screen === 'win'
  const Body = BODY[screen]

  return (
    <div
      style={{
        fontFamily: 'var(--lc-font-body)',
        minHeight: '100vh',
        overflowX: 'clip', // entrance animations (slam, roll-in) must not widen the page on phones
        background: lose ? 'var(--lc-reality-bg)' : 'var(--lc-blue)',
        color: lose ? 'var(--lc-reality-ink)' : 'var(--lc-white)',
        transition: 'background .5s',
      }}
    >
      <Header
        play
        badge={result}
        bg={lose ? 'var(--lc-reality-ink)' : 'var(--lc-blue-dark)'}
        line={lose ? 'var(--lc-red)' : 'var(--lc-yellow)'}
        onHowItWorks={() => go('how')}
      />
      <Body game={game} go={go} />
    </div>
  )
}
